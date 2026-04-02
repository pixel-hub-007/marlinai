#!/bin/bash

# Marlin Maritime AI - Code Extraction Script
# This script helps you extract and package the Marlin codebase for use elsewhere

echo "🚢 Marlin Maritime AI - Code Extraction Tool"
echo "============================================="
echo ""

# Set destination directory
DEST_DIR="${1:-./marlin-export}"

echo "📦 Extracting Marlin to: $DEST_DIR"
echo ""

# Create destination directory
mkdir -p "$DEST_DIR"

# Backend files
echo "📂 Copying Backend files..."
mkdir -p "$DEST_DIR/backend"
cp /app/backend/server.py "$DEST_DIR/backend/"
cp /app/backend/models.py "$DEST_DIR/backend/"
cp /app/backend/services.py "$DEST_DIR/backend/"
cp /app/backend/requirements.txt "$DEST_DIR/backend/"

# Create .env template for backend
cat > "$DEST_DIR/backend/.env.template" << 'EOF'
# MongoDB Configuration
MONGO_URL=mongodb://localhost:27017
DB_NAME=marlin_db

# CORS
CORS_ORIGINS=*

# Google Gemini API Key (get from https://aistudio.google.com/apikey)
GOOGLE_GEMINI_API_KEY=your_google_gemini_api_key_here

# OpenAI API Key for Whisper STT (get from https://platform.openai.com/api-keys)
EMERGENT_LLM_KEY=your_openai_api_key_here
EOF

echo "✅ Backend files copied"

# Frontend files
echo "📂 Copying Frontend files..."
mkdir -p "$DEST_DIR/frontend/src/components"
mkdir -p "$DEST_DIR/frontend/src/components/ui"
mkdir -p "$DEST_DIR/frontend/src/data"

cp /app/frontend/src/App.js "$DEST_DIR/frontend/src/"
cp /app/frontend/src/App.css "$DEST_DIR/frontend/src/"
cp /app/frontend/src/index.css "$DEST_DIR/frontend/src/"
cp /app/frontend/src/components/VoiceAssistant.jsx "$DEST_DIR/frontend/src/components/"
cp /app/frontend/src/components/ChatPreview.jsx "$DEST_DIR/frontend/src/components/"
cp /app/frontend/src/data/mock.js "$DEST_DIR/frontend/src/data/"
cp /app/frontend/package.json "$DEST_DIR/frontend/"
cp /app/frontend/tailwind.config.js "$DEST_DIR/frontend/" 2>/dev/null || echo "Note: tailwind.config.js not found"

# Copy shadcn UI components
echo "📂 Copying Shadcn UI components..."
cp -r /app/frontend/src/components/ui/* "$DEST_DIR/frontend/src/components/ui/" 2>/dev/null || echo "Note: Some UI components may be missing"

# Create .env template for frontend
cat > "$DEST_DIR/frontend/.env.template" << 'EOF'
# Backend API URL
# For development: http://localhost:8001
# For production: https://your-backend-domain.com
REACT_APP_BACKEND_URL=http://localhost:8001
EOF

echo "✅ Frontend files copied"

# Documentation
echo "📂 Copying Documentation..."
cp /app/INTEGRATION_GUIDE.md "$DEST_DIR/" 2>/dev/null || echo "Note: INTEGRATION_GUIDE.md not found"
cp /app/DATABASE_ACCESS_GUIDE.md "$DEST_DIR/" 2>/dev/null || echo "Note: DATABASE_ACCESS_GUIDE.md not found"
cp /app/SECURITY_ANALYSIS.md "$DEST_DIR/" 2>/dev/null || echo "Note: SECURITY_ANALYSIS.md not found"
cp /app/DOCKER_GUIDE.md "$DEST_DIR/" 2>/dev/null || echo "Note: DOCKER_GUIDE.md not found"
cp /app/DOCKER_QUICKSTART.md "$DEST_DIR/" 2>/dev/null || echo "Note: DOCKER_QUICKSTART.md not found"
cp /app/NEW_FEATURES.md "$DEST_DIR/" 2>/dev/null || echo "Note: NEW_FEATURES.md not found"
cp /app/SETUP_GUIDE.md "$DEST_DIR/" 2>/dev/null || echo "Note: SETUP_GUIDE.md not found"
cp /app/memory/PRD.md "$DEST_DIR/" 2>/dev/null || true

# Docker files
echo "📂 Copying Docker configuration..."
cp /app/docker-compose.yml "$DEST_DIR/"
cp /app/docker-compose.prod.yml "$DEST_DIR/"
cp /app/.dockerignore "$DEST_DIR/"
cp /app/.env.example "$DEST_DIR/"
cp /app/docker-dev.sh "$DEST_DIR/"
cp /app/docker-prod.sh "$DEST_DIR/"
cp /app/Makefile "$DEST_DIR/"
chmod +x "$DEST_DIR/docker-dev.sh"
chmod +x "$DEST_DIR/docker-prod.sh"

# Backend Docker files
cp /app/backend/Dockerfile "$DEST_DIR/backend/"
cp /app/backend/.dockerignore "$DEST_DIR/backend/"

# Frontend Docker files
cp /app/frontend/Dockerfile "$DEST_DIR/frontend/"
cp /app/frontend/.dockerignore "$DEST_DIR/frontend/"
cp /app/frontend/nginx.conf "$DEST_DIR/frontend/"

echo "✅ Documentation and Docker files copied"

# Create README
cat > "$DEST_DIR/README.md" << 'EOF'
# 🚢 Marlin Maritime AI Assistant

An immersive, AI-powered maritime assistant with ocean-themed UI and intelligent responses.

## 🚀 Quick Start

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

# Copy and configure .env
cp .env.template .env
# Edit .env and add your API keys

# Start server
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

### Frontend Setup
```bash
cd frontend
yarn install  # or npm install

# Copy and configure .env
cp .env.template .env

# Start dev server
yarn start  # or npm start
```

## 📚 Full Documentation

See `INTEGRATION_GUIDE.md` for complete setup, API documentation, and deployment instructions.

## 🔑 Required API Keys

1. **Google Gemini API**: https://aistudio.google.com/apikey
2. **OpenAI API** (for voice): https://platform.openai.com/api-keys

## 🛠 Tech Stack

- **Frontend**: React 19, Tailwind CSS, Spline
- **Backend**: FastAPI, Python 3.11
- **Database**: MongoDB
- **AI**: Google Gemini 2.5 Pro, OpenAI Whisper

## 📦 What's Included

- ✅ Full backend with Google Gemini integration
- ✅ Ocean-themed frontend with 3D animations
- ✅ Voice transcription (OpenAI Whisper)
- ✅ Real-time chat with conversation history
- ✅ MongoDB integration
- ✅ Complete API documentation

Built with ❤️ using Emergent AI Platform
EOF

# Create docker-compose
cat > "$DEST_DIR/docker-compose.yml" << 'EOF'
version: '3.8'

services:
  mongodb:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    environment:
      - MONGO_INITDB_DATABASE=marlin_db

  backend:
    build: ./backend
    ports:
      - "8001:8001"
    environment:
      - MONGO_URL=mongodb://mongodb:27017
      - DB_NAME=marlin_db
      - GOOGLE_GEMINI_API_KEY=${GOOGLE_GEMINI_API_KEY}
      - EMERGENT_LLM_KEY=${EMERGENT_LLM_KEY}
    depends_on:
      - mongodb
    volumes:
      - ./backend:/app

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_BACKEND_URL=http://localhost:8001
    volumes:
      - ./frontend:/app
      - /app/node_modules

volumes:
  mongo-data:
EOF

# Create backend Dockerfile
cat > "$DEST_DIR/backend/Dockerfile" << 'EOF'
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

COPY . .

EXPOSE 8001

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
EOF

# Create frontend Dockerfile
cat > "$DEST_DIR/frontend/Dockerfile" << 'EOF'
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN yarn install

COPY . .

EXPOSE 3000

CMD ["yarn", "start"]
EOF

echo ""
echo "✅ Export complete!"
echo ""
echo "📦 Extracted to: $DEST_DIR"
echo ""
echo "📝 Next steps:"
echo "   1. cd $DEST_DIR"
echo "   2. Configure backend/.env and frontend/.env files"
echo "   3. Follow instructions in INTEGRATION_GUIDE.md"
echo ""
echo "🚀 Quick start with Docker:"
echo "   docker-compose up -d"
echo ""
echo "📚 Read INTEGRATION_GUIDE.md for detailed setup instructions"
echo ""
