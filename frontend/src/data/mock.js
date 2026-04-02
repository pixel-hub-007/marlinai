// Mock data for Marlin maritime assistant

export const mockChatMessages = [
  {
    id: 1,
    type: 'user',
    text: 'What are the requirements for life jacket maintenance under SOLAS?',
    timestamp: new Date(Date.now() - 120000)
  },
  {
    id: 2,
    type: 'assistant',
    text: 'Under SOLAS Chapter III, Regulation 20, life jackets must be inspected monthly and serviced annually by approved service stations. Key requirements include:\n\n• Visual inspection for tears, holes, or deterioration\n• Inflation mechanism testing\n• Retroreflective tape condition check\n• Whistle and light functionality verification\n• Proper stowage in accessible locations\n\nWould you like specific guidance on inspection procedures?',
    timestamp: new Date(Date.now() - 115000)
  },
  {
    id: 3,
    type: 'user',
    text: 'Yes, what should I check during monthly inspection?',
    timestamp: new Date(Date.now() - 60000)
  },
  {
    id: 4,
    type: 'assistant',
    text: 'For monthly life jacket inspections, follow this checklist:\n\n1. **Visual Examination**\n   - Check fabric for tears, rot, or mildew\n   - Inspect seams and stitching\n   - Verify all straps and buckles are intact\n\n2. **Inflation Components**\n   - Ensure CO2 cylinder is properly secured\n   - Check indicator (green = good)\n   - Test oral inflation tube for leaks\n\n3. **Safety Features**\n   - Verify whistle is attached and functional\n   - Check retro-reflective tape condition\n   - Ensure light is present and batteries valid\n\nDocument all findings in your safety management system.',
    timestamp: new Date(Date.now() - 55000)
  }
];

export const quickQuestions = [
  "What's the protocol for man overboard?",
  "MARPOL Annex VI compliance requirements?",
  "Emergency fire procedures on deck?",
  "Navigation in restricted visibility?"
];

export const features = [
  {
    id: 1,
    title: "SOLAS & MARPOL Expert",
    description: "Instant access to maritime regulations, safety protocols, and compliance requirements with real-time updates.",
    icon: "Shield"
  },
  {
    id: 2,
    title: "Emergency Response",
    description: "Step-by-step guidance for critical situations including fire, flooding, man overboard, and medical emergencies.",
    icon: "AlertTriangle"
  },
  {
    id: 3,
    title: "24/7 Knowledge Base",
    description: "Comprehensive maritime database covering navigation, engineering, safety, and operations—always available.",
    icon: "BookOpen"
  },
  {
    id: 4,
    title: "Voice & Chat Interface",
    description: "Hands-free voice commands or text chat—get answers your way, even in challenging maritime conditions.",
    icon: "MessageSquare"
  }
];

export const useCases = [
  {
    id: 1,
    title: "Crew Assistance",
    scenario: "A deck officer needs quick clarification on chart correction procedures during night watch.",
    solution: "Marlin provides instant, accurate guidance without leaving the bridge, ensuring safe navigation continues uninterrupted."
  },
  {
    id: 2,
    title: "Cadet Training",
    scenario: "Maritime cadets preparing for oral examinations need practice answering complex regulatory questions.",
    solution: "Marlin serves as a 24/7 study companion, explaining concepts, testing knowledge, and building confidence."
  },
  {
    id: 3,
    title: "Emergency Response",
    scenario: "During a medical emergency at sea, crew needs immediate first aid protocols for a specific condition.",
    solution: "Marlin delivers step-by-step medical guidance with priority given to time-critical procedures, supporting crew until professional help arrives."
  }
];

export const voiceStates = {
  idle: {
    label: 'Ready',
    description: 'Say "Hey Marlin" or tap the orb to start'
  },
  listening: {
    label: 'Listening...',
    description: 'Speak your question clearly'
  },
  processing: {
    label: 'Processing...',
    description: 'Analyzing your request'
  },
  responding: {
    label: 'Responding',
    description: 'Marlin is speaking'
  }
};
