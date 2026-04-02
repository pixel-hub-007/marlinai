import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, Square, Anchor, Heart, ArrowLeft } from 'lucide-react';
import { Button } from './ui/button';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../config';
import { useAuth } from '../context/AuthContext';

const VoiceAssistant = ({ mode = 'maritime' }) => {
  const navigate = useNavigate();
  const { getAuthHeaders } = useAuth();

  // States: idle | listening | processing | responding | error
  const [state, setState] = useState('idle');
  const [transcription, setTranscription] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [particles, setParticles] = useState([]);
  const [micDevices, setMicDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioPlayerRef = useRef(null);
  const streamRef = useRef(null);

  const createSessionId = () =>
    `voice_${mode}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const [sessionId] = useState(createSessionId());

  const modeConfig = {
    maritime: {
      title: 'Maritime Voice Assistant',
      subtitle: 'Ask about SOLAS, MARPOL, navigation, or safety',
      icon: Anchor,
      gradient: 'linear-gradient(135deg, #00FFD1 0%, #0099CC 100%)',
      color: '#00FFD1'
    },
    friendly: {
      title: 'Friendly Voice Companion',
      subtitle: "I'm here to listen — speak freely",
      icon: Heart,
      gradient: 'linear-gradient(135deg, #FF6B9D 0%, #C06C84 100%)',
      color: '#FF6B9D'
    }
  };

  const config = modeConfig[mode] || modeConfig.maritime;

  useEffect(() => {
    const newParticles = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 4 + 2,
      duration: Math.random() * 10 + 15,
      delay: Math.random() * 5
    }));
    setParticles(newParticles);
  }, []);

  // Enumerate microphone devices so user can pick the right one (e.g. when HDMI is connected)
  useEffect(() => {
    const loadDevices = async () => {
      try {
        // Request permission first so device labels are visible
        await navigator.mediaDevices.getUserMedia({ audio: true }).then(s => s.getTracks().forEach(t => t.stop()));
        const devices = await navigator.mediaDevices.enumerateDevices();
        const mics = devices.filter(d => d.kind === 'audioinput');
        setMicDevices(mics);
        // Auto-select: prefer built-in/internal mic over HDMI
        const builtin = mics.find(d =>
          d.label.toLowerCase().includes('built-in') ||
          d.label.toLowerCase().includes('internal') ||
          d.label.toLowerCase().includes('microphone array')
        );
        setSelectedDeviceId((builtin || mics[0])?.deviceId || '');
      } catch (e) {
        // Permission denied — will be handled in startRecording
      }
    };
    loadDevices();
    navigator.mediaDevices.addEventListener('devicechange', loadDevices);
    return () => navigator.mediaDevices.removeEventListener('devicechange', loadDevices);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, []);

  const sendAudioToBackend = useCallback(async (audioBlob, mimeType) => {
    setState('processing');
    try {
      const ext = mimeType.includes('webm') ? 'webm' : 'mp4';
      const formData = new FormData();
      formData.append('audio', audioBlob, `recording.${ext}`);
      formData.append('session_id', sessionId);
      formData.append('mode', mode);

      const response = await axios.post(`${API}/voice/chat`, formData, {
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'multipart/form-data'
        },
        responseType: 'blob',
        timeout: 120000
      });

      const transcriptionText = response.headers['x-transcription'] || '';
      const aiText = response.headers['x-ai-response'] || '';

      setTranscription(decodeURIComponent(transcriptionText));
      setAiResponse(decodeURIComponent(aiText));

      // Play audio response
      const audioUrl = URL.createObjectURL(response.data);
      const audio = new Audio(audioUrl);
      audioPlayerRef.current = audio;

      setState('responding');
      audio.onended = () => { setState('idle'); URL.revokeObjectURL(audioUrl); };
      audio.onerror = () => { setState('idle'); URL.revokeObjectURL(audioUrl); };
      audio.play();

    } catch (err) {
      console.error('Voice chat error:', err);
      const detail = err.response?.data?.detail ||
        (err.response?.data instanceof Blob ? 'Voice processing failed' : err.message);
      setErrorMsg(typeof detail === 'string' ? detail : 'Voice chat failed. Please try again.');
      setState('error');
    }
  }, [sessionId, mode, getAuthHeaders]);

  const startRecording = useCallback(async () => {
    try {
      setErrorMsg('');
      setTranscription('');
      setAiResponse('');

      const audioConstraints = selectedDeviceId
        ? { deviceId: { exact: selectedDeviceId } }
        : true;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        sendAudioToBackend(audioBlob, mimeType);
      };

      mediaRecorder.start();
      setState('listening');
    } catch (err) {
      console.error('Microphone error:', err);
      setErrorMsg('Microphone access denied. Please allow microphone permissions.');
      setState('error');
    }
  }, [sendAudioToBackend, selectedDeviceId]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  }, []);

  const handleMicClick = useCallback(() => {
    if (state === 'listening') {
      stopRecording();
      setState('processing');
    } else if (state === 'idle' || state === 'error') {
      startRecording();
    }
  }, [state, startRecording, stopRecording]);

  const stateLabels = {
    idle: { label: 'Tap to Speak', description: 'Press the microphone to start' },
    listening: { label: 'Listening...', description: 'Speak now — tap again to stop' },
    processing: { label: 'Processing...', description: 'Transcribing and generating response' },
    responding: { label: 'Speaking...', description: 'Marlin is responding' },
    error: { label: 'Error', description: errorMsg || 'Something went wrong' }
  };

  const currentLabel = stateLabels[state];

  return (
    <div className="voice-assistant-container">
      {/* Background */}
      <div className="ocean-gradient"></div>
      <div className="radar-sweep"></div>

      <div className="bubbles-container">
        {particles.map((particle) => (
          <div
            key={particle.id}
            className="bubble"
            style={{
              left: `${particle.x}%`,
              bottom: `${particle.y}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              animationDuration: `${particle.duration}s`,
              animationDelay: `${particle.delay}s`
            }}
          ></div>
        ))}
      </div>

      <div className="caustic-overlay"></div>

      {/* Main content */}
      <div className="voice-content">
        <Button
          variant="ghost"
          className="voice-back-btn"
          onClick={() => navigate('/mode-select')}
          style={{ position: 'absolute', top: '1rem', left: '1rem', color: '#fff' }}
        >
          <ArrowLeft size={20} />
        </Button>

        <h2 className="voice-title">{config.title}</h2>
        <p className="voice-subtitle">{config.subtitle}</p>

        {/* Microphone device selector — shown when multiple input devices found */}
        {micDevices.length > 1 && (
          <div style={{ marginBottom: '1rem', textAlign: 'center' }}>
            <select
              value={selectedDeviceId}
              onChange={e => setSelectedDeviceId(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '8px',
                color: '#fff',
                padding: '0.4rem 0.75rem',
                fontSize: '0.8rem',
                cursor: 'pointer',
                maxWidth: '280px'
              }}
            >
              {micDevices.map(d => (
                <option key={d.deviceId} value={d.deviceId} style={{ background: '#1a2a3a', color: '#fff' }}>
                  {d.label || `Microphone ${d.deviceId.slice(0, 6)}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Voice orb */}
        <div className="voice-orb-wrapper" onClick={handleMicClick} style={{ cursor: 'pointer' }}>
          {state === 'listening' && (
            <>
              <div className="sonar-ring sonar-ring-1"></div>
              <div className="sonar-ring sonar-ring-2"></div>
              <div className="sonar-ring sonar-ring-3"></div>
            </>
          )}

          {state === 'processing' && (
            <>
              <div className="processing-ring processing-ring-1"></div>
              <div className="processing-ring processing-ring-2"></div>
              <div className="processing-particles">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="processing-particle"
                    style={{ transform: `rotate(${i * 30}deg) translateY(-80px)` }}
                  ></div>
                ))}
              </div>
            </>
          )}

          <div className={`voice-orb voice-orb-${state}`}>
            <div className="orb-inner">
              <div className="orb-core"></div>

              {state === 'responding' && (
                <div className="waveform">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className={`wave-bar wave-bar-${i} active`}></div>
                  ))}
                </div>
              )}

              {(state === 'idle' || state === 'error') && (
                <Mic className="voice-icon" size={48} />
              )}

              {state === 'listening' && (
                <Square className="voice-icon" size={36} style={{ fill: 'currentColor' }} />
              )}
            </div>
          </div>
        </div>

        {/* State indicator */}
        <div className="voice-state-info">
          <h3 className="state-label">{currentLabel.label}</h3>
          <p className="state-description">{currentLabel.description}</p>
        </div>

        {/* Transcription display */}
        {transcription && (
          <div style={{
            maxWidth: '600px', margin: '1rem auto', padding: '0.75rem 1rem',
            background: 'rgba(255,255,255,0.08)', borderRadius: '12px',
            color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', textAlign: 'center'
          }}>
            <strong style={{ color: config.color }}>You said:</strong> {transcription}
          </div>
        )}

        {aiResponse && (
          <div style={{
            maxWidth: '600px', margin: '0.5rem auto', padding: '0.75rem 1rem',
            background: 'rgba(255,255,255,0.05)', borderRadius: '12px',
            color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', textAlign: 'center',
            maxHeight: '120px', overflowY: 'auto'
          }}>
            <strong style={{ color: config.color }}>Marlin:</strong> {aiResponse}
          </div>
        )}

        {state === 'error' && (
          <div style={{
            maxWidth: '600px', margin: '1rem auto', padding: '0.75rem 1rem',
            background: 'rgba(255,80,80,0.15)', borderRadius: '12px',
            color: '#ff9999', fontSize: '0.85rem', textAlign: 'center'
          }}>
            {errorMsg}
          </div>
        )}

        {/* Controls */}
        <div className="voice-controls">
          <Button
            onClick={handleMicClick}
            className="voice-control-btn"
            disabled={state === 'processing' || state === 'responding'}
          >
            {state === 'listening' ? <Square size={20} /> : <Mic size={20} />}
            {state === 'listening' ? 'Stop Recording' :
             state === 'processing' ? 'Processing...' :
             state === 'responding' ? 'Speaking...' : 'Start Speaking'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default VoiceAssistant;
