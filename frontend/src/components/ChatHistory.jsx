import React, { useState, useEffect } from 'react';
import { Plus, MessageSquare, Trash2, Clock, Search } from 'lucide-react';
import { Button } from './ui/button';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { API } from '../config';

const ChatHistory = ({ mode, onSelectSession, currentSessionId, refreshKey = 0 }) => {
  const { getAuthHeaders, isAuthenticated } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      loadSessions();
    }
  }, [mode, isAuthenticated, refreshKey]);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/history/sessions?mode=${mode}`, {
        headers: getAuthHeaders()
      });
      setSessions(response.data);
    } catch (error) {
      console.error('Error loading sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteSession = async (sessionId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;

    try {
      await axios.delete(`${API}/history/sessions/${sessionId}`, {
        headers: getAuthHeaders()
      });
      setSessions(sessions.filter(s => s.session_id !== sessionId));
      
      if (sessionId === currentSessionId) {
        onSelectSession(null); // Create new chat
      }
    } catch (error) {
      console.error('Error deleting session:', error);
    }
  };

  const groupSessionsByDate = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);

    const groups = {
      today: [],
      yesterday: [],
      lastWeek: [],
      older: []
    };

    sessions
      .filter(s => !searchQuery || s.title.toLowerCase().includes(searchQuery.toLowerCase()))
      .forEach(session => {
        const sessionDate = new Date(session.updated_at);
        if (sessionDate >= today) {
          groups.today.push(session);
        } else if (sessionDate >= yesterday) {
          groups.yesterday.push(session);
        } else if (sessionDate >= lastWeek) {
          groups.lastWeek.push(session);
        } else {
          groups.older.push(session);
        }
      });

    return groups;
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="chat-history-sidebar">
        <div className="chat-history-header">
          <h3>Chat History</h3>
        </div>
        <div className="history-empty">
          <MessageSquare size={48} />
          <p>Sign in to save your chat history</p>
        </div>
      </div>
    );
  }

  const groups = groupSessionsByDate();

  return (
    <div className="chat-history-sidebar">
      {/* Header */}
      <div className="chat-history-header">
        <Button onClick={() => onSelectSession(null)} className="new-chat-btn">
          <Plus size={20} />
          New Chat
        </Button>
      </div>

      {/* Search */}
      <div className="history-search">
        <Search size={18} className="search-icon" />
        <input
          type="text"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>

      {/* Sessions List */}
      <div className="history-list">
        {loading ? (
          <div className="history-loading">
            <div className="loading-spinner"></div>
            <p>Loading history...</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="history-empty">
            <MessageSquare size={48} />
            <p>No conversations yet</p>
            <span>Start chatting to see your history here</span>
          </div>
        ) : (
          <>
            {groups.today.length > 0 && (
              <div className="history-group">
                <h4 className="history-group-title">Today</h4>
                {groups.today.map(session => (
                  <SessionItem
                    key={session.session_id}
                    session={session}
                    isActive={session.session_id === currentSessionId}
                    onSelect={() => onSelectSession(session.session_id)}
                    onDelete={(e) => deleteSession(session.session_id, e)}
                    formatTime={formatTime}
                  />
                ))}
              </div>
            )}

            {groups.yesterday.length > 0 && (
              <div className="history-group">
                <h4 className="history-group-title">Yesterday</h4>
                {groups.yesterday.map(session => (
                  <SessionItem
                    key={session.session_id}
                    session={session}
                    isActive={session.session_id === currentSessionId}
                    onSelect={() => onSelectSession(session.session_id)}
                    onDelete={(e) => deleteSession(session.session_id, e)}
                    formatTime={formatTime}
                  />
                ))}
              </div>
            )}

            {groups.lastWeek.length > 0 && (
              <div className="history-group">
                <h4 className="history-group-title">Previous 7 Days</h4>
                {groups.lastWeek.map(session => (
                  <SessionItem
                    key={session.session_id}
                    session={session}
                    isActive={session.session_id === currentSessionId}
                    onSelect={() => onSelectSession(session.session_id)}
                    onDelete={(e) => deleteSession(session.session_id, e)}
                    formatTime={formatTime}
                  />
                ))}
              </div>
            )}

            {groups.older.length > 0 && (
              <div className="history-group">
                <h4 className="history-group-title">Older</h4>
                {groups.older.map(session => (
                  <SessionItem
                    key={session.session_id}
                    session={session}
                    isActive={session.session_id === currentSessionId}
                    onSelect={() => onSelectSession(session.session_id)}
                    onDelete={(e) => deleteSession(session.session_id, e)}
                    formatTime={formatTime}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const SessionItem = ({ session, isActive, onSelect, onDelete, formatTime }) => {
  const [showDelete, setShowDelete] = useState(false);

  return (
    <div
      className={`history-item ${isActive ? 'active' : ''}`}
      onClick={onSelect}
      onMouseEnter={() => setShowDelete(true)}
      onMouseLeave={() => setShowDelete(false)}
    >
      <div className="history-item-content">
        <MessageSquare size={16} className="history-item-icon" />
        <div className="history-item-text">
          <h5 className="history-item-title">{session.title}</h5>
          <p className="history-item-preview">{session.last_message}</p>
        </div>
      </div>
      <div className="history-item-meta">
        <span className="history-item-time">
          <Clock size={12} />
          {formatTime(session.updated_at)}
        </span>
        {showDelete && (
          <button
            className="history-item-delete"
            onClick={onDelete}
            title="Delete conversation"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
};

export default ChatHistory;
