import React, { useState } from 'react';
import api from '../../../lib/api';
import './AiCoach.css';

export default function AiCoach() {
  const [messages, setMessages] = useState<{ role: 'user' | 'coach'; content: string }[]>([
    { role: 'coach', content: 'Hi! I am your GlowRep AI Fitness Coach. Ask me anything about workouts, diet, or fitness.' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.post('/api/ai/coach', { message: userMessage });
      const coachReply = response.data.data.reply;
      setMessages((prev) => [...prev, { role: 'coach', content: coachReply }]);
    } catch (error) {
      console.error('Error communicating with AI Coach:', error);
      setMessages((prev) => [...prev, { role: 'coach', content: 'Sorry, I am having trouble connecting to my knowledge base right now. Please try again later.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  return (
    <div className="ai-coach-container">
      <div className="ai-coach-header">
        <h2>🤖 AI Fitness Coach</h2>
        <p>Powered by GlowRep RAG Architecture</p>
      </div>

      <div className="ai-coach-chatbox">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-message ${msg.role}`}>
            <div className="chat-bubble">{msg.content}</div>
          </div>
        ))}
        {loading && (
          <div className="chat-message coach">
            <div className="chat-bubble loading">...</div>
          </div>
        )}
      </div>

      <div className="ai-coach-input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Ask for a 4-day workout plan, or how to do a bench press..."
          disabled={loading}
        />
        <button onClick={sendMessage} disabled={loading || !input.trim()}>
          Send
        </button>
      </div>
    </div>
  );
}
