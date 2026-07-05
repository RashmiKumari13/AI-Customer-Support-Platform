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
      data: { status: 'resolved' },
    });

    // Create a system log message indicating resolution
    await prisma.message.create({
      data: {
        conversationId: id,
        role: 'system',
        content: 'Conversation was marked as resolved.',
      },
    });

    return NextResponse.json({ success: true, conversation });
  } catch (error) {
    console.error('Resolve error:', error);
    return NextResponse.json(
      { error: 'Failed to resolve conversation' },
      { status: 500 }
    );
  }
}
