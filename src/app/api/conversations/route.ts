import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET: Retrieve all conversations for the admin dashboard
export async function GET() {
  try {
    const conversations = await prisma.conversation.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1, // Get only the latest message for previews
        },
        tickets: {
          select: { id: true, status: true }
        }
      },
    });

    const formattedConversations = conversations.map(c => ({
      id: c.id,
      customerEmail: c.customerEmail,
      customerName: c.customerName,
      status: c.status,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      lastMessage: c.messages[0] || null,
      ticketCount: c.tickets.length,
      hasOpenTicket: c.tickets.some(t => t.status === 'open'),
    }));

    return NextResponse.json(formattedConversations);
  } catch (error) {
    console.error('Conversations GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}

// POST: Start a new conversation (typically called by customer widget)
export async function POST(request: Request) {
  try {
    const { customerEmail, customerName } = await request.json();

    if (!customerEmail) {
      return NextResponse.json(
        { error: 'Customer email is required' },
        { status: 400 }
      );
    }

    // 1. Create the conversation
    const conversation = await prisma.conversation.create({
      data: {
        customerEmail,
        customerName: customerName || null,
        status: 'active',
      },
    });

    // 2. Fetch the AI Support Agent greeting
    const agentConfig = await prisma.supportAgent.findUnique({
      where: { id: 'default-agent' },
    });
    
    const greeting = agentConfig?.greeting || 'Hello! How can I help you today?';

    // 3. Create the initial greeting message
    const greetingMessage = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: 'assistant',
        content: greeting,
      },
    });

    return NextResponse.json({
      success: true,
      conversationId: conversation.id,
      conversation,
      greetingMessage,
    });
  } catch (error) {
    console.error('Conversations POST error:', error);
    return NextResponse.json(
      { error: 'Failed to start conversation' },
      { status: 500 }
    );
  }
}
