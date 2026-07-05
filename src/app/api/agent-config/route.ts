import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    let agent = await prisma.supportAgent.findUnique({
      where: { id: 'default-agent' },
    });

    // Fallback if not seeded yet
    if (!agent) {
      agent = {
        id: 'default-agent',
        name: 'AeroHelp Bot',
        systemPrompt: 'You are a helpful customer support agent. Answer user questions based on the provided context.',
        temperature: 0.7,
        tools: 'search_knowledge_base,check_order_status,create_ticket',
        greeting: 'Hello! How can I help you today?',
        updatedAt: new Date(),
      };
    }

    return NextResponse.json(agent);
  } catch (error) {
    console.error('Agent Config GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch agent configuration' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { name, systemPrompt, temperature, tools, greeting } = await request.json();

    const agent = await prisma.supportAgent.upsert({
      where: { id: 'default-agent' },
      update: {
        name,
        systemPrompt,
        temperature: parseFloat(temperature),
        tools,
        greeting,
      },
      create: {
        id: 'default-agent',
        name,
        systemPrompt,
        temperature: parseFloat(temperature),
        tools,
        greeting,
      },
    });

    return NextResponse.json({ success: true, agent });
  } catch (error) {
    console.error('Agent Config POST error:', error);
    return NextResponse.json(
      { error: 'Failed to update agent configuration' },
      { status: 500 }
    );
  }
}
