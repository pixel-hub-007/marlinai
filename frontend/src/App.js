import React from 'react';
import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Home from './pages/Home';
import ModeSelection from './components/ModeSelection';
import ChatInterface from './components/ChatInterface';
import VoiceAssistant from './components/VoiceAssistant';
import AuthPage from './components/AuthPage';

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/auth" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/mode-select" element={<ModeSelection />} />
            <Route path="/maritime-chat" element={<ChatInterface mode="maritime" />} />
            <Route path="/friendly-chat" element={<ChatInterface mode="friendly" />} />
            <Route path="/maritime-voice" element={<VoiceAssistant mode="maritime" />} />
            <Route path="/friendly-voice" element={<VoiceAssistant mode="friendly" />} />
          </Routes>
        </BrowserRouter>
      </div>
    </AuthProvider>
  );
}

export default App;
