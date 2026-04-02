# 🚢 Marlin Maritime AI Assistant - Complete Integration Guide

## 📋 Table of Contents
1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Backend Setup](#backend-setup)
5. [Frontend Setup](#frontend-setup)
6. [API Documentation](#api-documentation)
7. [Extracting & Using Code Elsewhere](#extracting--using-code-elsewhere)
8. [Environment Variables](#environment-variables)
9. [Deployment Guide](#deployment-guide)
10. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

Marlin is an immersive, AI-powered maritime assistant featuring:
- **Google Gemini 2.5 Pro** for intelligent maritime knowledge
- **OpenAI Whisper** for speech-to-text (voice assistant)
- **Real-time chat** with conversation history
- **Ocean-themed UI** with 3D Spline animations
- **Voice assistant interface** with animated states
- **MongoDB** for persistent data storage

---

## 🛠 Technology Stack

### Backend
- **FastAPI** (Python 3.11+)
- **MongoDB** with Motor (async driver)
- **Google Gemini API** (via emergentintegrations)
- **OpenAI Whisper API** (via emergentintegrations)
- **Python Libraries**: emergentintegrations, pydantic, python-dotenv

### Frontend
- **React 19**
- **Tailwind CSS** with custom ocean theme
- **Shadcn UI components**
- **Spline** for 3D animations
- **Axios** for API calls
- **Lucide React** for icons

---

## 📁 Project Structure

```
marlin/
├── backend/
│   ├── server.py          # Main FastAPI application
│   ├── models.py          # Pydantic models
│   ├── services.py        # Business logic (Chat, Voice)
│   ├── .env               # Environment variables
│   └── requirements.txt   # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── App.js         # Main application
│   │   ├── App.css        # Ocean theme styles
│   │   ├── index.css      # Global styles
│   │   ├── components/
│   │   │   ├── VoiceAssistant.jsx
│   │   │   ├── ChatPreview.jsx
│   │   │   └── ui/        # Shadcn components
│   │   └── data/
│   │       └── mock.js    # Quick questions & features
│   ├── .env               # Frontend env vars
│   └── package.json
│
└── memory/
    └── PRD.md             # Product requirements
```

---

## 🔧 Backend Setup

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements.txt

# Install emergentintegrations (for LLM & Voice)
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
```

### 2. Configure Environment Variables

Create `/app/backend/.env`:

```env
# MongoDB Configuration
MONGO_URL=mongodb://localhost:27017
DB_NAME=marlin_db

# CORS
CORS_ORIGINS=*

# Google Gemini API Key
GOOGLE_GEMINI_API_KEY=your_google_gemini_api_key_here

# OpenAI API Key (for Whisper STT)
EMERGENT_LLM_KEY=your_openai_api_key_here
```

### 3. Start Backend Server

```bash
# Development
uvicorn server:app --reload --host 0.0.0.0 --port 8001

# Production
uvicorn server:app --host 0.0.0.0 --port 8001 --workers 4
```

### 4. Verify Backend

```bash
curl http://localhost:8001/api/
# Should return: {"message": "Marlin Maritime AI Assistant API", "status": "operational"}
```

---

## 💻 Frontend Setup

### 1. Install Dependencies

```bash
cd frontend
yarn install
# or
npm install
```

### 2. Configure Environment Variables

Create `/app/frontend/.env`:

```env
# Backend API URL
REACT_APP_BACKEND_URL=http://localhost:8001
# For production: https://your-domain.com
```

### 3. Start Frontend

```bash
yarn start
# or
npm start
```

Frontend will run on `http://localhost:3000`

---

## 🔌 API Documentation

### Base URL
```
http://localhost:8001/api
```

### Endpoints

#### 1. Health Check
```http
GET /api/
```

**Response:**
```json
{
  "message": "Marlin Maritime AI Assistant API",
  "version": "1.0.0",
  "status": "operational"
}
```

---

#### 2. Send Chat Message
```http
POST /api/chat
Content-Type: application/json
```

**Request Body:**
```json
{
  "text": "What are SOLAS requirements for life jackets?",
  "session_id": "unique_session_id"
}
```

**Response:**
```json
{
  "message": "Under SOLAS Chapter III, Regulation 20, life jackets must be...",
  "session_id": "unique_session_id",
  "timestamp": "2024-12-26T10:30:00Z"
}
```

---

#### 3. Get Conversation History
```http
GET /api/chat/history/{session_id}?limit=50
```

**Response:**
```json
{
  "session_id": "unique_session_id",
  "messages": [
    {
      "_id": "...",
      "session_id": "unique_session_id",
      "role": "user",
      "text": "What is SOLAS?",
      "timestamp": "2024-12-26T10:29:00Z"
    },
    {
      "_id": "...",
      "session_id": "unique_session_id",
      "role": "assistant",
      "text": "SOLAS stands for Safety of Life at Sea...",
      "timestamp": "2024-12-26T10:29:05Z"
    }
  ]
}
```

---

#### 4. Voice Transcription (Speech-to-Text)
```http
POST /api/voice/transcribe
Content-Type: multipart/form-data
```

**Form Data:**
- `audio`: Audio file (wav, mp3, m4a, etc.)
- `session_id`: Session identifier

**Response:**
```json
{
  "text": "What are the fire safety procedures on deck?",
  "session_id": "voice_session_123"
}
```

---

#### 5. Voice Synthesis (Text-to-Speech)
```http
POST /api/voice/synthesize
Content-Type: application/json
```

**Request Body:**
```json
{
  "text": "Emergency procedures have been initiated.",
  "voice": "alloy"
}
```

**Response:**
```json
{
  "message": "TTS endpoint ready. Integrate OpenAI TTS for production.",
  "text": "Emergency procedures have been initiated.",
  "voice": "alloy"
}
```

---

## 📦 Extracting & Using Code Elsewhere

### Option 1: Download Complete Project

You can download the entire project from Emergent:

1. **Using Emergent CLI** (if available):
   ```bash
   emergent download <project-id>
   ```

2. **Manual Download via ZIP**:
   - Right-click on project in Emergent
   - Select "Download as ZIP"

### Option 2: Copy Files Manually

#### Backend Files to Copy:
```bash
backend/
├── server.py
├── models.py
├── services.py
├── requirements.txt
└── .env (template)
```

#### Frontend Files to Copy:
```bash
frontend/
├── src/
│   ├── App.js
│   ├── App.css
│   ├── index.css
│   ├── components/
│   │   ├── VoiceAssistant.jsx
│   │   ├── ChatPreview.jsx
│   │   └── ui/ (entire folder)
│   └── data/
│       └── mock.js
├── package.json
├── tailwind.config.js
└── .env (template)
```

### Option 3: Git Repository Setup

1. **Initialize Git** (if not already):
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Marlin Maritime AI"
   ```

2. **Push to Your Repository**:
   ```bash
   git remote add origin https://github.com/yourusername/marlin.git
   git push -u origin main
   ```

3. **Clone Anywhere**:
   ```bash
   git clone https://github.com/yourusername/marlin.git
   cd marlin
   ```

---

## 🔐 Environment Variables

### Backend `.env`
```env
# Required
MONGO_URL=mongodb://localhost:27017
DB_NAME=marlin_db
GOOGLE_GEMINI_API_KEY=your_gemini_key
EMERGENT_LLM_KEY=your_openai_key

# Optional
CORS_ORIGINS=*
```

### Frontend `.env`
```env
# Required
REACT_APP_BACKEND_URL=http://localhost:8001

# Production Example
# REACT_APP_BACKEND_URL=https://api.marlin-ai.com
```

---

## 🚀 Deployment Guide

### Backend Deployment (Docker)

**Dockerfile:**
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

COPY . .

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
```

**Build & Run:**
```bash
docker build -t marlin-backend .
docker run -p 8001:8001 --env-file .env marlin-backend
```

### Frontend Deployment (Vercel/Netlify)

1. **Build for Production**:
   ```bash
   yarn build
   ```

2. **Deploy to Vercel**:
   ```bash
   vercel --prod
   ```

3. **Set Environment Variable** on Vercel:
   - `REACT_APP_BACKEND_URL` = your backend URL

### Full Stack Deployment (Docker Compose)

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db

  backend:
    build: ./backend
    ports:
      - "8001:8001"
    environment:
      - MONGO_URL=mongodb://mongodb:27017
      - GOOGLE_GEMINI_API_KEY=${GOOGLE_GEMINI_API_KEY}
      - EMERGENT_LLM_KEY=${EMERGENT_LLM_KEY}
    depends_on:
      - mongodb

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_BACKEND_URL=http://localhost:8001

volumes:
  mongo-data:
```

**Run:**
```bash
docker-compose up -d
```

---

## 🔧 Integrating with Existing Projects

### Scenario 1: Add to Existing React App

1. **Copy Components**:
   ```bash
   cp -r frontend/src/components/VoiceAssistant.jsx your-app/src/components/
   cp -r frontend/src/components/ChatPreview.jsx your-app/src/components/
   ```

2. **Copy Styles**:
   ```bash
   cat frontend/src/App.css >> your-app/src/YourStyles.css
   ```

3. **Install Dependencies**:
   ```bash
   cd your-app
   yarn add @splinetool/react-spline axios lucide-react
   ```

4. **Import & Use**:
   ```jsx
   import ChatPreview from './components/ChatPreview';
   import VoiceAssistant from './components/VoiceAssistant';

   function YourPage() {
     return (
       <div>
         <ChatPreview />
         <VoiceAssistant />
       </div>
     );
   }
   ```

### Scenario 2: Add Backend to Existing FastAPI App

1. **Copy Files**:
   ```bash
   cp backend/models.py your-backend/app/
   cp backend/services.py your-backend/app/
   ```

2. **Add Routes to Your Router**:
   ```python
   from services import MarlinChatService, MarlinVoiceService
   from models import MessageCreate, ChatResponse

   # In your main app
   chat_service = MarlinChatService(db=db, api_key=gemini_key)

   @app.post("/chat")
   async def chat(message: MessageCreate):
       response = await chat_service.send_message(
           message.session_id, message.text
       )
       return {"message": response}
   ```

### Scenario 3: Standalone Microservice

Deploy Marlin backend as a separate microservice:

1. **Backend runs on**: `https://marlin-api.yourdomain.com`
2. **Any frontend can connect** by setting:
   ```
   BACKEND_URL=https://marlin-api.yourdomain.com
   ```

---

## 🐛 Troubleshooting

### Backend Issues

**Error: "Connection to MongoDB failed"**
```bash
# Check MongoDB is running
sudo systemctl status mongodb
# or
docker ps | grep mongo

# Test connection
mongosh mongodb://localhost:27017
```

**Error: "Google Gemini API key invalid"**
- Verify your API key at: https://aistudio.google.com/apikey
- Ensure `.env` has correct key: `GOOGLE_GEMINI_API_KEY=...`

**Error: "emergentintegrations not found"**
```bash
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
```

### Frontend Issues

**Error: "Network Error" or "Failed to fetch"**
- Check `REACT_APP_BACKEND_URL` in `.env`
- Verify backend is running: `curl http://localhost:8001/api/`
- Check CORS settings in backend

**Spline not loading**
- Check internet connection (Spline loads from CDN)
- Verify `@splinetool/react-spline` is installed

### Voice Issues

**Audio transcription fails**
- Supported formats: mp3, wav, m4a, webm
- Max file size: 25 MB
- Check EMERGENT_LLM_KEY is set correctly

---

## 📞 API Key Setup

### Get Google Gemini API Key
1. Visit: https://aistudio.google.com/apikey
2. Click "Create API Key"
3. Copy key and add to `.env`

### Get OpenAI API Key (for Whisper)
1. Visit: https://platform.openai.com/api-keys
2. Click "Create new secret key"
3. Copy key and add to `.env`

**OR use Emergent Universal Key:**
```env
EMERGENT_LLM_KEY=sk-emergent-fE507785043AfC5A57
```

---

## 🎨 Customization

### Change Color Theme

Edit `frontend/src/index.css`:
```css
:root {
  --brand-cyan: #00FFD1;  /* Change to your color */
  --bg-primary: #000000;   /* Background color */
}
```

### Change AI Model

Edit `backend/services.py`:
```python
# Switch to different Gemini model
chat.with_model("gemini", "gemini-3-flash-preview")

# Or use OpenAI
chat.with_model("openai", "gpt-5.2")

# Or use Claude
chat.with_model("anthropic", "claude-sonnet-4-6")
```

### Change Maritime Domain

Edit `backend/services.py` - modify `system_message`:
```python
self.system_message = """You are an AI assistant for [YOUR DOMAIN]..."""
```

---

## 📚 Additional Resources

- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **React Docs**: https://react.dev/
- **Google Gemini**: https://ai.google.dev/docs
- **Emergent Integrations**: Pre-installed in your environment
- **MongoDB Motor**: https://motor.readthedocs.io/

---

## 🎯 Quick Start Commands

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn server:app --reload --port 8001

# Frontend  
cd frontend
yarn install
yarn start

# Full Stack (Docker)
docker-compose up -d
```

---

## ✅ Checklist for New Project

- [ ] Copy all files to your project
- [ ] Install backend dependencies (`pip install -r requirements.txt`)
- [ ] Install frontend dependencies (`yarn install`)
- [ ] Set up MongoDB (local or cloud)
- [ ] Configure `.env` files (backend & frontend)
- [ ] Add Google Gemini API key
- [ ] Add OpenAI API key (for voice)
- [ ] Test backend: `curl http://localhost:8001/api/`
- [ ] Test frontend: Open browser to `http://localhost:3000`
- [ ] Test chat functionality
- [ ] Test voice transcription
- [ ] Deploy to production

---

## 🆘 Support

For issues or questions:
1. Check logs: `tail -f /var/log/supervisor/backend.err.log`
2. Test API manually with curl/Postman
3. Verify all environment variables are set
4. Check MongoDB connection

---

**Built with ❤️ using Emergent AI Platform**
