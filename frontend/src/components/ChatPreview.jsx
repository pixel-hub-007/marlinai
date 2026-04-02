import React, { useState, useEffect, useRef } from 'react';
import { Send, Anchor } from 'lucide-react';
import { quickQuestions } from '../data/mock';
import axios from 'axios';
import { API } from '../config';

const ChatPreview = ({ compact = false, sessionId = null }) => {
  const createPreviewSessionId = () =>
    `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentSessionId] = useState(sessionId || createPreviewSessionId());
  const messagesEndRef = useRef(null);

  // Load conversation history on mount
  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadHistory = async () => {
    try {
      const response = await axios.get(`${API}/chat/history/${currentSessionId}`);
      if (response.data.messages && response.data.messages.length > 0) {
        const formattedMessages = response.data.messages.map(msg => ({
          id: msg._id || Math.random(),
          type: msg.role === 'user' ? 'user' : 'assistant',
          text: msg.text,
          timestamp: new Date(msg.timestamp)
        }));
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim()) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: inputValue,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageText = inputValue;
    setInputValue('');
    setIsTyping(true);

    try {
      // Send to backend
      const response = await axios.post(`${API}/chat`, {
        text: messageText,
        session_id: currentSessionId
      });

      const aiMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        text: response.data.message,
        timestamp: new Date(response.data.timestamp)
      };
      
      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const backendError = error.response?.data?.detail;
      const errorMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        text: backendError || 'Sorry, I encountered an error processing your request. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickQuestion = (question) => {
    setInputValue(question);
  };

  const formatTime = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className={`chat-preview ${compact ? 'compact' : ''}`}>
      {/* Chat header */}
      <div className="chat-header">
        <div className="chat-header-content">
          <div className="marlin-avatar">
            <Anchor size={24} />
          </div>
          <div>
            <h3 className="chat-title">Marlin Assistant</h3>
            <p className="chat-status">
              <span className="status-dot"></span>
              Online & Ready
            </p>
          </div>
        </div>
      </div>

      {/* Messages area */}
      <div className="chat-messages">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`message message-${message.type}`}
          >
            {message.type === 'assistant' && (
              <div className="message-avatar">
                <Anchor size={16} />
              </div>
            )}
            <div className="message-content">
              <p className="message-text">{message.text}</p>
              <span className="message-time">{formatTime(message.timestamp)}</span>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="message message-assistant">
            <div className="message-avatar">
              <Anchor size={16} />
            </div>
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick questions */}
      {!compact && messages.length === 0 && (
        <div className="quick-questions">
          <p className="quick-questions-label">Try asking:</p>
          <div className="quick-questions-grid">
            {quickQuestions.map((question, idx) => (
              <button
                key={idx}
                onClick={() => handleQuickQuestion(question)}
                className="quick-question-btn"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="chat-input-area">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask Marlin about maritime operations..."
          className="chat-input"
        />
        <button
          onClick={handleSend}
          className="chat-send-btn"
          disabled={!inputValue.trim()}
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};

export default ChatPreview;
