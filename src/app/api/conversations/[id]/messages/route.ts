import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { runAgentLoop } from '@/lib/ai';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const { role, content } = await request.json();

    if (!role || !content) {
      return NextResponse.json(
        { error: 'Role and content are required' },
        { status: 400 }
      );
    }

    // 1. Verify conversation exists
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // 2. Insert the sender's message
    const userMessage = await prisma.message.create({
      data: {
        conversationId,
        role: role === 'human_agent' ? 'human_agent' : 'user',
        content,
      },
    });

    // 3. Update conversation updated timestamp
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    // 4. Handle logic based on role
    if (role === 'user') {
      // If conversation is waiting for a human agent, the AI should NOT respond.
      // The message is just appended to the chat, and the human is notified.
      if (conversation.status === 'waiting_for_agent') {
        return NextResponse.json({
          success: true,
          userMessage,
          aiResponse: null,
          escalated: true,
          message: 'Conversation is waiting for human agent. AI response skipped.',
        });
      }

      // Run AI Agent Execution Loop (RAG + tools + response generation)
      const aiResult = await runAgentLoop(conversationId, content);
      
      // Fetch the newly created AI message
      const aiMessage = await prisma.message.findFirst({
        where: {
          conversationId,
          role: 'assistant',
        },
        orderBy: { createdAt: 'desc' },
      });

      return NextResponse.json({
        success: true,
        userMessage,
        aiResponse: aiMessage,
        escalated: aiResult.ticketCreated,
      });
    } else if (role === 'human_agent') {
      // If a human agent replies, we take the conversation out of "waiting_for_agent"
      // to signify that they are active in the conversation.
      const updatedConversation = await prisma.conversation.update({
        where: { id: conversationId },
        data: { status: 'active' }, // reset to active (human takeover)
      });

      return NextResponse.json({
        success: true,
        userMessage,
        conversation: updatedConversation,
      });
    }

    return NextResponse.json({ success: true, userMessage });
  } catch (error) {
    console.error('Messages POST error:', error);
    return NextResponse.json(
      { error: 'Failed to process message' },
      { status: 500 }
    );
  }
}
