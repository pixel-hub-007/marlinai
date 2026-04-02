import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Anchor, Heart, ArrowLeft, Menu, MoreVertical, Sparkles, PanelLeftClose, PanelLeft, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Button } from './ui/button';
import ChatHistory from './ChatHistory';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { API } from '../config';

const ChatInterface = ({ mode = 'maritime' }) => {
  const navigate = useNavigate();
  const { getAuthHeaders, isAuthenticated } = useAuth();
  const createSessionId = () =>
    `${mode}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState(createSessionId());
  const [showHistory, setShowHistory] = useState(true);
  const [feedbackGiven, setFeedbackGiven] = useState({});
  const [rateLimitError, setRateLimitError] = useState(false);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const prevAuthRef = useRef(isAuthenticated);

  const config = {
    maritime: {
      title: 'Maritime Assistant',
      icon: Anchor,
      color: '#00FFD1',
      gradient: 'linear-gradient(135deg, #00FFD1 0%, #0099CC 100%)',
      placeholder: 'Ask about SOLAS, MARPOL, navigation, or safety...',
      endpoint: '/chat',
      welcomeMessage: "Hello! I'm Marlin, your maritime assistant. I can help you with SOLAS regulations, MARPOL compliance, navigation procedures, and maritime safety. What would you like to know?"
    },
    friendly: {
      title: 'Friendly Companion',
      icon: Heart,
      color: '#FF6B9D',
      gradient: 'linear-gradient(135deg, #FF6B9D 0%, #C06C84 100%)',
      placeholder: 'Share what\'s on your mind...',
      endpoint: '/friendly-chat',
      welcomeMessage: "Hi there, friend! I'm here for you. Whether you're feeling lonely, stressed, or just need someone to talk to, I'm listening. How are you feeling today?"
    }
  };

  const currentConfig = config[mode];
  const Icon = currentConfig.icon;

  useEffect(() => {
    loadWelcomeMessage();
    inputRef.current?.focus();
  }, []);

  // Reset to fresh chat when user logs in
  useEffect(() => {
    if (isAuthenticated && !prevAuthRef.current) {
      setSessionId(createSessionId());
      loadWelcomeMessage();
      setFeedbackGiven({});
      setRateLimitError(false);
      setHistoryRefreshKey(k => k + 1);
    }
    prevAuthRef.current = isAuthenticated;
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const loadWelcomeMessage = () => {
    const welcomeMsg = {
      id: 'welcome',
      role: 'assistant',
      text: currentConfig.welcomeMessage,
      timestamp: new Date()
    };
    setMessages([welcomeMsg]);
  };

  const loadConversation = async (selectedSessionId) => {
    if (!selectedSessionId) {
      // New chat — full reset
      setSessionId(createSessionId());
      loadWelcomeMessage();
      setFeedbackGiven({});
      setRateLimitError(false);
      inputRef.current?.focus();
      return;
    }

    try {
      const endpoint = mode === 'maritime' ? '/chat' : '/friendly-chat';
      const response = await axios.get(`${API}${endpoint}/history/${selectedSessionId}`, {
        headers: getAuthHeaders()
      });

      const formattedMessages = response.data.messages.map(msg => ({
        id: msg._id || Math.random(),
        role: msg.role,
        text: msg.text,
        timestamp: new Date(msg.timestamp)
      }));

      setMessages(formattedMessages);
      setSessionId(selectedSessionId);
    } catch (error) {
      console.error('Error loading conversation:', error);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isTyping) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      text: inputValue,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageText = inputValue;
    setInputValue('');
    setIsTyping(true);
    setRateLimitError(false); // Reset rate limit error

    try {
      const response = await axios.post(`${API}${currentConfig.endpoint}`, {
        text: messageText,
        session_id: sessionId
      }, {
        headers: getAuthHeaders()
      });

      const aiMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        text: response.data.message,
        timestamp: new Date(response.data.timestamp)
      };
      setMessages(prev => [...prev, aiMessage]);
      // Refresh history sidebar so new session appears
      if (isAuthenticated) setHistoryRefreshKey(k => k + 1);
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Check for rate limit error (429)
      if (error.response?.status === 429) {
        setRateLimitError(true);
        const errorMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          text: error.response.data.detail || 'Marlin is taking a breather 🌊 Our AI has reached its daily request limit. Please try again in a few hours.',
          timestamp: new Date(),
          isError: true
        };
        setMessages(prev => [...prev, errorMessage]);
      } else {
        const backendError = error.response?.data?.detail;
        const errorMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          text: backendError || 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date(),
          isError: true
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } finally {
      setIsTyping(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const handleFeedback = async (messageId, rating) => {
    try {
      await axios.post(`${API}/feedback`, {
        message_id: messageId.toString(),
        session_id: sessionId,
        rating: rating,
        mode: mode
      }, {
        headers: getAuthHeaders()
      });

      // Mark feedback as given for this message
      setFeedbackGiven(prev => ({
        ...prev,
        [messageId]: rating
      }));
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  return (
    <div className="chat-interface">
      {/* History Sidebar */}
      {isAuthenticated && showHistory && (
        <ChatHistory
          mode={mode}
          onSelectSession={loadConversation}
          currentSessionId={sessionId}
          refreshKey={historyRefreshKey}
        />
      )}

      {/* Main Chat Area */}
      <div className="chat-main-area">
        {/* Header */}
        <header className="chat-header-modern">
          <div className="chat-header-left">
            <Button
              variant="ghost"
              className="back-btn"
              onClick={() => navigate('/mode-select')}
            >
              <ArrowLeft size={20} />
            </Button>

            {isAuthenticated && (
              <Button
                variant="ghost"
                className="back-btn"
                onClick={() => setShowHistory(!showHistory)}
              >
                {showHistory ? <PanelLeftClose size={20} /> : <PanelLeft size={20} />}
              </Button>
            )}
            
            <div className="chat-header-info">
              <div 
                className="chat-header-icon"
                style={{ background: currentConfig.gradient }}
              >
                <Icon size={24} />
              </div>
              <div>
                <h2 className="chat-header-title">{currentConfig.title}</h2>
                <p className="chat-header-status">
                  <span className="status-indicator"></span>
                  Online
                </p>
              </div>
            </div>
          </div>

          <div className="chat-header-actions">
            <Button variant="ghost" className="icon-btn">
              <Menu size={20} />
            </Button>
          </div>
        </header>

      {/* Messages Area */}
      <div className="chat-messages-modern">
        {rateLimitError && (
          <div className="rate-limit-banner">
            <div className="rate-limit-content">
              <span className="rate-limit-icon">🌊</span>
              <div>
                <div className="rate-limit-title">Rate Limit Reached</div>
                <div className="rate-limit-text">
                  Marlin has reached its daily API limit. Try again in a few hours or upgrade your Gemini API plan for unlimited access.
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="messages-container">
          {messages.map((message, index) => (
            <div
              key={message.id || index}
              className={`message-wrapper ${message.role}`}
            >
              {message.role === 'assistant' && (
                <div 
                  className="message-avatar"
                  style={{ background: currentConfig.gradient }}
                >
                  <Icon size={18} />
                </div>
              )}
              
              <div className={`message-bubble ${message.role} ${message.isError ? 'error-message' : ''}`}>
                <div className="message-text">{message.text}</div>
                <div className="message-meta">
                  <span className="message-time">{formatTime(message.timestamp)}</span>
                  
                  {/* Feedback buttons for assistant messages (not welcome or error messages) */}
                  {message.role === 'assistant' && message.id !== 'welcome' && !message.isError && (
                    <div className="message-feedback">
                      <button
                        onClick={() => handleFeedback(message.id, 'up')}
                        className={`feedback-btn ${feedbackGiven[message.id] === 'up' ? 'active' : ''}`}
                        disabled={feedbackGiven[message.id]}
                        title="Helpful"
                      >
                        <ThumbsUp size={14} />
                      </button>
                      <button
                        onClick={() => handleFeedback(message.id, 'down')}
                        className={`feedback-btn ${feedbackGiven[message.id] === 'down' ? 'active' : ''}`}
                        disabled={feedbackGiven[message.id]}
                        title="Not helpful"
                      >
                        <ThumbsDown size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="message-wrapper assistant">
              <div 
                className="message-avatar"
                style={{ background: currentConfig.gradient }}
              >
                <Icon size={18} />
              </div>
              <div className="message-bubble assistant typing">
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Floating particles */}
        <div className="chat-particles">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="chat-particle"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 10}s`,
                animationDuration: `${15 + Math.random() * 10}s`
              }}
            ></div>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="chat-input-modern">
        <div className="input-wrapper">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
            placeholder={currentConfig.placeholder}
            className="chat-textarea"
            rows="1"
            disabled={isTyping}
          />
          
          <Button
            onClick={handleSend}
            disabled={!inputValue.trim() || isTyping}
            className="send-btn-modern"
            style={{
              background: inputValue.trim() ? currentConfig.gradient : undefined
            }}
          >
            <Send size={20} />
          </Button>
        </div>
        
        <p className="input-hint">
          <Sparkles size={12} />
          Press Enter to send, Shift + Enter for new line
        </p>
      </div>
      </div>
    </div>
  );
};

export default ChatInterface;
