import Link from 'next/link';
import { 
  Bot, 
  BookOpen, 
  Layers, 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  Terminal, 
  Cpu, 
  Database, 
  Globe, 
  Settings, 
  Lock, 
  Mail, 
  Share2, 
  BarChart3, 
  Eye, 
  Zap 
} from 'lucide-react';
import styles from './page.module.css';

export default function LandingPage() {
  
  const techStack = {
    frontend: ['React', 'Next.js 15', 'TypeScript', 'Tailwind CSS', 'Shadcn UI', 'Framer Motion'],
    backend: ['Node.js', 'Express.js', 'TypeScript', 'PostgreSQL', 'Prisma ORM', 'Redis', 'BullMQ'],
    ai: ['OpenAI GPT-4.1/5', 'LangChain', 'LangGraph Orchestrator', 'Pinecone / Qdrant', 'RAG Pipeline'],
    infrastructure: ['Clerk / Auth.js', 'AWS S3', 'Vercel / Railway', 'Neon PostgreSQL', 'Docker', 'Stripe', 'Sentry', 'Grafana']
  };

  const featureGroups = [
    {
      title: 'Infrastructure & Multi-Tenancy',
      icon: <Layers className="text-indigo-400" size={20} />,
      features: [
        { name: 'Multi-Tenant SaaS', desc: 'Isolated dashboard, chatbot, data, documents, and analytics for every client company.' },
        { name: 'Stripe Subscriptions', desc: 'Built-in monthly plans (Free, Pro, Enterprise) with usage and token limits.' },
        { name: 'Role-Based Access Control', desc: 'Granular permissions (Admin, Manager, Support Agent, Viewer) for teams.' },
        { name: 'PII Masking & Security', desc: 'JWT, OAuth, CSRF protection, rate limiting, and automated PII masking for GDPR.' },
        { name: 'API Key Management', desc: 'Generate keys for third-party CRM, ERP, and database webhooks.' },
        { name: 'Enterprise Audit Logs', desc: 'Every single system change and employee action securely stored for compliance.' }
      ]
    },
    {
      title: 'Semantic AI & Vector Ingestion',
      icon: <BookOpen className="text-indigo-400" size={20} />,
      features: [
        { name: 'Semantic RAG Pipeline', desc: 'Upload PDFs, DOCX, FAQ, Notion, CSV, or Markdown. AI matches query context in real-time.' },
        { name: 'Recursive Website Crawler', desc: 'Enter any company URL. System crawls, extracts text, generates embeddings, and indexes.' },
        { name: 'AI Guardrails & Jailbreak Protection', desc: 'Pre-flight checks to block hallucinations, prompt injection, and sensitive leaks.' },
        { name: 'AI Sentiment Analysis', desc: 'Real-time tone monitoring (Angry, Urgent, Frustrated) with High Risk Customer alerts.' },
        { name: 'Auto Categorization', desc: 'Machine learning routing to tag messages (Billing, Technical, Password, Refund).' },
        { name: 'AI Memory Cache', desc: 'Maintains long-term context of returning customers, past tickets, and preferences.' }
      ]
    },
    {
      title: 'Agentic Workflows & Tool Calling',
      icon: <Bot className="text-indigo-400" size={20} />,
      features: [
        { name: 'LangGraph AI Agent Loop', desc: 'Multi-step agent logic (check order -> review policy -> run tool -> reply) instead of raw prompts.' },
        { name: 'Native Tool Calling', desc: 'Allows LLMs to safely run API queries against inventories, shipping, databases, or calendars.' },
        { name: 'Automated Ticket Escalation', desc: 'AI automatically generates helpdesk tickets, assigns priority, and alerts relevant departments.' },
        { name: 'Human Handoff (Zendesk style)', desc: 'Seamless transition from AI agent to active human agent. Live chat feed taking over AI in real-time.' },
        { name: 'Knowledge Gap Detection', desc: 'Scans unanswered chats and suggests missing docs (e.g. Return Policy) to upload.' },
        { name: 'AI Auto Priority', desc: 'Evaluates customer urgency and auto-escalates to Critical, High, or Medium priority.' }
      ]
    },
    {
      title: 'Smart Agent Copilot Tools',
      icon: <Zap className="text-indigo-400" size={20} />,
      features: [
        { name: 'Smart Reply Generator', desc: 'Generates professional draft responses for human support agents with one click.' },
        { name: 'AI Sentiment Rewrite', desc: 'Polishes agent responses to make them shorter, polite, friendly, or formal.' },
        { name: 'Multi-Language Translation', desc: 'Supports 50+ languages. Automatically translates inputs to English and replies back.' },
        { name: 'AI Call & Voice Summary', desc: 'Upload customer voice recordings. Transcribes, flags issues, and lists follow-up actions.' },
        { name: 'AI Ticket Summarizer', desc: 'Compresses long chat logs into a 4-line brief: Issue, Priority, Solution, Next Action.' },
        { name: 'AI Evaluation Dashboard', desc: 'Evaluates agent performance, checks hallucination scores, latency, and quality.' }
      ]
    },
    {
      title: 'Integrations & Multi-Channel',
      icon: <Globe className="text-indigo-400" size={20} />,
      features: [
        { name: 'Shopify Integration', desc: 'Check order statuses, track packages, initiate refunds, or cancel orders directly.' },
        { name: 'HubSpot & CRM Sync', desc: 'Synchronizes customer data and ticket histories with Salesforce, HubSpot, and Zoho.' },
        { name: 'Email support@ integration', desc: 'Converts incoming support emails into trackable human tickets automatically.' },
        { name: 'WhatsApp & Social Channels', desc: 'Connects to Twilio WhatsApp API for automated bot replies with human takeover.' },
        { name: 'Slack & Teams Webhooks', desc: 'Triggers active notifications for angry customers, escalations, or critical tickets.' },
        { name: 'One-Line Widget Embed', desc: 'Floating customizable chat bubble loaded via a single script tag on any client site.' }
      ]
    }
  ];

  return (
    <div className={styles.wrapper}>
      <div className={styles.glow1} />
      <div className={styles.glow2} />

      {/* Header */}
      <header className={styles.header}>
        <div className={`${styles.headerContent} container`}>
          <div className={styles.logo}>
            <Sparkles className="text-indigo-500" />
            <span className="gradient-text" style={{ fontWeight: 800 }}>SupportAI</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link href="/demo" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              Storefront Demo
            </Link>
            <Link href="/login" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              Agent Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {/* Hero Section */}
        <section className={`${styles.hero} container`}>
          <div className={styles.tagline}>
            Enterprise Customer Support
          </div>
          <h1 className={`${styles.title} gradient-text`}>
            SupportAI - Enterprise AI Customer Support Platform
          </h1>
          <p className={styles.subtitle}>
            AI-powered customer support with RAG, AI Agents, Ticket Automation, Analytics & Human Handoff. Automate 80% of support queries with zero hallucinations.
          </p>
          <div className={styles.ctas}>
            <Link href="/login" className={`${styles.ctaBtn} btn btn-primary`}>
              <span>Enter Agent Console</span>
              <ArrowRight size={18} />
            </Link>
            <Link href="/demo" className={`${styles.ctaBtn} btn btn-secondary`}>
              <span>View Client Storefront</span>
            </Link>
          </div>
        </section>

        {/* Mockup Preview */}
        <section className={styles.heroImageSection}>
          <div className={`${styles.dashboardPreviewCard} glass`}>
            <img src="/dashboard-mockup.png" alt="SupportAI Enterprise Dashboard" className={styles.dashboardImage} />
          </div>
        </section>

        {/* Tech Stack Section */}
        <section className={styles.techStackSection}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <h2>Enterprise Industry Tech Stack</h2>
              <p>Built with robust modern technologies for scale, low-latency, and type safety.</p>
            </div>
            
            <div className={styles.techGrid}>
              <div className={`${styles.techCard} glass`}>
                <div className={styles.techHeader}>
                  <Terminal size={18} className="text-indigo-400" />
                  <span className={styles.techCategoryTitle}>Frontend Layer</span>
                </div>
                <div className={styles.techBadgeList}>
                  {techStack.frontend.map(t => <span key={t} className={styles.techBadge}>{t}</span>)}
                </div>
              </div>

              <div className={`${styles.techCard} glass`}>
                <div className={styles.techHeader}>
                  <Database size={18} className="text-indigo-400" />
                  <span className={styles.techCategoryTitle}>Backend & Cache</span>
                </div>
                <div className={styles.techBadgeList}>
                  {techStack.backend.map(t => <span key={t} className={styles.techBadge}>{t}</span>)}
                </div>
              </div>

              <div className={`${styles.techCard} glass`}>
                <div className={styles.techHeader}>
                  <Cpu size={18} className="text-indigo-400" />
                  <span className={styles.techCategoryTitle}>AI & Vector Core</span>
                </div>
                <div className={styles.techBadgeList}>
                  {techStack.ai.map(t => <span key={t} className={styles.techBadge}>{t}</span>)}
                </div>
              </div>

              <div className={`${styles.techCard} glass`}>
                <div className={styles.techHeader}>
                  <Settings size={18} className="text-indigo-400" />
                  <span className={styles.techCategoryTitle}>Infrastructure</span>
                </div>
                <div className={styles.techBadgeList}>
                  {techStack.infrastructure.map(t => <span key={t} className={styles.techBadge}>{t}</span>)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 44 Features Section */}
        <section className={styles.featuresSection}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <h2>Core Platform Capabilities</h2>
              <p>Explore the 44 industry-grade integrations and features running inside SupportAI.</p>
            </div>

            <div className={styles.featureCategories}>
              {featureGroups.map((group, idx) => (
                <div key={idx} className={`${styles.categoryCard} glass`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.5rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.75rem' }}>
                    {group.icon}
                    <h3 className={styles.categoryTitle}>{group.title}</h3>
                  </div>
                  
                  <div className={styles.featureList}>
                    {group.features.map((feat, fIdx) => (
                      <div key={fIdx} className={styles.featureItem}>
                        <h4 style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: '4px', height: '4px', background: 'var(--primary)', borderRadius: '50%' }}></span>
                          {feat.name}
                        </h4>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '3px', lineHeight: 1.4 }}>
                          {feat.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className="container">
          <p>© 2026 SupportAI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
