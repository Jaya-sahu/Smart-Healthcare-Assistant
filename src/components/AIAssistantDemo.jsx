import React, { useState } from 'react';
import { Bot, User, Sparkles, Send, ShieldCheck, ArrowRight } from 'lucide-react';
import './AIAssistantDemo.css';

const PRESET_CONVERSATIONS = {
  bp: {
    question: "What does a blood pressure reading of 135/85 mmHg indicate?",
    response: {
      tag: "Educational Guidance (Demo)",
      body: "According to general health guidelines (such as the AHA), a reading of 135/85 mmHg falls under Stage 1 Hypertension category:",
      points: [
        "Systolic (135): Mildly elevated above standard (<120 mmHg).",
        "Diastolic (85): Mildly elevated above standard (<80 mmHg).",
        "Recommended action: Log consecutive morning and evening readings to share with your doctor.",
        "General wellness tips: Reduce dietary sodium, manage stress, maintain hydration."
      ],
      urgency: "Educational Review — Schedule a routine check-in with your doctor.",
      level: "routine"
    }
  },
  headache: {
    question: "I have a mild throbbing tension headache after 8 hours of computer work.",
    response: {
      tag: "Self-Care Guidance (Demo)",
      body: "Your symptoms align with digital eye strain or tension-type headache:",
      points: [
        "Follow the 20-20-20 rule: Every 20 mins, look 20 feet away for 20 seconds.",
        "Take a break from screens, hydrate, and rest your eyes.",
        "Warning signs (Red Flags): If headache is sudden, unusually severe, or accompanied by numbness or vision changes, seek immediate emergency medical care."
      ],
      urgency: "Mild / Non-emergency — Rest eyes. Consult a doctor if symptoms persist.",
      level: "routine"
    }
  },
  triage: {
    question: "Should I book an appointment with ENT or General Practitioner for sore throat?",
    response: {
      tag: "Department Guidance (Demo)",
      body: "For initial symptoms lasting less than 5 days:",
      points: [
        "Starting with a General Practitioner (GP) is generally recommended for an initial check.",
        "Your doctor can refer you to an Ear, Nose & Throat (ENT) specialist if symptoms are persistent or chronic.",
        "Bring a timeline of when your symptoms started to your consultation."
      ],
      urgency: "General Advice — Primary care consultation recommended first.",
      level: "routine"
    }
  }
};

export default function AIAssistantDemo() {
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      tag: 'Simulated Demo',
      text: "Hello! This is a simulated demo of the Smart Healthcare Assistant. Click any prompt below or type an inquiry to preview how general health guidance is formatted.",
      points: [],
      urgency: null
    },
    {
      sender: 'user',
      text: PRESET_CONVERSATIONS.bp.question
    },
    {
      sender: 'ai',
      tag: PRESET_CONVERSATIONS.bp.response.tag,
      text: PRESET_CONVERSATIONS.bp.response.body,
      points: PRESET_CONVERSATIONS.bp.response.points,
      urgency: PRESET_CONVERSATIONS.bp.response.urgency,
      level: PRESET_CONVERSATIONS.bp.response.level
    }
  ]);

  const [inputVal, setInputVal] = useState('');

  const handleSelectPreset = (key) => {
    const preset = PRESET_CONVERSATIONS[key];
    if (!preset) return;

    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: preset.question },
      {
        sender: 'ai',
        tag: preset.response.tag,
        text: preset.response.body,
        points: preset.response.points,
        urgency: preset.response.urgency,
        level: preset.response.level
      }
    ]);
  };

  const handleCustomSend = (e) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    const query = inputVal.trim();
    setInputVal('');

    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: query },
      {
        sender: 'ai',
        tag: 'Simulated Demo Response',
        text: `This is a simulated preview response regarding "${query}". Please note this frontend demo is not connected to a real AI model or healthcare database:`,
        points: [
          "Record when symptoms started, their severity, and any known triggers.",
          "This simulated response provides general information only and is not a medical diagnosis.",
          "Please consult a licensed medical professional for real health advice or diagnoses."
        ],
        urgency: "Informational Preview: Always consult a licensed physician.",
        level: "routine"
      }
    ]);
  };

  return (
    <div className="ai-demo-card" role="region" aria-label="Interactive AI Assistant Preview">
      {/* Top Header */}
      <div className="ai-demo-header">
        <div className="ai-demo-header-left">
          <div className="ai-status-indicator" title="Demo Mode Active" />
          <div>
            <div className="ai-header-title">Smart Healthcare Assistant (Simulated Demo)</div>
            <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>Simulated preview • Currently not connected to a live AI model</div>
          </div>
        </div>
        <div className="ai-header-badge">
          <ShieldCheck size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
          Simulated Demo Mode
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="ai-demo-conversation">
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-msg ${msg.sender}`}>
            <div className={`chat-avatar ${msg.sender}`}>
              {msg.sender === 'ai' ? <Bot size={18} /> : <User size={18} />}
            </div>
            <div className="chat-bubble">
              {msg.tag && (
                <div className="ai-disclaimer-tag">
                  <Sparkles size={12} />
                  <span>{msg.tag}</span>
                </div>
              )}
              <p style={{ margin: 0, color: msg.sender === 'user' ? '#FFFFFF' : 'var(--text-main)' }}>
                {msg.text}
              </p>
              {msg.points && msg.points.length > 0 && (
                <ul className="ai-response-list">
                  {msg.points.map((p, pIdx) => (
                    <li key={pIdx}>{p}</li>
                  ))}
                </ul>
              )}
              {msg.urgency && (
                <div className={`ai-urgency-badge ai-urgency-${msg.level || 'routine'}`}>
                  {msg.urgency}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Prompt Suggestions */}
      <div className="ai-demo-prompts">
        <span className="ai-prompt-label">Try asking:</span>
        <button
          type="button"
          className="prompt-chip"
          onClick={() => handleSelectPreset('bp')}
        >
          Blood pressure 135/85?
        </button>
        <button
          type="button"
          className="prompt-chip"
          onClick={() => handleSelectPreset('headache')}
        >
          Screen-strain headache
        </button>
        <button
          type="button"
          className="prompt-chip"
          onClick={() => handleSelectPreset('triage')}
        >
          GP vs ENT specialist?
        </button>
      </div>

      {/* Input Field */}
      <form onSubmit={handleCustomSend} className="ai-demo-input-bar">
        <input
          type="text"
          className="ai-demo-input"
          placeholder="Ask a health inquiry (e.g., 'Normal resting heart rate for adults?')..."
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          aria-label="Ask health inquiry"
        />
        <button type="submit" className="btn btn-primary btn-sm" aria-label="Send query">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
