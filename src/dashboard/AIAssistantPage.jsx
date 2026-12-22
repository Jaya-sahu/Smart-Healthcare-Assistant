import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Trash2,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  Check,
  Copy,
  RefreshCw,
  Plus,
  History
} from 'lucide-react';
import { AI_SUGGESTED_PROMPTS } from './demoData';
import { useDashboard } from './DashboardContext';
import { aiApi } from '../services/api';

export default function AIAssistantPage() {
  const { profile } = useDashboard();
  const messagesEndRef = useRef(null);

  const firstName = profile?.fullName ? profile.fullName.split(' ')[0] : 'Patient';

  const getInitialWelcomeMessages = () => [
    {
      id: 'msg-init',
      sender: 'ai',
      provider: 'educational-simulation',
      tag: 'Clinical Guidance Assistant',
      text: `Hello ${firstName}! I am your Smart Healthcare Assistant clinical guide, connected directly to our backend service. You can click any suggested question below or type an inquiry to receive structured educational guidance and clinic preparation advice.`,
      points: [
        'Understand standard laboratory ranges (e.g. CBC, blood pressure)',
        'Receive lifestyle and ergonomics advice for everyday wellness',
        'Learn which hospital specialty aligns with common symptoms'
      ],
      lifestyleTips: [
        'Always consult with your treating physician for personal medical decisions.',
        'This conversational interface provides non-diagnostic educational guidance.'
      ],
      redFlags: 'Emergency Warning: If you or anyone experiences chest pressure, sudden numbness, difficulty speaking, or severe trauma, call emergency services (112 / 911) immediately.',
      isEmergency: false,
      timestamp: 'Just now'
    }
  ];

  // Chat conversation state
  const [messages, setMessages] = useState(getInitialWelcomeMessages);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Check if chat is in initial or empty state
  const hasUserMessages = messages.some((m) => m.sender === 'user');
  const isChatEmpty = !activeConversationId && (messages.length === 0 || (!hasUserMessages && messages.length <= 1));

  // Load patient conversation history on component mount
  useEffect(() => {
    let isMounted = true;

    const loadConversationHistory = async () => {
      setIsLoadingHistory(true);
      try {
        const response = await aiApi.getConversations();
        if (!isMounted) return;

        const list = response?.conversations || [];
        setConversations(list);

        if (list.length > 0) {
          const latestId = list[0].id;
          try {
            const detailRes = await aiApi.getConversationById(latestId);
            if (isMounted && detailRes?.conversation?.messages?.length > 0) {
              const mapped = detailRes.conversation.messages.map((m, idx) => ({
                id: m._id || `persisted-${idx}`,
                sender: m.sender === 'user' ? 'user' : 'ai',
                provider: m.provider || 'educational-simulation',
                tag: m.tag || 'Clinical Guidance',
                text: m.text,
                points: Array.isArray(m.points) ? m.points : [],
                lifestyleTips: Array.isArray(m.lifestyleTips) ? m.lifestyleTips : [],
                redFlags: m.redFlags || null,
                isEmergency: Boolean(m.isEmergency),
                timestamp: m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'Saved'
              }));
              setMessages(mapped);
              setActiveConversationId(latestId);
            }
          } catch (detailErr) {
            console.warn('Failed to load active conversation messages:', detailErr);
          }
        }
      } catch (err) {
        if (isMounted) {
          if (err.status === 401) {
            setError({ message: 'Your session has expired. Please sign in again.' });
          } else {
            console.warn('Could not load chat history:', err);
          }
        }
      } finally {
        if (isMounted) {
          setIsLoadingHistory(false);
        }
      }
    };

    loadConversationHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Switch to a selected past conversation
  const handleSelectConversation = async (conversationId) => {
    if (!conversationId || conversationId === activeConversationId || isLoading || isLoadingHistory) return;
    setIsLoadingHistory(true);
    setError(null);
    try {
      const detailRes = await aiApi.getConversationById(conversationId);
      if (detailRes?.conversation) {
        const conv = detailRes.conversation;
        const mapped = (conv.messages || []).map((m, idx) => ({
          id: m._id || `persisted-${idx}`,
          sender: m.sender === 'user' ? 'user' : 'ai',
          provider: m.provider || 'educational-simulation',
          tag: m.tag || 'Clinical Guidance',
          text: m.text,
          points: Array.isArray(m.points) ? m.points : [],
          lifestyleTips: Array.isArray(m.lifestyleTips) ? m.lifestyleTips : [],
          redFlags: m.redFlags || null,
          isEmergency: Boolean(m.isEmergency),
          timestamp: m.createdAt
            ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Saved'
        }));
        setMessages(mapped.length > 0 ? mapped : getInitialWelcomeMessages());
        setActiveConversationId(conv._id);
      }
    } catch (err) {
      let msg = 'Failed to load selected conversation.';
      if (err.status === 401) msg = 'Your session has expired. Please sign in again.';
      setError({ message: msg });
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Start a new consultation session
  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages(getInitialWelcomeMessages());
    setInputVal('');
    setError(null);
  };

  const handleSendMessage = async (textToSend, explicitHistory = null, isRetry = false) => {
    const text = (textToSend || inputVal).trim();
    if (!text || isLoading) return;

    // Build history: include only the most recent 6 messages in { sender, text } format,
    // excluding the new message from history
    const history = explicitHistory || messages
      .slice(-6)
      .map((m) => ({
        sender: m.sender === 'user' ? 'user' : 'ai',
        text: (m.text || '').slice(0, 1000)
      }))
      .filter((h) => h.text.trim().length > 0);

    // Append user message only if not retrying an already displayed message
    if (!isRetry) {
      const userMsg = {
        id: `msg-${Date.now()}-user`,
        sender: 'user',
        text: text,
        timestamp: 'Just now'
      };
      setMessages((prev) => [...prev, userMsg]);
    }

    setInputVal('');
    setError(null);
    setIsLoading(true);

    try {
      const response = await aiApi.chat({
        message: text,
        history,
        conversationId: activeConversationId || undefined,
        persist: true
      });

      const { provider, data, conversationId } = response;
      const aiMsg = {
        id: `msg-${Date.now()}-ai`,
        sender: 'ai',
        provider: provider || 'educational-simulation',
        tag: data?.tag || 'Clinical Guidance',
        text: data?.summary || '',
        points: Array.isArray(data?.points) ? data.points : [],
        lifestyleTips: Array.isArray(data?.lifestyleTips) ? data.lifestyleTips : [],
        redFlags: data?.redFlags || null,
        isEmergency: Boolean(data?.isEmergency),
        timestamp: 'Just now'
      };

      setMessages((prev) => [...prev, aiMsg]);
      setError(null);

      // If a conversationId was created or updated, update state and refresh conversation list
      if (conversationId) {
        setActiveConversationId(conversationId);
        try {
          const convListRes = await aiApi.getConversations();
          if (convListRes?.conversations) {
            setConversations(convListRes.conversations);
          }
        } catch (listErr) {
          console.warn('Could not refresh conversations list:', listErr);
        }
      }
    } catch (err) {
      let userErrorMessage = err.message || 'Unable to connect to the AI assistant service.';
      if (err.status === 429) {
        userErrorMessage = 'AI chat limit exceeded (maximum 20 requests per 15 minutes). Please wait a few minutes before trying again.';
      } else if (err.status === 401) {
        userErrorMessage = 'Your session has expired. Please sign in again.';
      }

      setError({
        message: userErrorMessage,
        retryMessage: text,
        retryHistory: history
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSendMessage();
  };

  const handleRetry = () => {
    if (!error || !error.retryMessage || isLoading) return;
    const retryText = error.retryMessage;
    const retryHist = error.retryHistory;
    setError(null);
    handleSendMessage(retryText, retryHist, true);
  };

  const handleOpenConfirmModal = () => {
    if (isChatEmpty) return;
    setShowConfirmModal(true);
  };

  const handleConfirmClearChat = async () => {
    try {
      if (activeConversationId) {
        await aiApi.deleteConversation(activeConversationId);
        setConversations((prev) => prev.filter((c) => c.id !== activeConversationId));
      }
    } catch (err) {
      console.warn('Failed to delete conversation from server:', err);
    } finally {
      setActiveConversationId(null);
      setMessages(getInitialWelcomeMessages());
      setInputVal('');
      setIsLoading(false);
      setError(null);
      setCopiedId(null);
      setShowConfirmModal(false);
    }
  };

  const handleCopyText = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="ai-assistant-page">
      {/* Page Header */}
      <div className="page-header-row">
        <div className="page-title-group">
          <h1>AI Health Assistant</h1>
          <p>
            Conversational guidance for patient education, health terminology, and clinic consultation preparation.
          </p>
        </div>

        <div className="page-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleNewChat}
            disabled={isLoading || isLoadingHistory}
            title="Start a new consultation session"
          >
            <Plus size={15} />
            <span>New Consultation</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleOpenConfirmModal}
            disabled={isChatEmpty || isLoading || isLoadingHistory}
            title={isChatEmpty ? 'Chat is already empty' : 'Clear conversation history'}
          >
            <Trash2 size={15} />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      {/* Welcome Banner with AI Assistant Robot Image */}
      <div className="ai-assistant-hero-card">
        <div className="ai-assistant-hero-content">
          <div className="ai-assistant-badge">
            <Sparkles size={14} />
            <span>Virtual Healthcare Assistant</span>
          </div>
          <h2 className="ai-assistant-hero-title">Meet Alia — Your Smart Healthcare Assistant Guide</h2>
          <p className="ai-assistant-hero-desc">
            Hello <strong>{firstName}</strong>! I provide structured educational guidance to help you understand standard lab ranges, prepare for consultations with Dr. Ali Smith or Dr. Elena Rostova, and learn healthy everyday wellness habits.
          </p>
          <div className="ai-hero-demo-pill">
            <ShieldCheck size={15} />
            <span>Connected to Smart Healthcare Assistant Backend API • Non-Diagnostic Guidance</span>
          </div>
        </div>

        <div className="ai-assistant-hero-image-wrapper">
          <img
            src="/images/ai_assistant_robot.jpg"
            alt="Smart Healthcare Assistant Robot"
            className="ai-assistant-robot-image"
          />
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="ai-assistant-container">
        {/* Chat Box Header */}
        <div className="ai-assistant-header">
          <div className="ai-header-info">
            <div className="ai-avatar-thumb-box">
              <img
                src="/images/ai_assistant_robot.jpg"
                alt="AI Assistant Alia"
                className="ai-avatar-robot-thumb"
              />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>
                Alia — Virtual Health Assistant
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#059669', display: 'inline-block' }} />
                <span>Backend Online • Educational Guidance & Safety Triage Active</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {conversations.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <History size={14} color="var(--text-light)" />
                <select
                  value={activeConversationId || ''}
                  onChange={(e) => handleSelectConversation(e.target.value)}
                  disabled={isLoading || isLoadingHistory}
                  style={{
                    padding: '0.35rem 0.65rem',
                    fontSize: '0.825rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-light)',
                    background: 'var(--bg-surface)',
                    color: 'var(--text-main)',
                    maxWidth: '220px',
                    cursor: 'pointer'
                  }}
                  aria-label="Previous Consultations"
                >
                  <option value="" disabled>Saved Consultations ({conversations.length})</option>
                  {conversations.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({new Date(c.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' })})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleNewChat}
              disabled={isLoading || isLoadingHistory}
              title="Start a new consultation session"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.4rem 0.75rem',
                fontSize: '0.825rem',
                fontWeight: 600
              }}
            >
              <Plus size={14} />
              <span>New</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-sm ai-clear-chat-btn"
              onClick={handleOpenConfirmModal}
              disabled={isChatEmpty || isLoading || isLoadingHistory}
              title={isChatEmpty ? 'Chat is already empty' : 'Clear conversation history'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: isChatEmpty ? 'var(--text-light)' : '#DC2626',
                borderColor: isChatEmpty ? 'var(--border-light)' : '#FECACA',
                background: isChatEmpty ? 'transparent' : '#FFF5F5',
                cursor: isChatEmpty || isLoading || isLoadingHistory ? 'not-allowed' : 'pointer',
                opacity: isChatEmpty || isLoading || isLoadingHistory ? 0.6 : 1,
                padding: '0.4rem 0.85rem',
                fontSize: '0.825rem',
                fontWeight: 600
              }}
            >
              <Trash2 size={14} />
              <span>Clear History</span>
            </button>
          </div>
        </div>

        {/* Chat Messages Transcript */}
        <div className="ai-chat-messages-area">
          {isLoadingHistory ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)', gap: '0.75rem' }}>
              <RefreshCw size={24} style={{ animation: 'message-in 0.3s ease-out' }} />
              <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Loading consultation history...</span>
            </div>
          ) : (
            messages.map((msg) => (
            <div key={msg.id} className={`chat-bubble-wrapper ${msg.sender}`}>
              <div className={`chat-sender-avatar ${msg.sender === 'user' ? 'user-av' : 'ai-av'}`}>
                {msg.sender === 'user' ? (
                  <img
                    src="/images/patient_profile_avatar.jpg"
                    alt={profile.fullName}
                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : (
                  <img
                    src="/images/ai_assistant_robot.jpg"
                    alt="Alia AI"
                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                  />
                )}
              </div>

              <div className="chat-bubble-content">
                {msg.sender === 'ai' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                    <div className="ai-bubble-tag" style={{ marginBottom: 0 }}>
                      <ShieldCheck size={12} />
                      <span>{msg.tag}</span>
                    </div>
                    <span
                      className={`status-pill ${msg.provider === 'gemini' ? 'success' : 'purple'}`}
                      style={{ fontSize: '0.68rem', padding: '0.15rem 0.55rem', fontWeight: 700 }}
                    >
                      {msg.provider === 'gemini' ? 'Gemini AI' : 'Educational Fallback'}
                    </span>
                  </div>
                )}

                <div style={{ color: msg.sender === 'user' ? '#FFFFFF' : 'var(--text-main)', fontSize: '0.95rem' }}>
                  {msg.text}
                </div>

                {msg.points && msg.points.length > 0 && (
                  <ul className="ai-bubble-points">
                    {msg.points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                )}

                {msg.lifestyleTips && msg.lifestyleTips.length > 0 && (
                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.75rem 1rem',
                      marginTop: '0.75rem',
                      fontSize: '0.85rem'
                    }}
                  >
                    <strong style={{ color: 'var(--primary)', display: 'block', marginBottom: '0.35rem' }}>
                      Key Considerations:
                    </strong>
                    <ul style={{ paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      {msg.lifestyleTips.map((tip, i) => (
                        <li key={i} style={{ color: 'var(--text-muted)' }}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Prominent Emergency Warning Alert when isEmergency === true */}
                {msg.isEmergency ? (
                  <div
                    role="alert"
                    style={{
                      background: '#FEF2F2',
                      border: '2px solid #EF4444',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.9rem 1.15rem',
                      marginTop: '0.85rem',
                      color: '#991B1B'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <AlertTriangle size={18} color="#DC2626" />
                      <strong style={{ fontSize: '0.925rem', color: '#991B1B' }}>
                        CRITICAL MEDICAL EMERGENCY WARNING — CALL 112 IMMEDIATELY
                      </strong>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.875rem', lineHeight: '1.5', color: '#7F1D1D' }}>
                      {msg.redFlags || 'Immediate emergency medical care required. Call national emergency helpline 112 or proceed to the nearest emergency department.'}
                    </p>
                    <div style={{ marginTop: '0.5rem', fontSize: '0.825rem', fontWeight: 600, color: '#DC2626' }}>
                      Emergency Helpline (India): <strong>112</strong> • Do not delay or attempt self-treatment.
                    </div>
                  </div>
                ) : (
                  msg.redFlags && (
                    <div className="ai-bubble-redflag">
                      <strong>Safety Notice:</strong> {msg.redFlags}
                    </div>
                  )
                )}

                {msg.sender === 'ai' && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: '0.75rem',
                      paddingTop: '0.5rem',
                      borderTop: '1px solid var(--border-light)',
                      fontSize: '0.75rem',
                      color: 'var(--text-light)'
                    }}
                  >
                    <span>Non-diagnostic educational guidance only</span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(msg.id, `${msg.text}\n\n${(msg.points || []).join('\n')}`)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                      title="Copy response"
                    >
                      {copiedId === msg.id ? <Check size={14} color="#059669" /> : <Copy size={14} />}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )))}

          {/* Typing Indicator while awaiting backend response */}
          {isLoading && (
            <div className="chat-bubble-wrapper ai">
              <div className="chat-sender-avatar ai-av">
                <Sparkles size={18} />
              </div>
              <div className="chat-bubble-content" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.85rem 1.25rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Consulting clinical guidance service...
                </span>
                <span className="typing-dot" style={{ display: 'inline-flex', gap: 3 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', animation: 'pulse-dot 1s infinite 0.1s' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', animation: 'pulse-dot 1s infinite 0.3s' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', animation: 'pulse-dot 1s infinite 0.5s' }} />
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Inline Error and Retry Bar */}
        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.75rem 1.25rem',
              backgroundColor: '#FEF2F2',
              borderTop: '1px solid #FECACA',
              borderBottom: '1px solid #FECACA',
              color: '#991B1B',
              fontSize: '0.875rem',
              gap: '0.75rem',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
              <span>{error.message}</span>
            </div>
            {error.retryMessage && (
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={handleRetry}
                disabled={isLoading}
                style={{
                  borderColor: '#DC2626',
                  color: '#DC2626',
                  backgroundColor: '#FFFFFF',
                  padding: '0.3rem 0.75rem',
                  fontSize: '0.8rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <RefreshCw size={13} />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Suggested Prompt Chips */}
        <div className="ai-suggested-prompts-bar">
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-light)', textTransform: 'uppercase' }}>
            Quick Prompts:
          </span>
          {AI_SUGGESTED_PROMPTS.map((promptText, idx) => (
            <button
              key={idx}
              type="button"
              className="ai-prompt-chip"
              onClick={() => handleSendMessage(promptText)}
              disabled={isLoading}
              style={{ opacity: isLoading ? 0.6 : 1, cursor: isLoading ? 'not-allowed' : 'pointer' }}
            >
              {promptText}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form className="ai-chat-input-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="ai-chat-input"
            placeholder="Type a health inquiry (e.g., 'What does BP 118/76 mean?' or 'How to prepare for Cardiology?')..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            disabled={isLoading}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!inputVal.trim() || isLoading}
            style={{ padding: '0 1.5rem', gap: '0.5rem' }}
          >
            <Send size={18} />
            <span>{isLoading ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      </div>

      {/* Confirmation Dialog / Modal */}
      {showConfirmModal && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-chat-dialog-title"
        >
          <div className="logout-modal-card">
            <div className="logout-modal-icon">
              <Trash2 size={28} />
            </div>
            <h3 id="clear-chat-dialog-title" className="logout-modal-title">
              Clear chat history?
            </h3>
            <p className="logout-modal-text">
              This will remove all messages from the current conversation transcript. This action cannot be undone.
            </p>
            <div className="logout-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowConfirmModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmClearChat}
                style={{ background: '#DC2626', borderColor: '#DC2626' }}
              >
                Clear History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
