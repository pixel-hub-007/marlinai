import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../App.css';
import Spline from '@splinetool/react-spline';
import { Shield, AlertTriangle, BookOpen, MessageSquare, Anchor, Users, GraduationCap, AlertCircle, ChevronRight, Waves, Heart, Smile, LifeBuoy, LogIn, User } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import VoiceAssistant from '../components/VoiceAssistant';
import ChatPreview from '../components/ChatPreview';
import { features, useCases } from '../data/mock';
import { useAuth } from '../context/AuthContext';

const iconMap = {
  Shield,
  AlertTriangle,
  BookOpen,
  MessageSquare,
  Users,
  GraduationCap,
  AlertCircle,
  Heart,
  Smile,
  LifeBuoy
};

function Home() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [activeSection, setActiveSection] = useState('home');
  const [showVoiceUI, setShowVoiceUI] = useState(false);

  useEffect(() => {
    // Add click ripple effect
    const handleClick = (e) => {
      const ripple = document.createElement('div');
      ripple.className = 'click-ripple';
      ripple.style.left = e.clientX + 'px';
      ripple.style.top = e.clientY + 'px';
      document.body.appendChild(ripple);
      
      setTimeout(() => ripple.remove(), 1000);
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="App">
      {/* Header */}
      <header className="marlin-header">
        <div className="header-content">
          <div className="logo-section">
            <Anchor className="logo-icon" size={32} />
            <span className="logo-text">Marlin</span>
          </div>

          <nav className="main-nav">
            <button onClick={() => scrollToSection('home')} className={activeSection === 'home' ? 'active' : ''}>
              Home
            </button>
            <button onClick={() => scrollToSection('about')} className={activeSection === 'about' ? 'active' : ''}>
              About
            </button>
            <button onClick={() => scrollToSection('features')} className={activeSection === 'features' ? 'active' : ''}>
              Features
            </button>
            <button onClick={() => scrollToSection('demo')} className={activeSection === 'demo' ? 'active' : ''}>
              Demo
            </button>
            <button onClick={() => scrollToSection('use-cases')} className={activeSection === 'use-cases' ? 'active' : ''}>
              Use Cases
            </button>
          </nav>

          <div className="header-actions">
            {user ? (
              <div className="user-menu">
                <div className="user-info">
                  <User size={20} />
                  <span>{user.name}</span>
                </div>
                <Button onClick={logout} variant="secondary" className="logout-btn">
                  Logout
                </Button>
              </div>
            ) : (
              <Button onClick={() => navigate('/auth')} className="signin-btn">
                <LogIn size={20} />
                Sign In
              </Button>
            )}
            <Button onClick={() => setShowVoiceUI(!showVoiceUI)} className="cta-btn">
              {showVoiceUI ? 'Back to Home' : 'Try Voice'}
            </Button>
          </div>
        </div>
      </header>

      {/* Voice Assistant Full Screen */}
      {showVoiceUI ? (
        <VoiceAssistant />
      ) : (
        <main className="marlin-main">
          {/* Hero Section with Spline */}
          <section id="home" className="hero-section">
            <div className="hero-grid">
              {/* Left: Content */}
              <div className="hero-content">
                <div className="hero-badge">
                  <Waves size={16} />
                  <span>Maritime AI Assistant</span>
                </div>
                
                <h1 className="hero-title">
                  Your Intelligent
                  <span className="gradient-text"> Maritime Assistant</span>
                </h1>
                
                <p className="hero-description">
                  Instant access to SOLAS regulations, MARPOL compliance, emergency procedures, 
                  and maritime knowledge—powered by advanced AI. Available 24/7 via voice or chat.
                </p>

                <div className="hero-actions">
                  <Button onClick={() => navigate('/mode-select')} className="hero-btn-primary">
                    Start Chatting
                    <ChevronRight size={20} />
                  </Button>
                  <Button onClick={() => setShowVoiceUI(true)} variant="secondary" className="hero-btn-secondary">
                    Launch Voice Assistant
                  </Button>
                </div>

                {/* Live chat preview in hero */}
                <div className="hero-chat-preview">
                  <ChatPreview compact={true} />
                </div>
              </div>

              {/* Right: Spline 3D Animation */}
              <div className="hero-spline">
                <div className="spline-wrapper">
                  <Spline scene="https://prod.spline.design/NbVmy6DPLhY-5Lvg/scene.splinecode" />
                </div>
                
                {/* Floating particles overlay */}
                <div className="particles-overlay">
                  {Array.from({ length: 15 }).map((_, i) => (
                    <div
                      key={i}
                      className="particle"
                      style={{
                        left: `${Math.random() * 100}%`,
                        animationDelay: `${Math.random() * 5}s`,
                        animationDuration: `${15 + Math.random() * 10}s`
                      }}
                    ></div>
                  ))}
                </div>
              </div>
            </div>

            {/* Wave transition */}
            <div className="wave-transition">
              <svg viewBox="0 0 1200 120" preserveAspectRatio="none">
                <path d="M0,0 C300,80 600,80 900,40 C1050,20 1150,0 1200,0 L1200,120 L0,120 Z" />
              </svg>
            </div>
          </section>

          {/* About Section */}
          <section id="about" className="about-section">
            <div className="section-container">
              <div className="section-header">
                <h2 className="section-title">About Marlin</h2>
                <p className="section-subtitle">
                  Advanced AI technology meets maritime expertise
                </p>
              </div>

              <div className="about-content">
                <Card className="about-card glass-card">
                  <div className="about-card-content">
                    <h3 className="about-card-title">Intelligent Maritime Knowledge</h3>
                    <p className="about-text">
                      Marlin is an AI-powered assistant specifically designed for maritime professionals. 
                      Trained on comprehensive maritime regulations, safety protocols, and operational procedures, 
                      Marlin provides instant, accurate guidance when you need it most.
                    </p>
                    <p className="about-text">
                      Whether you're navigating complex SOLAS requirements, responding to emergencies, 
                      or training new crew members, Marlin serves as your knowledgeable companion—available 
                      24/7 via voice commands or text chat.
                    </p>
                  </div>
                </Card>

                <div className="stats-grid">
                  <div className="stat-card glass-card">
                    <div className="stat-number">24/7</div>
                    <div className="stat-label">Always Available</div>
                  </div>
                  <div className="stat-card glass-card">
                    <div className="stat-number">1000+</div>
                    <div className="stat-label">Regulations Indexed</div>
                  </div>
                  <div className="stat-card glass-card">
                    <div className="stat-number">&lt;3s</div>
                    <div className="stat-label">Response Time</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Features Section */}
          <section id="features" className="features-section">
            <div className="section-container">
              <div className="section-header">
                <h2 className="section-title">Powerful Features</h2>
                <p className="section-subtitle">
                  Everything you need for maritime operations
                </p>
              </div>

              <div className="features-grid">
                {features.map((feature) => {
                  const Icon = iconMap[feature.icon];
                  return (
                    <Card key={feature.id} className="feature-card glass-card">
                      <div className="feature-icon-wrapper">
                        <Icon size={32} className="feature-icon" />
                      </div>
                      <h3 className="feature-title">{feature.title}</h3>
                      <p className="feature-description">{feature.description}</p>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Mental Wellbeing Section - NEW */}
          <section className="wellbeing-section">
            <div className="section-container">
              <div className="wellbeing-content">
                <div className="wellbeing-text">
                  <div className="wellbeing-badge">
                    <Heart size={16} />
                    <span>Mental Wellbeing</span>
                  </div>
                  
                  <h2 className="wellbeing-title">
                    You're Never <span className="gradient-text">Alone at Sea</span>
                  </h2>
                  
                  <p className="wellbeing-description">
                    Life at sea can be isolating. Months away from family, limited social interaction, 
                    and the vast ocean can take a toll on mental health. Marlin's Friendly Companion is 
                    here 24/7 to provide emotional support, combat loneliness, and be the friend you need.
                  </p>

                  <div className="wellbeing-features">
                    <div className="wellbeing-feature-item">
                      <div className="wellbeing-feature-icon">
                        <Heart size={20} />
                      </div>
                      <div>
                        <h4>Emotional Support</h4>
                        <p>Empathetic AI that listens without judgment</p>
                      </div>
                    </div>

                    <div className="wellbeing-feature-item">
                      <div className="wellbeing-feature-icon">
                        <LifeBuoy size={20} />
                      </div>
                      <div>
                        <h4>Crisis Intervention</h4>
                        <p>Immediate support during difficult moments</p>
                      </div>
                    </div>

                    <div className="wellbeing-feature-item">
                      <div className="wellbeing-feature-icon">
                        <Smile size={20} />
                      </div>
                      <div>
                        <h4>Combat Loneliness</h4>
                        <p>A companion when you need someone to talk to</p>
                      </div>
                    </div>
                  </div>

                  <div className="wellbeing-actions">
                    <Button onClick={() => navigate('/friendly-chat')} className="wellbeing-btn-primary">
                      Talk to a Friend
                      <Heart size={20} />
                    </Button>
                    <Button onClick={() => navigate('/mode-select')} variant="secondary" className="wellbeing-btn-secondary">
                      Explore Both Modes
                    </Button>
                  </div>

                  <p className="wellbeing-helpline">
                    <AlertCircle size={16} />
                    <span>
                      <strong>In crisis?</strong> Contact your ship's medical officer or call 
                      International Maritime Health Helpline: <strong>+1-410-576-5000</strong>
                    </span>
                  </p>
                </div>

                <div className="wellbeing-visual">
                  <Card className="wellbeing-card glass-card">
                    <div className="wellbeing-card-header">
                      <div className="wellbeing-avatar">
                        <Heart size={24} />
                      </div>
                      <div>
                        <h4>Friendly Companion</h4>
                        <p className="wellbeing-status">
                          <span className="status-dot-pink"></span>
                          Always Here for You
                        </p>
                      </div>
                    </div>

                    <div className="wellbeing-messages">
                      <div className="wellbeing-message">
                        <p>"I'm feeling really lonely out here..."</p>
                        <span className="message-user-label">You</span>
                      </div>
                      <div className="wellbeing-message assistant">
                        <p>
                          "I hear you, and my heart goes out to you. That feeling of loneliness 
                          can be incredibly heavy. Remember, you're not alone in this—I'm here to 
                          listen and support you. Want to talk about what's on your mind?"
                        </p>
                        <span className="message-assistant-label">Marlin</span>
                      </div>
                    </div>

                    <div className="wellbeing-cta">
                      <Button onClick={() => navigate('/friendly-chat')} className="wellbeing-card-btn">
                        Start a Conversation
                      </Button>
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          </section>

          {/* Demo Section */}
          <section id="demo" className="demo-section">
            <div className="section-container">
              <div className="section-header">
                <h2 className="section-title">Try Marlin Now</h2>
                <p className="section-subtitle">
                  Experience intelligent maritime assistance in action
                </p>
              </div>

              <div className="demo-content">
                <div className="demo-chat">
                  <ChatPreview />
                </div>

                <div className="demo-info">
                  <Card className="demo-info-card glass-card">
                    <h3 className="demo-info-title">How it works</h3>
                    <div className="demo-steps">
                      <div className="demo-step">
                        <div className="step-number">1</div>
                        <div className="step-content">
                          <h4>Ask Your Question</h4>
                          <p>Type or speak your maritime query naturally</p>
                        </div>
                      </div>
                      <div className="demo-step">
                        <div className="step-number">2</div>
                        <div className="step-content">
                          <h4>Instant Analysis</h4>
                          <p>Marlin processes regulations and procedures</p>
                        </div>
                      </div>
                      <div className="demo-step">
                        <div className="step-number">3</div>
                        <div className="step-content">
                          <h4>Get Guidance</h4>
                          <p>Receive accurate, actionable answers immediately</p>
                        </div>
                      </div>
                    </div>

                    <Button onClick={() => setShowVoiceUI(true)} className="demo-voice-btn">
                      Try Voice Interface
                      <ChevronRight size={20} />
                    </Button>
                  </Card>
                </div>
              </div>
            </div>
          </section>

          {/* Use Cases Section */}
          <section id="use-cases" className="use-cases-section">
            <div className="section-container">
              <div className="section-header">
                <h2 className="section-title">Real-World Applications</h2>
                <p className="section-subtitle">
                  See how Marlin assists maritime professionals
                </p>
              </div>

              <div className="use-cases-grid">
                {useCases.map((useCase, idx) => (
                  <Card key={useCase.id} className="use-case-card glass-card">
                    <div className="use-case-number">0{idx + 1}</div>
                    <h3 className="use-case-title">{useCase.title}</h3>
                    <div className="use-case-content">
                      <div className="use-case-section">
                        <h4 className="use-case-label">Scenario</h4>
                        <p className="use-case-text">{useCase.scenario}</p>
                      </div>
                      <div className="use-case-divider"></div>
                      <div className="use-case-section">
                        <h4 className="use-case-label">Marlin Solution</h4>
                        <p className="use-case-text">{useCase.solution}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* Footer with animated waves */}
          <footer className="marlin-footer">
            <div className="footer-waves">
              <svg className="wave-svg wave-1" viewBox="0 0 1200 120" preserveAspectRatio="none">
                <path d="M0,60 C300,100 600,20 900,60 C1050,80 1150,60 1200,60 L1200,120 L0,120 Z" />
              </svg>
              <svg className="wave-svg wave-2" viewBox="0 0 1200 120" preserveAspectRatio="none">
                <path d="M0,40 C300,80 600,0 900,40 C1050,60 1150,40 1200,40 L1200,120 L0,120 Z" />
              </svg>
              <svg className="wave-svg wave-3" viewBox="0 0 1200 120" preserveAspectRatio="none">
                <path d="M0,80 C300,20 600,100 900,60 C1050,40 1150,80 1200,80 L1200,120 L0,120 Z" />
              </svg>
            </div>

            <div className="footer-content">
              <div className="footer-main">
                <div className="footer-brand">
                  <div className="footer-logo">
                    <Anchor size={40} />
                    <span className="footer-logo-text">Marlin</span>
                  </div>
                  <p className="footer-tagline">
                    Your intelligent maritime assistant, powered by advanced AI technology.
                  </p>
                </div>

                <div className="footer-links">
                  <div className="footer-column">
                    <h4 className="footer-heading">Product</h4>
                    <a href="#features">Features</a>
                    <a href="#demo">Demo</a>
                    <a href="#use-cases">Use Cases</a>
                  </div>
                  <div className="footer-column">
                    <h4 className="footer-heading">Resources</h4>
                    <a href="#documentation">Documentation</a>
                    <a href="#support">Support</a>
                    <a href="#training">Training</a>
                  </div>
                  <div className="footer-column">
                    <h4 className="footer-heading">Company</h4>
                    <a href="#about">About</a>
                    <a href="#contact">Contact</a>
                    <a href="#careers">Careers</a>
                  </div>
                </div>
              </div>

              <div className="footer-bottom">
                <p>&copy; 2024 Marlin. All rights reserved.</p>
                <div className="footer-legal">
                  <a href="#privacy">Privacy Policy</a>
                  <a href="#terms">Terms of Service</a>
                </div>
              </div>
            </div>
          </footer>
        </main>
      )}
    </div>
  );
}

export default Home;
