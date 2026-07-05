import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { chunkText, generateEmbedding } from '@/lib/ai';
import * as cheerio from 'cheerio';

// GET: Retrieve list of documents and their chunks count
export async function GET() {
  try {
    const documents = await prisma.document.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { chunks: true }
        }
      }
    });

    const formattedDocs = documents.map(d => ({
      id: d.id,
      title: d.title,
      sourceUrl: d.sourceUrl,
      contentLength: d.content.length,
      chunkCount: d._count.chunks,
      createdAt: d.createdAt,
    }));

    return NextResponse.json(formattedDocs);
  } catch (error) {
    console.error('Documents GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

// POST: Upload document or scrape URL and index it
export async function POST(request: Request) {
  try {
    const { title, content, sourceUrl } = await request.json();

    let finalContent = content || '';
    let finalTitle = title || 'Untitled Document';

    // 1. Handle Web URL Scraper if sourceUrl is provided
    if (sourceUrl) {
      try {
        console.log(`Scraping URL: ${sourceUrl}`);
        const response = await fetch(sourceUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          },
          next: { revalidate: 0 },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch URL. HTTP status: ${response.status}`);
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        // Remove noise tags
        $('script, style, nav, footer, header, iframe, noscript, svg').remove();

        // Extract main content
        const bodyText = $('body').text();
        // Clean whitespace
        finalContent = bodyText.replace(/\s+/g, ' ').replace(/\n+/g, '\n').trim();

        if (!title) {
          // Attempt to extract page title
          const pageTitle = $('title').text().trim();
          finalTitle = pageTitle || `Scraped Page - ${new URL(sourceUrl).hostname}`;
        }
      } catch (err: any) {
        console.error('Scraping error:', err);
        return NextResponse.json(
          { error: `Scraping failed: ${err.message || err}` },
          { status: 422 }
        );
      }
    }

    if (!finalContent || finalContent.trim().length === 0) {
      return NextResponse.json(
        { error: 'Content is required (or could not scrape content from URL)' },
        { status: 400 }
      );
    }

    // 2. Split content into chunks
    const textChunks = chunkText(finalContent);
    
    if (textChunks.length === 0) {
      return NextResponse.json(
        { error: 'Content is too short to chunk' },
        { status: 400 }
      );
    }

    // 3. Create Document entry
    const document = await prisma.document.create({
      data: {
        title: finalTitle,
        sourceUrl: sourceUrl || null,
        content: finalContent,
      },
    });

    // 4. Generate embeddings for all chunks and save
    console.log(`Generating embeddings for ${textChunks.length} chunks of document "${finalTitle}"`);
    
    for (let i = 0; i < textChunks.length; i++) {
      const chunkTextContent = textChunks[i];
      const embeddingVector = await generateEmbedding(chunkTextContent);
      
      await prisma.documentChunk.create({
        data: {
          documentId: document.id,
          content: chunkTextContent,
          embedding: JSON.stringify(embeddingVector),
          index: i,
        },
      });
    }

    return NextResponse.json({
      success: true,
      documentId: document.id,
      title: finalTitle,
      chunksCreated: textChunks.length,
    });
  } catch (error) {
    console.error('Documents POST error:', error);
    return NextResponse.json(
      { error: 'Failed to process and index document' },
      { status: 500 }
    );
  }
}
