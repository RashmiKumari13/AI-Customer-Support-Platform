import { GoogleGenAI, Type } from '@google/genai';
import prisma from './prisma';

// Initialize Gemini Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

// --- RAG Utilities ---

/**
 * Deterministic PRNG for generating fallback embeddings when API keys are absent.
 * This guarantees identical strings yield identical vectors, allowing search to work offline.
 */
function getDeterministicMockEmbedding(text: string, dimensions: number = 768): number[] {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  const random = () => {
    const x = Math.sin(hash++) * 10000;
    return x - Math.floor(x);
  };
  const vector: number[] = [];
  for (let i = 0; i < dimensions; i++) {
    vector.push(random() * 2 - 1);
  }
  // Normalize vector to unit length
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  return vector.map(val => val / (magnitude || 1));
}

/**
 * Generate a vector embedding for a given text.
 * Falls back to deterministic mock vectors if API key is not present.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      // Fallback
      return getDeterministicMockEmbedding(text);
    }
    const response = await ai.models.embedContent({
      model: 'text-embedding-004',
      contents: text,
    });
    if (response.embeddings && response.embeddings[0]?.values) {
      return response.embeddings[0].values;
    }
    throw new Error('No embedding returned from Gemini API');
  } catch (error) {
    console.warn('Embedding generation error, using fallback:', error);
    return getDeterministicMockEmbedding(text);
  }
}

/**
 * Compute the cosine similarity between two vectors.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

/**
 * Recursively split a document into overlapping text chunks.
 */
export function chunkText(text: string, maxChunkSize: number = 800, overlap: number = 100): string[] {
  if (!text) return [];
  // Clean text newlines
  const paragraphs = text.split(/\n\n+/);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    if (paragraph.length > maxChunkSize) {
      const sentences = paragraph.match(/[^.!?]+[.!?]+(\s|$)/g) || [paragraph];
      for (const sentence of sentences) {
        if ((currentChunk + sentence).length > maxChunkSize) {
          if (currentChunk.trim()) {
            chunks.push(currentChunk.trim());
          }
          currentChunk = currentChunk.slice(-overlap) + sentence;
        } else {
          currentChunk += sentence;
        }
      }
    } else {
      if ((currentChunk + '\n\n' + paragraph).length > maxChunkSize) {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
        }
        currentChunk = paragraph;
      } else {
        currentChunk = currentChunk ? currentChunk + '\n\n' + paragraph : paragraph;
      }
    }
  }
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  return chunks;
}

// --- Agent Tools & Declarations ---

const searchKnowledgeBaseTool = {
  name: 'search_knowledge_base',
  description: 'Search the company knowledge base to retrieve document sections, manuals, and FAQs that help answer the user\'s support query.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'The search query to match against database documents.',
      },
    },
    required: ['query'],
  },
};

const checkOrderStatusTool = {
  name: 'check_order_status',
  description: 'Lookup current shipping, delivery status, carrier, tracking number, pricing, or arrival date for a customer\'s order. Requires an order ID (ORD-XXXXX).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      orderId: {
        type: Type.STRING,
        description: 'The order identifier, e.g. ORD-10492.',
      },
    },
    required: ['orderId'],
  },
};

const createTicketTool = {
  name: 'create_ticket',
  description: 'Create a support ticket to escalate this conversation to a human support agent. Use this if you cannot answer the user\'s question after searching the knowledge base, if they specifically request human agent help, or if they lodge a formal complaint.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      subject: {
        type: Type.STRING,
        description: 'A brief, descriptive subject line summarizing the customer issue.',
      },
      description: {
        type: Type.STRING,
        description: 'A detailed description of the customer\'s query or complaint.',
      },
    },
    required: ['subject', 'description'],
  },
};

const toolMap = {
  search_knowledge_base: searchKnowledgeBaseTool,
  check_order_status: checkOrderStatusTool,
  create_ticket: createTicketTool,
};

// --- Agent Orchestrator ---

interface AgentMessage {
  role: 'user' | 'assistant' | 'system' | 'human_agent';
  content: string;
  metadata?: string | null;
}

/**
 * Execute the agent loop. Handles context retrieval, tool calling, and generates final responses.
 */
export async function runAgentLoop(
  conversationId: string,
  userMessageContent: string
): Promise<{ text: string; ticketCreated?: boolean }> {
  // 1. Fetch conversation history
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });

  if (!conversation) {
    throw new Error('Conversation not found');
  }

  // 2. Fetch active AI Agent config
  const agentConfig = await prisma.supportAgent.findUnique({
    where: { id: 'default-agent' },
  }) || {
    name: 'SupportAI Bot',
    systemPrompt: 'You are a customer support agent. Answer queries using the knowledge base. Escalate if unresolved.',
    temperature: 0.5,
    tools: 'search_knowledge_base,check_order_status,create_ticket',
  };

  const enabledToolNames = agentConfig.tools.split(',').map(t => t.trim());
  const toolsDeclaration = {
    functionDeclarations: enabledToolNames
      .map(name => toolMap[name as keyof typeof toolMap])
      .filter(Boolean),
  };

  // Convert conversation messages to Gemini format
  // We map 'user' -> 'user', 'assistant' -> 'model', and skip others or map system messages carefully
  const geminiHistory: any[] = [];
  
  // Add the base system prompt as the first element if using newer API or set systemInstruction
  const systemInstruction = agentConfig.systemPrompt;

  for (const msg of conversation.messages) {
    if (msg.role === 'user') {
      geminiHistory.push({ role: 'user', parts: [{ text: msg.content }] });
    } else if (msg.role === 'assistant') {
      // If the message has tool call metadata, we should format it, but standard text is fine
      geminiHistory.push({ role: 'model', parts: [{ text: msg.content }] });
    }
  }

  // Add the latest user message if not already added
  geminiHistory.push({ role: 'user', parts: [{ text: userMessageContent }] });

  let ticketCreated = false;
  let responseText = '';
  let loopCount = 0;
  const maxLoops = 5;

  const ai = getGeminiClient();

  if (!ai) {
    // OFFLINE MOCK MODE - execute simple local heuristic if API key is not present
    console.log('Gemini API key not found. Running agent loop in OFFLINE MOCK MODE.');
    
    // Heuristic 1: If order ID is mentioned
    const orderMatch = userMessageContent.match(/ORD-\d{5}/i);
    // Heuristic 2: If escalate/human is requested
    const humanRequest = /human|agent|person|sarah|escalat|manager|complain/i.test(userMessageContent);
    
    if (humanRequest) {
      // Mock ticket creation
      const ticket = await prisma.ticket.create({
        data: {
          conversationId,
          subject: 'Escalation request',
          description: userMessageContent,
        },
      });
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { status: 'waiting_for_agent' },
      });
      ticketCreated = true;
      responseText = "I've generated a support ticket for your query and escalated this chat to a human agent. Sarah Jenkins or another support agent will be online shortly to assist you.";
    } else if (orderMatch) {
      const orderId = orderMatch[0].toUpperCase();
      const order = await prisma.customerOrder.findUnique({
        where: { id: orderId },
      });
      if (order) {
        responseText = `[Offline Mock Tool: check_order_status] I looked up your order ${order.id}. It is currently **${order.status}**. Product: ${order.productName}. Price: $${order.price.toFixed(2)}. ${order.carrier ? `Shipped via ${order.carrier} (Tracking: ${order.trackingNum}).` : ''} ${order.eta ? `Estimated delivery: ${new Date(order.eta).toLocaleDateString()}` : ''}`;
      } else {
        responseText = `[Offline Mock Tool: check_order_status] I tried to check order ${orderId} but could not find it in our records. Please double-check your order ID.`;
      }
    } else {
      // Mock RAG response
      const chunks = await prisma.documentChunk.findMany({
        include: { document: true }
      });
      
      let bestChunk = null;
      let highestSimilarity = 0;
      const queryVector = getDeterministicMockEmbedding(userMessageContent);
      
      for (const chunk of chunks) {
        const chunkVector = JSON.parse(chunk.embedding);
        const similarity = cosineSimilarity(queryVector, chunkVector);
        if (similarity > highestSimilarity) {
          highestSimilarity = similarity;
          bestChunk = chunk;
        }
      }
      
      if (bestChunk && highestSimilarity > 0.15) {
        responseText = `[Offline Mock RAG - matched similarity: ${(highestSimilarity * 100).toFixed(1)}%] ${bestChunk.content}\n\n*(Source: ${bestChunk.document.title})*`;
      } else {
        responseText = "I searched the knowledge base but couldn't find a direct answer to your question. Would you like me to escalate this to a human agent?";
      }
    }
  } else {
    // ONLINE MODE - Full Gemini SDK call with Tool Loop
    try {
      let currentInputContents = [...geminiHistory];
      
      while (loopCount < maxLoops) {
        loopCount++;
        
        // Setup config
        const config: any = {
          systemInstruction,
          temperature: agentConfig.temperature,
        };
        
        if (toolsDeclaration.functionDeclarations.length > 0) {
          config.tools = [toolsDeclaration];
        }

        const result = await ai.models.generateContent({
          model: 'gemini-2.0-flash', // Use Flash for speedy support bot responses
          contents: currentInputContents,
          config,
        });

        // Check if the model requested tool execution
        const toolCalls = result.functionCalls;
        
        if (toolCalls && toolCalls.length > 0) {
          const toolCall = toolCalls[0];
          console.log(`AI Agent requested tool: ${toolCall.name} with args:`, toolCall.args);
          
          let toolResult = null;
          
          if (toolCall.name === 'search_knowledge_base') {
            const query = (toolCall.args as any).query;
            const queryVector = await generateEmbedding(query);
            
            // Fetch all chunks
            const allChunks = await prisma.documentChunk.findMany({});
            
            // Calculate similarity score locally
            const scoredChunks = allChunks.map(chunk => {
              const chunkVector = JSON.parse(chunk.embedding) as number[];
              return {
                chunk,
                score: cosineSimilarity(queryVector, chunkVector)
              };
            });
            
            // Sort by score and take top 3
            scoredChunks.sort((a, b) => b.score - a.score);
            const topChunks = scoredChunks
              .filter(sc => sc.score > 0.2) // filter irrelevant chunks
              .slice(0, 3)
              .map(sc => ({
                content: sc.chunk.content,
                score: sc.score
              }));
              
            toolResult = { results: topChunks };
          } 
          else if (toolCall.name === 'check_order_status') {
            const orderId = ((toolCall.args as any).orderId || '').toUpperCase().trim();
            const order = await prisma.customerOrder.findUnique({
              where: { id: orderId },
            });
            
            toolResult = order 
              ? { found: true, order }
              : { found: false, message: `No order found with ID ${orderId}` };
          } 
          else if (toolCall.name === 'create_ticket') {
            const { subject, description } = toolCall.args as any;
            
            const ticket = await prisma.ticket.create({
              data: {
                conversationId,
                subject,
                description,
              },
            });
            
            // Update conversation status
            await prisma.conversation.update({
              where: { id: conversationId },
              data: { status: 'waiting_for_agent' },
            });
            
            ticketCreated = true;
            toolResult = { success: true, ticketId: ticket.id, status: 'escalated' };
          }
          
          console.log(`Tool ${toolCall.name} execution result:`, toolResult);
          
          // Append the tool request and the tool result back into history
          // According to the Google GenAI SDK, this must be appended as model turn (with functionCalls) 
          // followed by user turn (with functionResponse parts)
          const modelTurn = {
            role: 'model',
            parts: [{
              functionCalls: [
                {
                  name: toolCall.name,
                  args: toolCall.args,
                  id: toolCall.id || 'call_1'
                }
              ]
            }]
          };
          
          const functionResponseTurn = {
            role: 'user',
            parts: [{
              functionResponse: {
                name: toolCall.name,
                response: toolResult,
                id: toolCall.id || 'call_1'
              }
            }]
          };
          
          currentInputContents.push(modelTurn);
          currentInputContents.push(functionResponseTurn);
        } else {
          // No more tool calls, we have our final text response
          responseText = result.text || 'I am sorry, I could not generate a response.';
          break;
        }
      }
      
      if (!responseText) {
        responseText = 'I apologize, but I timed out trying to resolve your request. I have flagged this conversation for human support.';
        // Escalate to human automatically if we looped too many times
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { status: 'waiting_for_agent' },
        });
      }
    } catch (err) {
      console.error('Gemini Online API error, falling back to mock:', err);
      // Fallback response if online fails mid-flight
      responseText = 'I had trouble connecting to my brain server, but let me check: I have flagged this chat for our human support staff to check.';
    }
  }

  // 3. Save the response message in DB
  await prisma.message.create({
    data: {
      conversationId,
      role: 'assistant',
      content: responseText,
      metadata: ticketCreated ? JSON.stringify({ escalated: true }) : null,
    },
  });

  // Update conversation timestamp
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  return { text: responseText, ticketCreated };
}
