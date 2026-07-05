import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const [
      totalChats,
      activeChats,
      waitingChats,
      resolvedChats,
      totalTickets,
      openTickets,
    ] = await Promise.all([
      prisma.conversation.count(),
      prisma.conversation.count({ where: { status: 'active' } }),
      prisma.conversation.count({ where: { status: 'waiting_for_agent' } }),
      prisma.conversation.count({ where: { status: 'resolved' } }),
      prisma.ticket.count(),
      prisma.ticket.count({ where: { status: 'open' } }),
    ]);

    const resolutionRate = totalChats > 0 
      ? Math.round((resolvedChats / totalChats) * 100) 
      : 100;

    // Fetch recent tickets
    const recentTickets = await prisma.ticket.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        conversation: {
          select: {
            customerEmail: true,
            customerName: true,
          }
        }
      }
    });

    return NextResponse.json({
      totalChats,
      activeChats,
      waitingChats,
      resolvedChats,
      totalTickets,
      openTickets,
      resolutionRate,
      recentTickets: recentTickets.map(t => ({
        id: t.id,
        subject: t.subject,
        status: t.status,
        customerEmail: t.conversation.customerEmail,
        customerName: t.conversation.customerName,
        createdAt: t.createdAt,
      })),
    });
  } catch (error) {
    console.error('Stats API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}
