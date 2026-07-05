import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;

  const scriptContent = `
(function() {
  // Prevent duplicate initialization
  if (window.__AeroHelpWidgetInitialized) return;
  window.__AeroHelpWidgetInitialized = true;

  // Configuration
  const API_HOST = "${origin}";
  let conversationId = localStorage.getItem('aerohelp_conv_id') || '';
  let customerEmail = localStorage.getItem('aerohelp_cust_email') || '';
  let customerName = localStorage.getItem('aerohelp_cust_name') || '';
  let isChatOpen = false;
  let isTyping = false;

  // Add styles to head
  const style = document.createElement('style');
  style.textContent = \`
    #aerohelp-widget-container {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 999999;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #aerohelp-bubble {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      box-shadow: 0 4px 16px rgba(99, 102, 241, 0.4);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    #aerohelp-bubble:hover {
      transform: scale(1.08) translateY(-2px);
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.6);
    }
    #aerohelp-bubble svg {
      width: 28px;
      height: 28px;
      fill: none;
      stroke: #ffffff;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      transition: transform 0.3s ease;
    }
    #aerohelp-panel {
      position: absolute;
      bottom: 76px;
      right: 0;
      width: 380px;
      height: 520px;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.1);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      opacity: 0;
      transform: translateY(20px) scale(0.95);
      pointer-events: none;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #aerohelp-panel.open {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    .aero-header {
      background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%);
      padding: 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .aero-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 16px;
      box-shadow: 0 0 10px rgba(99, 102, 241, 0.3);
    }
    .aero-agent-info {
      flex: 1;
    }
    .aero-agent-name {
      color: white;
      font-weight: 600;
      font-size: 15px;
      margin: 0;
    }
    .aero-agent-status {
      display: flex;
      align-items: center;
      gap: 4px;
      color: #94a3b8;
      font-size: 11px;
      margin: 2px 0 0 0;
    }
    .aero-status-dot {
      width: 6px;
      height: 6px;
      background: #10b981;
      border-radius: 50%;
      box-shadow: 0 0 8px #10b981;
    }
    .aero-messages {
      flex: 1;
      padding: 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #090d16;
    }
    .aero-msg {
      max-width: 80%;
      padding: 10px 14px;
      border-radius: 12px;
      font-size: 13.5px;
      line-height: 1.4;
      word-wrap: break-word;
    }
    .aero-msg.user {
      align-self: flex-end;
      background: #6366f1;
      color: white;
      border-bottom-right-radius: 2px;
    }
    .aero-msg.assistant {
      align-self: flex-start;
      background: rgba(255, 255, 255, 0.06);
      color: #e2e8f0;
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-bottom-left-radius: 2px;
    }
    .aero-msg.system {
      align-self: center;
      background: rgba(255, 255, 255, 0.03);
      color: #64748b;
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 20px;
      border: none;
    }
    .aero-input-area {
      padding: 12px;
      background: #0f172a;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      gap: 8px;
    }
    .aero-input-area input {
      flex: 1;
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: white;
      padding: 8px 12px;
      font-size: 13.5px;
      outline: none;
      transition: all 0.2s ease;
    }
    .aero-input-area input:focus {
      border-color: #6366f1;
    }
    .aero-send-btn {
      background: #6366f1;
      border: none;
      color: white;
      padding: 8px 12px;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s ease;
    }
    .aero-send-btn:hover {
      background: #4f46e5;
    }
    .aero-send-btn svg {
      width: 16px;
      height: 16px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
    }
    .aero-setup-panel {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #0f172a;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 24px;
      z-index: 10;
      transition: all 0.3s ease;
    }
    .aero-setup-title {
      color: white;
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 8px;
      text-align: center;
    }
    .aero-setup-desc {
      color: #94a3b8;
      font-size: 13px;
      text-align: center;
      margin-bottom: 24px;
      line-height: 1.4;
    }
    .aero-form-group {
      margin-bottom: 14px;
    }
    .aero-form-group label {
      display: block;
      color: #cbd5e1;
      font-size: 12px;
      margin-bottom: 6px;
      font-weight: 500;
    }
    .aero-form-group input {
      width: 100%;
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: white;
      padding: 10px 12px;
      font-size: 13.5px;
      outline: none;
    }
    .aero-form-group input:focus {
      border-color: #6366f1;
    }
    .aero-start-btn {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
      border: none;
      padding: 12px;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      margin-top: 10px;
      transition: opacity 0.2s ease;
    }
    .aero-start-btn:hover {
      opacity: 0.95;
    }
    .aero-typing {
      display: flex;
      align-items: center;
      gap: 4px;
      background: rgba(255, 255, 255, 0.04);
      padding: 8px 12px;
      border-radius: 12px;
      align-self: flex-start;
      margin-left: 16px;
      margin-bottom: 12px;
    }
    .aero-typing-dot {
      width: 6px;
      height: 6px;
      background: #94a3b8;
      border-radius: 50%;
      animation: aero-typing-anim 1.4s infinite ease-in-out both;
    }
    .aero-typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .aero-typing-dot:nth-child(2) { animation-delay: -0.16s; }
    @keyframes aero-typing-anim {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1.0); }
    }
  \`;
  document.head.appendChild(style);

  // Create Container
  const container = document.createElement('div');
  container.id = 'aerohelp-widget-container';

  // Floating Bubble Button
  const bubble = document.createElement('div');
  bubble.id = 'aerohelp-bubble';
  bubble.innerHTML = \`<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>\`;

  // Chat Panel
  const panel = document.createElement('div');
  panel.id = 'aerohelp-panel';

  // Ingest main panel template
  panel.innerHTML = \`
    <div class="aero-header">
      <div class="aero-avatar">S</div>
      <div class="aero-agent-info">
        <h4 class="aero-agent-name">SupportAI Bot</h4>
        <p class="aero-agent-status"><span class="aero-status-dot"></span>AI Support Online</p>
      </div>
    </div>
    <div class="aero-messages" id="aero-messages-container"></div>
    <div class="aero-input-area">
      <input type="text" id="aero-input-field" placeholder="Type your message..." autocomplete="off">
      <button class="aero-send-btn" id="aero-send-button">
        <svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
      </button>
    </div>
    
    <!-- Setup / Identity Panel (shown if no session) -->
    <div class="aero-setup-panel" id="aero-setup-panel">
      <h3 class="aero-setup-title">Start Conversation</h3>
      <p class="aero-setup-desc">Please share your details so our AI and support agents can better assist you.</p>
      <div class="aero-form-group">
        <label for="aero-form-name">Name</label>
        <input type="text" id="aero-form-name" placeholder="John Doe">
      </div>
      <div class="aero-form-group">
        <label for="aero-form-email">Email Address</label>
        <input type="email" id="aero-form-email" placeholder="john@example.com">
      </div>
      <button class="aero-start-btn" id="aero-start-chat-btn">Start Chat</button>
    </div>
  \`;

  container.appendChild(bubble);
  container.appendChild(panel);
  document.body.appendChild(container);

  const messagesContainer = panel.querySelector('#aero-messages-container');
  const inputField = panel.querySelector('#aero-input-field');
  const sendBtn = panel.querySelector('#aero-send-button');
  const setupPanel = panel.querySelector('#aero-setup-panel');
  const startChatBtn = panel.querySelector('#aero-start-chat-btn');

  // Toggle Chat
  bubble.addEventListener('click', () => {
    isChatOpen = !isChatOpen;
    panel.classList.toggle('open', isChatOpen);
    if (isChatOpen) {
      bubble.style.transform = 'rotate(90deg)';
      bubble.innerHTML = \`<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>\`;
      checkSession();
      inputField.focus();
    } else {
      bubble.style.transform = 'none';
      bubble.innerHTML = \`<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>\`;
    }
  });

  // Check Local Session
  function checkSession() {
    if (conversationId && customerEmail) {
      setupPanel.style.display = 'none';
      loadHistory();
    } else {
      setupPanel.style.display = 'flex';
    }
  }

  // Load conversation history from backend
  async function loadHistory() {
    if (!conversationId) return;
    try {
      messagesContainer.innerHTML = '';
      const res = await fetch(\`\${API_HOST}/api/conversations/\${conversationId}\`);
      if (!res.ok) {
        // Expired conversation or DB reset, reset session
        clearSession();
        return;
      }
      const data = await res.json();
      
      // Update Agent header if custom config returned
      if (data.status === 'waiting_for_agent') {
        panel.querySelector('.aero-agent-name').textContent = 'Live Agent (Sarah Jenkins)';
        panel.querySelector('.aero-agent-status').innerHTML = '<span class="aero-status-dot" style="background:#f59e0b;box-shadow:0 0 8px #f59e0b;"></span>Waiting for agent...';
      } else {
        panel.querySelector('.aero-agent-name').textContent = 'SupportAI Bot';
        panel.querySelector('.aero-agent-status').innerHTML = '<span class="aero-status-dot"></span>AI Support Online';
      }

      data.messages.forEach(msg => {
        if (msg.role !== 'system') {
          appendMessage(msg.role, msg.content);
        }
      });
      scrollToBottom();
    } catch (err) {
      console.error('Failed to load chat history:', err);
    }
  }

  function clearSession() {
    localStorage.removeItem('aerohelp_conv_id');
    conversationId = '';
    setupPanel.style.display = 'flex';
  }

  // Handle Form Submission (Start Chat)
  startChatBtn.addEventListener('click', async () => {
    const nameVal = panel.querySelector('#aero-form-name').value.trim();
    const emailVal = panel.querySelector('#aero-form-email').value.trim();

    if (!emailVal) {
      alert('Email address is required.');
      return;
    }

    try {
      startChatBtn.disabled = true;
      startChatBtn.textContent = 'Starting...';

      const res = await fetch(\`\${API_HOST}/api/conversations\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail: emailVal,
          customerName: nameVal || emailVal.split('@')[0],
        })
      });

      if (!res.ok) throw new Error('Network error starting chat');

      const data = await res.json();
      conversationId = data.conversationId;
      customerEmail = emailVal;
      customerName = nameVal;

      localStorage.setItem('aerohelp_conv_id', conversationId);
      localStorage.setItem('aerohelp_cust_email', customerEmail);
      localStorage.setItem('aerohelp_cust_name', customerName);

      setupPanel.style.display = 'none';
      loadHistory();
    } catch (err) {
      console.error(err);
      alert('Failed to connect to support server. Please try again.');
    } finally {
      startChatBtn.disabled = false;
      startChatBtn.textContent = 'Start Chat';
    }
  });

  // Append a message bubble to container
  function appendMessage(role, content) {
    const bubble = document.createElement('div');
    bubble.className = \`aero-msg \${role}\`;
    
    // Formatting basic markdown highlights (bold)
    let formattedText = content
      .replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>')
      .replace(/\\*(.*?)\\*/g, '<em>$1</em>')
      .replace(/\\n/g, '<br>');
      
    bubble.innerHTML = formattedText;
    messagesContainer.appendChild(bubble);
    scrollToBottom();
  }

  // Typing Indicator management
  function showTyping() {
    if (isTyping) return;
    isTyping = true;
    const typing = document.createElement('div');
    typing.id = 'aero-typing-indicator';
    typing.className = 'aero-typing';
    typing.innerHTML = \`
      <div class="aero-typing-dot"></div>
      <div class="aero-typing-dot"></div>
      <div class="aero-typing-dot"></div>
    \`;
    messagesContainer.appendChild(typing);
    scrollToBottom();
  }

  function hideTyping() {
    if (!isTyping) return;
    isTyping = false;
    const typing = messagesContainer.querySelector('#aero-typing-indicator');
    if (typing) typing.remove();
  }

  function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // Send message
  async function sendMessage() {
    const text = inputField.value.trim();
    if (!text) return;

    inputField.value = '';
    appendMessage('user', text);

    try {
      showTyping();
      const res = await fetch(\`\${API_HOST}/api/conversations/\${conversationId}/messages\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'user',
          content: text,
        })
      });

      if (!res.ok) throw new Error('Send failed');

      const data = await res.json();
      hideTyping();

      if (data.aiResponse) {
        appendMessage('assistant', data.aiResponse.content);
      }
      
      if (data.escalated) {
        // Conversation was escalated or ticket created, reload history to update status
        loadHistory();
      }
    } catch (err) {
      console.error(err);
      hideTyping();
      appendMessage('system', 'Message delivery failed. Please check network.');
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  inputField.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  // Periodically refresh history if chat open to catch human agent replies (polling)
  setInterval(() => {
    if (isChatOpen && conversationId) {
      // Fetch latest updates (only load history if tab is active and chat is open)
      loadHistory();
    }
  }, 5000);

})();
  `;

  return new Response(scriptContent, {
    headers: {
      'Content-Type': 'application/javascript',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
