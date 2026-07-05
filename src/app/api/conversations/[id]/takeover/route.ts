import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const conversation = await prisma.conversation.update({
      where: { id },
      data: { status: 'waiting_for_agent' },
    });

    // Create a system log message indicating agent takeover
    await prisma.message.create({
      data: {
        conversationId: id,
        role: 'system',
        content: 'Human agent took over the conversation.',
      },
    });

    return NextResponse.json({ success: true, conversation });
  } catch (error) {
    console.error('Takeover error:', error);
    return NextResponse.json(
      { error: 'Failed to take over conversation' },
      { status: 500 }
    );
  }
}
