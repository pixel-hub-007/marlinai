import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Anchor, Heart, Shield, MessageCircle, ArrowRight, Sparkles, User, LogIn } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { useAuth } from '../context/AuthContext';

const ModeSelection = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const modes = [
    {
      id: 'maritime',
      title: 'Maritime Mode',
      icon: Anchor,
      color: 'cyan',
      gradient: 'from-cyan-500 to-blue-600',
      description: 'Expert guidance on SOLAS, MARPOL, navigation, and maritime regulations',
      features: [
        'SOLAS & MARPOL compliance',
        'Emergency procedures',
        'Navigation protocols',
        'Safety regulations'
      ],
      route: '/maritime-chat',
      badge: 'Professional'
    },
    {
      id: 'friendly',
      title: 'Friendly Companion',
      icon: Heart,
      color: 'pink',
      gradient: 'from-pink-500 to-rose-600',
      description: 'Your compassionate friend for mental wellbeing and emotional support',
      features: [
        '24/7 emotional support',
        'Combat loneliness',
        'Crisis intervention',
        'Safe space to talk'
      ],
      route: '/friendly-chat',
      badge: 'Mental Wellbeing'
    }
  ];

  return (
    <div className="mode-selection-container">
      {/* Background effects */}
      <div className="mode-bg-gradient"></div>
      <div className="mode-particles">
        {Array.from({ length: 30 }).map((_, i) => (
          <div
            key={i}
            className="mode-particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${10 + Math.random() * 10}s`
            }}
          ></div>
        ))}
      </div>

      <div className="mode-content">
        {/* Header */}
        <div className="mode-header">
          <div className="mode-logo">
            <Anchor className="mode-logo-icon" size={48} />
            <span className="mode-logo-text">Marlin</span>
          </div>
          
          {user && (
            <div className="mode-user-info">
              <div className="mode-user-avatar">
                <User size={20} />
              </div>
              <div>
                <p className="mode-user-name">{user.name}</p>
                <button onClick={logout} className="mode-logout-btn">Logout</button>
              </div>
            </div>
          )}
          
          <h1 className="mode-title">
            Choose Your <span className="gradient-text-alt">Experience</span>
          </h1>
          <p className="mode-subtitle">
            Select the mode that best fits your needs right now
          </p>
        </div>

        {/* Mode Cards */}
        <div className="modes-grid">
          {modes.map((mode) => {
            const Icon = mode.icon;
            return (
              <Card
                key={mode.id}
                className={`mode-card mode-card-${mode.color}`}
                onClick={() => navigate(mode.route)}
              >
                <div className="mode-card-badge">{mode.badge}</div>
                
                <div className="mode-card-icon-wrapper">
                  <div className={`mode-card-icon mode-icon-${mode.color}`}>
                    <Icon size={40} />
                  </div>
                  <div className="mode-icon-glow"></div>
                </div>

                <h2 className="mode-card-title">{mode.title}</h2>
                <p className="mode-card-description">{mode.description}</p>

                <div className="mode-features">
                  {mode.features.map((feature, idx) => (
                    <div key={idx} className="mode-feature">
                      <Sparkles size={14} className="mode-feature-icon" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                <Button className={`mode-select-btn mode-btn-${mode.color}`}>
                  Get Started
                  <ArrowRight size={20} />
                </Button>

                <div className="mode-card-glow"></div>
              </Card>
            );
          })}
        </div>

        {/* Bottom info */}
        <div className="mode-info">
          <Shield size={20} />
          <span>Your conversations are private and secure</span>
        </div>
      </div>
    </div>
  );
};

export default ModeSelection;
