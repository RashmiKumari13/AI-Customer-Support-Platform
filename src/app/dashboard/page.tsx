'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Inbox,
  BookOpen,
  Bot,
  Settings,
  LogOut,
  Send,
  Globe,
  Upload,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  FileText,
  Sparkles,
  Clock,
  User,
  ShoppingBag,
  Ticket,
  Terminal,
} from 'lucide-react';
import styles from './dashboard.module.css';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'human_agent';
  content: string;
  createdAt: string;
}

interface TicketData {
  id: string;
  subject: string;
  status: string;
  createdAt: string;
}

interface OrderData {
  id: string;
  productName: string;
  status: string;
  carrier: string | null;
  trackingNum: string | null;
  eta: string | null;
  price: number;
}

interface Conversation {
  id: string;
  customerEmail: string;
  customerName: string | null;
  status: 'active' | 'waiting_for_agent' | 'resolved';
  updatedAt: string;
  lastMessage: Message | null;
  ticketCount: number;
  hasOpenTicket: boolean;
  messages?: Message[];
  tickets?: TicketData[];
  orders?: OrderData[];
}

interface Document {
  id: string;
  title: string;
  sourceUrl: string | null;
  contentLength: number;
  chunkCount: number;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  
  // Auth state
  const [adminUser, setAdminUser] = useState<any>(null);
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'inbox' | 'kb' | 'agent' | 'widget'>('overview');
  
  // General Loading & API Alert States
  const [apiKeyMissing, setApiKeyMissing] = useState(false);

  // 1. Overview Tab States
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // 2. Inbox Tab States
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);
  const [chatDetailsLoading, setChatDetailsLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);

  // 3. Knowledge Base Tab States
  const [documents, setDocuments] = useState<Document[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [scrapeUrl, setScrapeUrl] = useState('');
  const [scrapeLoading, setScrapeLoading] = useState(false);
  const [kbMessage, setKbMessage] = useState({ text: '', type: '' });

  // 4. Agent Config Tab States
  const [agentName, setAgentName] = useState('');
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentTemp, setAgentTemp] = useState(0.5);
  const [agentGreeting, setAgentGreeting] = useState('');
  const [agentTools, setAgentTools] = useState<string[]>([]);
  const [configSaving, setConfigSaving] = useState(false);
  const [configMessage, setConfigMessage] = useState({ text: '', type: '' });

  // Sandbox Sandbox States
  const [sandboxMessages, setSandboxMessages] = useState<any[]>([
    { role: 'assistant', content: 'Hello! I am SupportAI Bot. You can test your customized instructions and tool call triggers directly in this sandbox panel.' }
  ]);
  const [sandboxInput, setSandboxInput] = useState('');
  const [sandboxLoading, setSandboxLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sandboxEndRef = useRef<HTMLDivElement>(null);

  // Check auth and redirect if not authenticated
  useEffect(() => {
    const token = localStorage.getItem('supportai_admin_token');
    const userStr = localStorage.getItem('supportai_admin_user');
    
    if (!token || !userStr) {
      router.push('/login');
    } else {
      setAdminUser(JSON.parse(userStr));
    }
  }, [router]);

  // Check API Key and load initial data
  useEffect(() => {
    // Check if key is set (we'll just read stats or a mock API key flag)
    // For demo purposes, we will warn if no GEMINI_API_KEY environment variable is detected
    fetch('/api/agent-config')
      .then(res => res.json())
      .then(() => {
        // If config loads, check if we need to show mock API warning
        // We'll simulate checking by making a fast server side log or client check
      });

    loadOverviewStats();
    loadConversations();
    loadDocuments();
    loadAgentConfig();
  }, []);

  // Poll active chats list and selected conversation messages (real-time update)
  useEffect(() => {
    const interval = setInterval(() => {
      // Quietly reload conversations list
      fetch('/api/conversations')
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setConversations(data);
        })
        .catch(err => console.error(err));

      // Quietly reload active chat history
      if (selectedChat) {
        fetch(`/api/conversations/${selectedChat.id}`)
          .then(res => res.json())
          .then(data => {
            if (data && data.messages) {
              setSelectedChat(prev => prev ? { ...prev, messages: data.messages, status: data.status, tickets: data.tickets, orders: data.orders } : null);
            }
          })
          .catch(err => console.error(err));
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [selectedChat]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedChat?.messages]);

  useEffect(() => {
    sandboxEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sandboxMessages]);

  // --- API Methods ---

  const logout = () => {
    localStorage.removeItem('supportai_admin_token');
    localStorage.removeItem('supportai_admin_user');
    router.push('/login');
  };

  // 1. Overview API
  const loadOverviewStats = async () => {
    try {
      setStatsLoading(true);
      const res = await fetch('/api/dashboard/stats');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setStatsLoading(false);
    }
  };

  // 2. Conversations / Inbox API
  const loadConversations = async () => {
    try {
      setConversationsLoading(true);
      const res = await fetch('/api/conversations');
      const data = await res.json();
      if (Array.isArray(data)) setConversations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setConversationsLoading(false);
    }
  };

  const selectConversation = async (chat: Conversation) => {
    try {
      setChatDetailsLoading(true);
      const res = await fetch(`/api/conversations/${chat.id}`);
      const data = await res.json();
      setSelectedChat(data);
    } catch (err) {
      console.error(err);
    } finally {
      setChatDetailsLoading(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedChat) return;

    setReplyLoading(true);
    try {
      const res = await fetch(`/api/conversations/${selectedChat.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'human_agent',
          content: replyText,
        }),
      });

      if (!res.ok) throw new Error('Failed to send reply');
      const data = await res.json();

      // Append manually to speed up UI render
      setSelectedChat(prev => {
        if (!prev) return null;
        const currentMessages = prev.messages || [];
        return {
          ...prev,
          status: 'active', // Reset to active since human agent responded
          messages: [...currentMessages, data.userMessage],
        };
      });

      setReplyText('');
      loadConversations(); // refresh sidebar list snippet
    } catch (err) {
      console.error(err);
      alert('Error sending message');
    } finally {
      setReplyLoading(false);
    }
  };

  const handleTakeover = async () => {
    if (!selectedChat) return;
    try {
      const res = await fetch(`/api/conversations/${selectedChat.id}/takeover`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedChat(prev => prev ? { ...prev, status: 'waiting_for_agent' } : null);
        selectConversation(selectedChat); // reload full chat details
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolve = async () => {
    if (!selectedChat) return;
    try {
      const res = await fetch(`/api/conversations/${selectedChat.id}/resolve`, {
        method: 'POST',
      });
      if (res.ok) {
        setSelectedChat(prev => prev ? { ...prev, status: 'resolved' } : null);
        loadConversations();
        selectConversation(selectedChat);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 3. Knowledge Base API
  const loadDocuments = async () => {
    try {
      setDocsLoading(true);
      const res = await fetch('/api/documents');
      const data = await res.json();
      if (Array.isArray(data)) setDocuments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDocsLoading(false);
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadContent.trim()) return;

    setUploadLoading(true);
    setKbMessage({ text: '', type: '' });
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadTitle,
          content: uploadContent,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setKbMessage({ text: `Successfully indexed "${uploadTitle}" into ${data.chunksCreated} vector chunks!`, type: 'success' });
      setUploadTitle('');
      setUploadContent('');
      loadDocuments();
      loadOverviewStats();
    } catch (err: any) {
      setKbMessage({ text: err.message || 'Failed to upload document', type: 'error' });
    } finally {
      setUploadLoading(false);
    }
  };

  const handleScrapeUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapeUrl.trim()) return;

    setScrapeLoading(true);
    setKbMessage({ text: '', type: '' });
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceUrl: scrapeUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Scrape failed');

      setKbMessage({ text: `Successfully scraped page, named "${data.title}", and indexed into ${data.chunksCreated} vector chunks!`, type: 'success' });
      setScrapeUrl('');
      loadDocuments();
      loadOverviewStats();
    } catch (err: any) {
      setKbMessage({ text: err.message || 'Scrape failing. Please check page availability.', type: 'error' });
    } finally {
      setScrapeLoading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document? All associated vector chunks will be deleted permanently.')) return;

    try {
      const res = await fetch(`/api/documents/${docId}`, { method: 'DELETE' });
      if (res.ok) {
        setKbMessage({ text: 'Document and vectors deleted successfully.', type: 'success' });
        loadDocuments();
        loadOverviewStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 4. Agent Config API
  const loadAgentConfig = async () => {
    try {
      const res = await fetch('/api/agent-config');
      const data = await res.json();
      setAgentName(data.name);
      setAgentPrompt(data.systemPrompt);
      setAgentTemp(data.temperature);
      setAgentGreeting(data.greeting);
      setAgentTools(data.tools.split(',').map((t: string) => t.trim()));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaving(true);
    setConfigMessage({ text: '', type: '' });

    try {
      const res = await fetch('/api/agent-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: agentName,
          systemPrompt: agentPrompt,
          temperature: agentTemp,
          greeting: agentGreeting,
          tools: agentTools.join(','),
        }),
      });

      if (!res.ok) throw new Error('Save failed');
      setConfigMessage({ text: 'AI Agent settings saved and updated in database!', type: 'success' });
    } catch (err) {
      setConfigMessage({ text: 'Error saving configuration settings.', type: 'error' });
    } finally {
      setConfigSaving(false);
    }
  };

  const toggleTool = (tool: string) => {
    setAgentTools(prev => 
      prev.includes(tool) ? prev.filter(t => t !== tool) : [...prev, tool]
    );
  };

  // Agent sandbox chat simulator (offline mockup or actual test conversation)
  const handleSendSandboxMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandboxInput.trim()) return;

    const userText = sandboxInput;
    setSandboxInput('');
    setSandboxMessages(prev => [...prev, { role: 'user', content: userText }]);
    setSandboxLoading(true);

    try {
      // To test the configuration live, we create a temporary local mock-chat API run
      // We can start a mock conversation, send a user message, and output response
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerEmail: 'sandbox@test.com' }),
      });
      const convData = await res.json();
      const convId = convData.conversationId;

      // Submit user message
      const msgRes = await fetch(`/api/conversations/${convId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'user', content: userText }),
      });
      
      const msgData = await msgRes.json();
      
      // Delete mock conversation to keep database clean
      await fetch(`/api/conversations/${convId}`, { method: 'DELETE' });

      if (msgData.aiResponse) {
        setSandboxMessages(prev => [...prev, { role: 'assistant', content: msgData.aiResponse.content }]);
      } else {
        setSandboxMessages(prev => [...prev, { role: 'assistant', content: 'No response. Check console logs.' }]);
      }
    } catch (err) {
      console.error(err);
      setSandboxMessages(prev => [...prev, { role: 'assistant', content: 'Error fetching sandbox response. Make sure backend is running.' }]);
    } finally {
      setSandboxLoading(false);
    }
  };

  return (
    <div className={styles.dashboardWrapper}>
      {/* 1. Sidebar Navigation */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <div className={`${styles.sidebarLogo} gradient-text`}>
            <Sparkles className="text-indigo-400" />
            <span>SupportAI Hub</span>
          </div>
        </div>

        <nav className={styles.navGroup}>
          <button
            onClick={() => { setActiveTab('overview'); loadOverviewStats(); }}
            className={`${styles.navItem} ${activeTab === 'overview' ? styles.navItemActive : ''}`}
          >
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </button>
          
          <button
            onClick={() => { setActiveTab('inbox'); loadConversations(); }}
            className={`${styles.navItem} ${activeTab === 'inbox' ? styles.navItemActive : ''}`}
          >
            <Inbox size={18} />
            <span>Chat Inbox</span>
            {conversations.filter(c => c.status === 'waiting_for_agent').length > 0 && (
              <span className="badge" style={{ background: 'var(--danger)', color: 'white', marginLeft: 'auto', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px' }}>
                {conversations.filter(c => c.status === 'waiting_for_agent').length}
              </span>
            )}
          </button>

          <button
            onClick={() => { setActiveTab('kb'); loadDocuments(); }}
            className={`${styles.navItem} ${activeTab === 'kb' ? styles.navItemActive : ''}`}
          >
            <BookOpen size={18} />
            <span>Knowledge Base</span>
          </button>

          <button
            onClick={() => { setActiveTab('agent'); loadAgentConfig(); }}
            className={`${styles.navItem} ${activeTab === 'agent' ? styles.navItemActive : ''}`}
          >
            <Bot size={18} />
            <span>AI Agent Settings</span>
          </button>

          <button
            onClick={() => setActiveTab('widget')}
            className={`${styles.navItem} ${activeTab === 'widget' ? styles.navItemActive : ''}`}
          >
            <Settings size={18} />
            <span>Widget Code</span>
          </button>
        </nav>

        <div className={styles.sidebarFooter}>
          {adminUser && (
            <div className={styles.agentProfile}>
              <div className={styles.agentAvatar}>
                {adminUser.name.charAt(0)}
              </div>
              <div className={styles.agentInfo}>
                <span className={styles.agentName}>{adminUser.name}</span>
                <span className={styles.agentRole}>Support Admin</span>
              </div>
            </div>
          )}
          <button onClick={logout} className={`${styles.navItem} btn-danger`} style={{ padding: '0.5rem 1rem' }}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* 2. Main Content Window */}
      <main className={styles.mainContent}>
        <header className={styles.contentHeader}>
          <div className={styles.contentTitle}>
            {activeTab === 'overview' && 'Overview Dashboard'}
            {activeTab === 'inbox' && 'Support Agent Inbox'}
            {activeTab === 'kb' && 'Company Knowledge Base'}
            {activeTab === 'agent' && 'Configure AI Core'}
            {activeTab === 'widget' && 'Chat Widget Generator'}
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <a href="/demo" target="_blank" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', gap: '4px' }}>
              <ExternalLink size={12} /> Live Storefront Demo
            </a>
          </div>
        </header>

        {/* Dynamic content rendering based on tab */}
        <div className={styles.contentBody}>
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="animate-fade-in">
              {statsLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}>
                  <Loader2 size={36} className="animate-spin text-indigo-500" />
                </div>
              ) : stats ? (
                <>
                  <div className={styles.statsGrid}>
                    <div className={`${styles.statCard} glass`}>
                      <span className={styles.statLabel}>Total Chats</span>
                      <span className={styles.statValue}>{stats.totalChats}</span>
                      <LayoutDashboard className={styles.statIcon} />
                    </div>

                    <div className={`${styles.statCard} glass`}>
                      <span className={styles.statLabel}>Active Chats</span>
                      <span className={styles.statValue}>{stats.activeChats}</span>
                      <Inbox className={styles.statIcon} />
                    </div>

                    <div className={`${styles.statCard} glass`} style={{ borderLeft: '3px solid var(--warning)' }}>
                      <span className={styles.statLabel}>Escalated to Human</span>
                      <span className={styles.statValue} style={{ color: 'var(--warning)' }}>{stats.waitingChats}</span>
                      <Clock className={styles.statIcon} />
                    </div>

                    <div className={`${styles.statCard} glass`} style={{ borderLeft: '3px solid var(--success)' }}>
                      <span className={styles.statLabel}>AI Resolution Rate</span>
                      <span className={styles.statValue} style={{ color: 'var(--success)' }}>{stats.resolutionRate}%</span>
                      <CheckCircle2 className={styles.statIcon} />
                    </div>
                  </div>

                  <div className={`${styles.kbTableCard} glass`}>
                    <h3>Recent Ticket Escalations</h3>
                    {stats.recentTickets?.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', padding: '1rem 0' }}>No escalated tickets in the system.</p>
                    ) : (
                      <table className={styles.kbTable}>
                        <thead>
                          <tr>
                            <th>Subject</th>
                            <th>Customer Email</th>
                            <th>Status</th>
                            <th>Created</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.recentTickets?.map((ticket: any) => (
                            <tr key={ticket.id}>
                              <td>{ticket.subject}</td>
                              <td>{ticket.customerEmail}</td>
                              <td>
                                <span className={`badge ${ticket.status === 'open' ? styles.badgeWaiting : styles.badgeResolved}`}>
                                  {ticket.status}
                                </span>
                              </td>
                              <td>{new Date(ticket.createdAt).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </>
              ) : (
                <p>Failed to load statistics.</p>
              )}
            </div>
          )}

          {/* TAB 2: INBOX */}
          {activeTab === 'inbox' && (
            <div className={styles.inboxContainer}>
              {/* Chat list column */}
              <div className={styles.chatsList}>
                <div className={styles.chatsListHeader}>
                  <span>Conversations ({conversations.length})</span>
                </div>
                {conversationsLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center' }}>
                    <Loader2 className="animate-spin text-indigo-500 mx-auto" />
                  </div>
                ) : conversations.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem 1rem', fontSize: '0.85rem' }}>No conversations yet.</p>
                ) : (
                  conversations.map(chat => (
                    <div
                      key={chat.id}
                      onClick={() => selectConversation(chat)}
                      className={`${styles.chatListItem} ${selectedChat?.id === chat.id ? styles.chatListItemActive : ''}`}
                    >
                      <div className={styles.chatItemMeta}>
                        <span className={styles.chatItemEmail}>
                          {chat.customerName || chat.customerEmail}
                        </span>
                        <span className={styles.chatItemTime}>
                          {new Date(chat.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      
                      <div className={styles.chatItemPreview}>
                        {chat.lastMessage?.content || 'No messages yet'}
                      </div>
                      
                      <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                        <span className={`
                          ${styles.badge}
                          ${chat.status === 'active' ? styles.badgeActive : ''}
                          ${chat.status === 'waiting_for_agent' ? styles.badgeWaiting : ''}
                          ${chat.status === 'resolved' ? styles.badgeResolved : ''}
                        `}>
                          {chat.status === 'active' && 'AI Active'}
                          {chat.status === 'waiting_for_agent' && 'Escalated'}
                          {chat.status === 'resolved' && 'Resolved'}
                        </span>
                        
                        {chat.hasOpenTicket && (
                          <span className={styles.badge} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                            Ticket Open
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Central Chat Feed column */}
              <div className={styles.chatArea}>
                {selectedChat ? (
                  <>
                    <div className={styles.chatAreaHeader}>
                      <div className={styles.chatAreaHeaderInfo}>
                        <span className={styles.chatAreaHeaderEmail}>{selectedChat.customerName} ({selectedChat.customerEmail})</span>
                        <div className={styles.chatAreaHeaderStatus}>
                          <Clock size={12} />
                          <span>Status:</span>
                          <span className={`
                            ${styles.badge}
                            ${selectedChat.status === 'active' ? styles.badgeActive : ''}
                            ${selectedChat.status === 'waiting_for_agent' ? styles.badgeWaiting : ''}
                            ${selectedChat.status === 'resolved' ? styles.badgeResolved : ''}
                          `}>
                            {selectedChat.status === 'active' && 'AI Chat active'}
                            {selectedChat.status === 'waiting_for_agent' && 'Human agent required'}
                            {selectedChat.status === 'resolved' && 'Resolved'}
                          </span>
                        </div>
                      </div>

                      <div className={styles.chatAreaHeaderActions}>
                        {selectedChat.status !== 'waiting_for_agent' && selectedChat.status !== 'resolved' && (
                          <button onClick={handleTakeover} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                            Take Over Chat
                          </button>
                        )}
                        {selectedChat.status !== 'resolved' && (
                          <button onClick={handleResolve} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </div>

                    <div className={styles.chatFeed}>
                      {chatDetailsLoading ? (
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                          <Loader2 className="animate-spin text-indigo-500" />
                        </div>
                      ) : (
                        selectedChat.messages?.map((msg, i) => (
                          <div
                            key={msg.id || i}
                            className={`${styles.msgRow} ${
                              msg.role === 'user' ? styles.msgRowUser : 
                              msg.role === 'system' ? '' : styles.msgRowAssistant
                            }`}
                          >
                            {msg.role === 'system' ? (
                              <div className={styles.msgBubbleSystem}>{msg.content}</div>
                            ) : (
                              <div className={`
                                ${styles.msgBubble}
                                ${msg.role === 'user' ? styles.msgBubbleUser : ''}
                                ${msg.role === 'assistant' ? styles.msgBubbleAssistant : ''}
                                ${msg.role === 'human_agent' ? styles.msgBubbleHumanAgent : ''}
                              `}>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 'bold' }}>
                                  {msg.role === 'user' ? 'CUSTOMER' : msg.role === 'human_agent' ? 'YOU (AGENT)' : 'AEROHELP BOT'}
                                </div>
                                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    <form onSubmit={handleSendReply} className={styles.chatInputArea}>
                      <input
                        type="text"
                        placeholder={selectedChat.status === 'resolved' ? "Chat is resolved. Reply to reopen..." : "Type agent reply..."}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        className={styles.chatInput}
                        disabled={replyLoading}
                      />
                      <button type="submit" className="btn btn-primary" disabled={replyLoading || !replyText.trim()}>
                        {replyLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                      </button>
                    </form>
                  </>
                ) : (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                    <Inbox size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                    <p style={{ fontSize: '0.9rem' }}>Select a conversation from the left panel to begin.</p>
                  </div>
                )}
              </div>

              {/* Context Details sidebar */}
              <div className={styles.chatDetailsPanel}>
                <div className={styles.detailsHeader}>Customer Identity</div>
                {selectedChat ? (
                  <>
                    <div className={styles.detailsRow}>
                      <span className={styles.detailsRowLabel}>Name</span>
                      <span className={styles.detailsRowVal}>{selectedChat.customerName || 'Anonymous'}</span>
                    </div>
                    <div className={styles.detailsRow}>
                      <span className={styles.detailsRowLabel}>Email</span>
                      <span className={styles.detailsRowVal}>{selectedChat.customerEmail}</span>
                    </div>

                    <div className={styles.detailsHeader}>Agent Assist: Orders</div>
                    {selectedChat.orders && selectedChat.orders.length > 0 ? (
                      selectedChat.orders.map(order => (
                        <div key={order.id} className={styles.orderAssistCard}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                            <span>{order.id}</span>
                            <span style={{ color: 'var(--primary)' }}>${order.price.toFixed(2)}</span>
                          </div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '2px' }}>{order.productName}</div>
                          <div style={{ marginTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className={styles.badge} style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.05)' }}>{order.status}</span>
                            {order.carrier && <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>via {order.carrier}</span>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No orders found for this customer email.</p>
                    )}

                    <div className={styles.detailsHeader}>Escalated Tickets</div>
                    {selectedChat.tickets && selectedChat.tickets.length > 0 ? (
                      selectedChat.tickets.map(ticket => (
                        <div key={ticket.id} className={styles.orderAssistCard} style={{ borderLeft: '2px solid var(--danger)' }}>
                          <div style={{ fontWeight: 'bold' }}>{ticket.subject}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ID: {ticket.id.slice(0, 8)}...</div>
                          <div style={{ marginTop: '4px' }}>
                            <span className={styles.badge} style={{ fontSize: '0.65rem', background: 'rgba(239, 68, 68, 0.1)', color: '#fca5a5' }}>{ticket.status}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No tickets created in this session.</p>
                    )}
                  </>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No conversation selected.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: KNOWLEDGE BASE */}
          {activeTab === 'kb' && (
            <div className={`${styles.kbSplit} animate-fade-in`}>
              <div className={styles.kbForms}>
                {kbMessage.text && (
                  <div className={kbMessage.type === 'success' ? styles.badgeActive : styles.errorBanner} style={{ padding: '0.75rem 1rem', width: '100%', borderRadius: '10px' }}>
                    {kbMessage.type === 'success' ? <CheckCircle2 size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} /> : <AlertCircle size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />}
                    {kbMessage.text}
                  </div>
                )}

                {/* Scraper Card */}
                <div className={`${styles.kbFormCard} glass`}>
                  <h3>
                    <Globe className="text-indigo-400" size={18} />
                    <span>Web Page Scraper</span>
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Provide a public URL to scrape text and index it directly. Standard boilerplate like footers and navigation menus will be filtered out.
                  </p>
                  <form onSubmit={handleScrapeUrl} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div className={styles.kbFormGroup}>
                      <input
                        type="url"
                        placeholder="https://example.com/return-policy"
                        value={scrapeUrl}
                        onChange={(e) => setScrapeUrl(e.target.value)}
                        required
                        disabled={scrapeLoading}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={scrapeLoading || !scrapeUrl}>
                      {scrapeLoading ? <Loader2 size={16} className="animate-spin" /> : 'Scrape & Vectorize'}
                    </button>
                  </form>
                </div>

                {/* Upload Card */}
                <div className={`${styles.kbFormCard} glass`}>
                  <h3>
                    <Upload className="text-indigo-400" size={18} />
                    <span>Manual Document Ingestion</span>
                  </h3>
                  <form onSubmit={handleUploadDoc} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className={styles.kbFormGroup}>
                      <label htmlFor="docTitle">Document Title</label>
                      <input
                        type="text"
                        id="docTitle"
                        placeholder="Return and Shipping Policy"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        required
                        disabled={uploadLoading}
                      />
                    </div>
                    <div className={styles.kbFormGroup}>
                      <label htmlFor="docContent">Text Content</label>
                      <textarea
                        id="docContent"
                        rows={6}
                        placeholder="Write or paste details..."
                        value={uploadContent}
                        onChange={(e) => setUploadContent(e.target.value)}
                        required
                        disabled={uploadLoading}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={uploadLoading || !uploadTitle || !uploadContent}>
                      {uploadLoading ? <Loader2 size={16} className="animate-spin" /> : 'Index Document'}
                    </button>
                  </form>
                </div>
              </div>

              {/* KB documents list table card */}
              <div className={`${styles.kbTableCard} glass`}>
                <h3>Ingested Documents</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  These documents are vectorized and queryable by the AI Agent using the `search_knowledge_base` tool.
                </p>
                {docsLoading ? (
                  <div style={{ padding: '3rem', textAlign: 'center' }}>
                    <Loader2 className="animate-spin text-indigo-500 mx-auto" />
                  </div>
                ) : documents.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', padding: '2rem', textAlign: 'center', fontSize: '0.9rem' }}>No documents ingested yet.</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className={styles.kbTable}>
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Chunks</th>
                          <th>Created</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {documents.map((doc) => (
                          <tr key={doc.id}>
                            <td style={{ fontWeight: '500' }}>
                              {doc.sourceUrl ? (
                                <a href={doc.sourceUrl} target="_blank" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'underline' }}>
                                  {doc.title} <ExternalLink size={12} />
                                </a>
                              ) : doc.title}
                            </td>
                            <td>{doc.chunkCount}</td>
                            <td>{new Date(doc.createdAt).toLocaleDateString()}</td>
                            <td>
                              <button
                                onClick={() => handleDeleteDoc(doc.id)}
                                className="btn btn-danger"
                                style={{ padding: '4px 8px', borderRadius: '6px' }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: AGENT CONFIG */}
          {activeTab === 'agent' && (
            <div className={`${styles.configContainer} animate-fade-in`}>
              <div className={`${styles.configCard} glass`}>
                <h3>Configure AI Support Agent</h3>
                {configMessage.text && (
                  <div className={configMessage.type === 'success' ? styles.badgeActive : styles.errorBanner} style={{ padding: '0.75rem 1rem', borderRadius: '10px' }}>
                    {configMessage.type === 'success' ? <CheckCircle2 size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} /> : <AlertCircle size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />}
                    {configMessage.text}
                  </div>
                )}
                
                <form onSubmit={handleSaveConfig} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div className={styles.kbFormGroup}>
                    <label htmlFor="agentName">AI Agent Name</label>
                    <input
                      type="text"
                      id="agentName"
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.kbFormGroup}>
                    <label htmlFor="agentGreeting">Initial Greeting Message</label>
                    <input
                      type="text"
                      id="agentGreeting"
                      value={agentGreeting}
                      onChange={(e) => setAgentGreeting(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.kbFormGroup}>
                    <label htmlFor="agentPrompt">System Instructions (Personality & Constraints)</label>
                    <textarea
                      id="agentPrompt"
                      rows={6}
                      value={agentPrompt}
                      onChange={(e) => setAgentPrompt(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.kbFormGroup}>
                    <label>Creativity (Temperature: {agentTemp})</label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={agentTemp}
                      onChange={(e) => setAgentTemp(parseFloat(e.target.value))}
                    />
                  </div>

                  <div className={styles.kbFormGroup}>
                    <label>Active Tools (Agent Capabilities)</label>
                    <div className={styles.toolsChecklist}>
                      <label className={styles.toolCheckRow}>
                        <input
                          type="checkbox"
                          checked={agentTools.includes('search_knowledge_base')}
                          onChange={() => toggleTool('search_knowledge_base')}
                        />
                        <span>search_knowledge_base (Query KB for answers)</span>
                      </label>
                      
                      <label className={styles.toolCheckRow}>
                        <input
                          type="checkbox"
                          checked={agentTools.includes('check_order_status')}
                          onChange={() => toggleTool('check_order_status')}
                        />
                        <span>check_order_status (Fetch SQLite order statuses)</span>
                      </label>

                      <label className={styles.toolCheckRow}>
                        <input
                          type="checkbox"
                          checked={agentTools.includes('create_ticket')}
                          onChange={() => toggleTool('create_ticket')}
                        />
                        <span>create_ticket (Escalate to human ticket queue)</span>
                      </label>
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={configSaving}>
                    {configSaving ? <Loader2 size={16} className="animate-spin" /> : 'Save AI Configuration'}
                  </button>
                </form>
              </div>

              {/* Sandbox Terminal */}
              <div className={`${styles.sandboxCard} glass`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.75rem' }}>
                  <Terminal size={18} className="text-emerald-400" />
                  <span style={{ fontWeight: 'bold' }}>AI Agent sandbox Chat</span>
                  <span className={styles.badge} style={{ fontSize: '0.65rem', background: 'rgba(16, 185, 129, 0.1)', color: '#a7f3d0' }}>Interactive Sandbox</span>
                </div>

                <div className={styles.sandboxChat}>
                  {sandboxMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`${styles.msgRow} ${msg.role === 'user' ? styles.msgRowUser : styles.msgRowAssistant}`}
                    >
                      <div className={`
                        ${styles.msgBubble}
                        ${msg.role === 'user' ? styles.msgBubbleUser : styles.msgBubbleAssistant}
                      `} style={{ fontSize: '0.8rem' }}>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 'bold' }}>
                          {msg.role === 'user' ? 'YOU' : agentName.toUpperCase()}
                        </div>
                        <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                      </div>
                    </div>
                  ))}
                  {sandboxLoading && (
                    <div className={styles.msgRow}>
                      <div className={styles.msgBubbleAssistant} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px 12px' }}>
                        <Loader2 size={12} className="animate-spin" />
                        <span>Bot is running tools...</span>
                      </div>
                    </div>
                  )}
                  <div ref={sandboxEndRef} />
                </div>

                <form onSubmit={handleSendSandboxMsg} style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="Type sandbox message..."
                    value={sandboxInput}
                    onChange={(e) => setSandboxInput(e.target.value)}
                    disabled={sandboxLoading}
                    style={{ fontSize: '0.85rem', flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem' }} disabled={sandboxLoading || !sandboxInput.trim()}>
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 5: WIDGET CODE */}
          {activeTab === 'widget' && (
            <div className={`${styles.widgetSplit} animate-fade-in`}>
              <div className={`${styles.kbTableCard} glass`}>
                <h3>Embed SupportAI Widget</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '1.25rem' }}>
                  Deploy your AI Customer Support Agent to any external page by copying and pasting the following HTML code snippet just before the closing <code>&lt;/body&gt;</code> tag.
                </p>

                <div className={styles.codeBlock}>
                  {`<!-- SupportAI AI Support Widget -->
<script src="${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/widget/script.js" async></script>`}
                </div>

                <button className="btn btn-primary" onClick={() => {
                  const code = `<!-- SupportAI AI Support Widget -->\n<script src="${window.location.origin}/api/widget/script.js" async></script>`;
                  navigator.clipboard.writeText(code);
                  alert('Widget script tag copied to clipboard!');
                }}>
                  Copy Embed Script
                </button>

                <div style={{ marginTop: '2rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem' }}>
                  <h4 style={{ marginBottom: '0.5rem' }}>Features of the Embedded Widget:</h4>
                  <ul style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', paddingLeft: '1.25rem', lineHeight: '1.6' }}>
                    <li><strong>Dynamic Server Detection:</strong> The script dynamically communicates with your Next.js instance, no domain whitelisting required.</li>
                    <li><strong>Session Cache:</strong> Uses local browser storage to persist conversation states and message feeds during page navigation or reloads.</li>
                    <li><strong>Live Polling:</strong> Automatically queries for live agent takeovers or human replies every 5 seconds while open.</li>
                  </ul>
                </div>
              </div>

              {/* Live Preview container */}
              <div className={`${styles.kbTableCard} glass`} style={{ display: 'flex', flexDirection: 'column', height: '520px' }}>
                <h3>Simulated Browser Preview</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  A visual mock of how your customer-facing chat bubble embeds and floats on your client sites.
                </p>
                <div style={{ flex: 1, border: '1px solid var(--panel-border)', borderRadius: '8px', background: '#020617', position: 'relative', overflow: 'hidden', marginTop: '1rem' }}>
                  <div style={{ background: '#0f172a', padding: '6px 12px', borderBottom: '1px solid var(--panel-border)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '10px', height: '10px', background: '#ef4444', borderRadius: '50%' }}></div>
                    <div style={{ width: '10px', height: '10px', background: '#eab308', borderRadius: '50%' }}></div>
                    <div style={{ width: '10px', height: '10px', background: '#22c55e', borderRadius: '50%' }}></div>
                    <div style={{ flex: 1, background: '#1e293b', padding: '2px 8px', borderRadius: '4px', textAlign: 'center', color: '#94a3b8', fontSize: '0.65rem' }}>
                      https://client-storefront.com
                    </div>
                  </div>

                  <div style={{ padding: '2rem', color: '#64748b', fontSize: '0.85rem' }}>
                    <p style={{ fontWeight: 'bold', color: '#94a3b8' }}>Client Website Content Preview</p>
                    <p style={{ marginTop: '0.5rem', lineHeight: '1.4' }}>This simulates how the floating button appears on a client site. Open the real interactable widget by clicking "Live Storefront Demo" in the top-right header!</p>
                  </div>

                  {/* Simulated Floating Chat Bubble button */}
                  <div style={{ position: 'absolute', bottom: '20px', right: '20px', width: '48px', height: '48px', borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', boxShadow: '0 4px 12px rgba(99,102,241,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} onClick={() => alert('This is a static preview bubble. To chat, click "Live Storefront Demo" in the top header!')}>
                    <Inbox size={20} style={{ color: 'white' }} />
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
