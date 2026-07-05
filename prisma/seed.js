const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Clean existing data to ensure idempotency
  await prisma.user.deleteMany({});
  await prisma.supportAgent.deleteMany({});
  await prisma.customerOrder.deleteMany({});
  await prisma.ticket.deleteMany({});
  await prisma.documentChunk.deleteMany({});
  await prisma.document.deleteMany({});
  await prisma.message.deleteMany({});
  await prisma.conversation.deleteMany({});

  // 2. Create Default User (Agent/Admin)
  const admin = await prisma.user.create({
    data: {
      email: 'admin@support.com',
      password: 'adminpassword123', // In production, hash this password
      name: 'Sarah Jenkins',
      role: 'admin',
    },
  });
  console.log('Created default admin:', admin.email);

  // 3. Create Default AI Support Agent Config
  const agent = await prisma.supportAgent.create({
    data: {
      id: 'default-agent',
      name: 'SupportAI Bot',
      systemPrompt: 'You are SupportAI Bot, an empathetic and efficient enterprise AI support assistant. Answer user questions based ONLY on the provided knowledge base context. \n\nAvailable tools: \n1. search_knowledge_base: Search the company Knowledge Base to answer general queries.\n2. check_order_status: Look up the real-time shipping/order details if the user provides an Order ID (format: ORD-XXXXX).\n3. create_ticket: If you cannot resolve the user\'s issue, if they explicitly ask for a human agent, or if they file a formal complaint, call this tool to escalate and create a ticket.\n\nStrict Rules:\n- NEVER make up information. If the answer is not in the knowledge base, escalate immediately.\n- Always ask for the user\'s email before performing order lookups if not already known.\n- Keep answers concise, helpful, and polite.',
      temperature: 0.5,
      tools: 'search_knowledge_base,check_order_status,create_ticket',
      greeting: 'Welcome to SupportAI Customer Support! I am SupportAI Bot, your AI assistant. How can I help you today?',
    },
  });
  console.log('Created default AI Agent config:', agent.name);

  // 4. Create Mock Customer Orders
  const orders = [
    {
      id: 'ORD-10492',
      customerEmail: 'customer1@example.com',
      productName: 'AeroGlide Pro Wireless Mouse',
      status: 'delivered',
      carrier: 'FedEx',
      trackingNum: '9400111899562718290312',
      eta: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      price: 89.99,
    },
    {
      id: 'ORD-20981',
      customerEmail: 'customer2@example.com',
      productName: 'Apex Type-C Mechanical Keyboard',
      status: 'shipped',
      carrier: 'UPS',
      trackingNum: '1Z999AA10123456784',
      eta: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // In 2 days
      price: 189.50,
    },
    {
      id: 'ORD-30512',
      customerEmail: 'customer3@example.com',
      productName: 'Horizon 34" Curved UltraWide Monitor',
      status: 'processing',
      carrier: null,
      trackingNum: null,
      eta: null,
      price: 749.99,
    },
    {
      id: 'ORD-40122',
      customerEmail: 'alex.rivera@gmail.com',
      productName: 'Titan ANC Wireless Headphones',
      status: 'delivered',
      carrier: 'DHL',
      trackingNum: '7829103982',
      eta: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      price: 299.00,
    }
  ];

  for (const order of orders) {
    await prisma.customerOrder.create({ data: order });
  }
  console.log(`Seeded ${orders.length} mock customer orders.`);
  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
