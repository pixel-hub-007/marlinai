from fastapi import FastAPI, APIRouter, File, UploadFile, HTTPException, Depends, Header
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from contextlib import asynccontextmanager
import os
import logging
from pathlib import Path
from typing import List, Optional
import io
from datetime import datetime, timedelta

# Import models and services
from models import (
    MessageCreate, ChatResponse, VoiceTranscribeRequest, VoiceTranscribeResponse, 
    VoiceSynthesizeRequest, UserCreate, UserLogin, Token, UserResponse, SessionSummary,
    FeedbackCreate, FeedbackResponse
)
from services import MarlinChatService, MarlinFriendlyService, MarlinVoiceService
from auth import create_access_token, verify_password, get_password_hash, verify_token

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import certifi

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize services
gemini_api_key = os.environ.get('GOOGLE_GEMINI_API_KEY')
openai_api_key = os.environ.get('OPENAI_API_KEY') or os.environ.get('EMERGENT_LLM_KEY')
voice_service = MarlinVoiceService(api_key=openai_api_key)

# These are set inside lifespan once the event loop is running
client = None
db = None
chat_service = None
friendly_service = None

# Lifespan handler (replaces deprecated on_event)
@asynccontextmanager
async def lifespan(app):
    global client, db, chat_service, friendly_service

    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(
        mongo_url,
        tls=True,
        tlsCAFile=certifi.where(),
        serverSelectionTimeoutMS=30000,
        connectTimeoutMS=30000,
        socketTimeoutMS=30000,
    )
    db = client[os.environ['DB_NAME']]

    chat_service = MarlinChatService(db=db, api_key=gemini_api_key)
    friendly_service = MarlinFriendlyService(db=db, api_key=gemini_api_key)

    # Verify connection
    try:
        await db.command("ping")
        logger.info("MongoDB connected successfully")
    except Exception as e:
        logger.error(f"MongoDB connection failed: {e}")

    # Create indexes for performance
    logger.info("Creating MongoDB indexes...")
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("id", unique=True)
        await db.messages.create_index([("session_id", 1), ("mode", 1), ("timestamp", 1)])
        await db.messages.create_index([("session_id", 1), ("role", 1)])
        await db.sessions.create_index("session_id", unique=True)
        await db.sessions.create_index([("user_id", 1), ("mode", 1), ("updated_at", -1)])
        await db.feedback.create_index([("session_id", 1), ("message_id", 1)])
        logger.info("MongoDB indexes created successfully")
    except Exception as e:
        logger.warning(f"Index creation warning (non-fatal): {e}")

    yield
    client.close()

# Create the main app
app = FastAPI(title="Marlin Maritime AI Assistant API", lifespan=lifespan)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Dependency to get current user
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current user from JWT token"""
    token = credentials.credentials
    payload = verify_token(token)
    user_id = payload.get("sub")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(id=user["id"], email=user["email"], name=user["name"])

# Optional auth - returns None if not authenticated
async def get_current_user_optional(authorization: Optional[str] = Header(None)):
    """Get current user if token is provided, else None"""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = verify_token(token)
        user_id = payload.get("sub")
        
        user = await db.users.find_one({"id": user_id})
        if user:
            return UserResponse(id=user["id"], email=user["email"], name=user["name"])
    except Exception:
        pass
    
    return None

# Health check
@api_router.get("/")
async def root():
    return {
        "message": "Marlin Maritime AI Assistant API",
        "version": "1.0.0",
        "status": "operational"
    }

# Authentication endpoints
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    """Register a new user"""
    try:
        # Check if user already exists
        existing_user = await db.users.find_one({"email": user_data.email})
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Hash password
        hashed_password = get_password_hash(user_data.password)
        
        # Create user
        import uuid
        user = {
            "id": str(uuid.uuid4()),
            "email": user_data.email,
            "name": user_data.name,
            "hashed_password": hashed_password,
            "created_at": datetime.utcnow()
        }
        
        await db.users.insert_one(user)
        
        # Create access token
        access_token = create_access_token(data={"sub": user["id"]})
        
        return Token(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(id=user["id"], email=user["email"], name=user["name"])
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Registration error: {str(e)}")
        raise HTTPException(status_code=500, detail="Registration failed")

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    """Login user"""
    try:
        # Find user
        user = await db.users.find_one({"email": credentials.email})
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Verify password
        if not verify_password(credentials.password, user["hashed_password"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Create access token
        access_token = create_access_token(data={"sub": user["id"]})
        
        return Token(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(id=user["id"], email=user["email"], name=user["name"])
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Login error: {str(e)}")
        raise HTTPException(status_code=500, detail="Login failed")

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: UserResponse = Depends(get_current_user)):
    """Get current user info"""
    return current_user

# Chat endpoints
@api_router.post("/chat", response_model=ChatResponse)
async def send_chat_message(
    message: MessageCreate,
    current_user: Optional[UserResponse] = Depends(get_current_user_optional)
):
    """Send a message to Marlin and get AI response"""
    try:
        # Create or update session with user_id
        now = datetime.utcnow()
        await db.sessions.update_one(
            {"session_id": message.session_id},
            {
                "$set": {
                    "user_id": current_user.id if current_user else None,
                    "mode": "maritime",
                    "updated_at": now
                },
                "$setOnInsert": {
                    "session_id": message.session_id,
                    "created_at": now
                }
            },
            upsert=True
        )
        
        response_text = await chat_service.send_message(
            session_id=message.session_id,
            user_text=message.text
        )
        
        return ChatResponse(
            message=response_text,
            session_id=message.session_id
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Chat error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Chat processing failed: {str(e)}")

@api_router.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str, limit: int = 50):
    """Get conversation history for a session"""
    try:
        messages = await chat_service.get_conversation_history(session_id, limit)
        return {"session_id": session_id, "messages": messages}
    except Exception as e:
        logger.error(f"History retrieval error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get history: {str(e)}")

# Friendly Mode (Mental Wellbeing) endpoints
@api_router.post("/friendly-chat", response_model=ChatResponse)
async def send_friendly_message(
    message: MessageCreate,
    current_user: Optional[UserResponse] = Depends(get_current_user_optional)
):
    """Send a message to Marlin's Friendly Companion for mental wellbeing support"""
    try:
        # Create or update session with user_id
        now = datetime.utcnow()
        await db.sessions.update_one(
            {"session_id": message.session_id},
            {
                "$set": {
                    "user_id": current_user.id if current_user else None,
                    "mode": "friendly",
                    "updated_at": now
                },
                "$setOnInsert": {
                    "session_id": message.session_id,
                    "created_at": now
                }
            },
            upsert=True
        )
        
        response_text = await friendly_service.send_message(
            session_id=message.session_id,
            user_text=message.text
        )
        
        return ChatResponse(
            message=response_text,
            session_id=message.session_id
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Friendly chat error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Chat processing failed: {str(e)}")

@api_router.get("/friendly-chat/history/{session_id}")
async def get_friendly_chat_history(session_id: str, limit: int = 50):
    """Get friendly conversation history for a session"""
    try:
        messages = await friendly_service.get_conversation_history(session_id, limit)
        return {"session_id": session_id, "messages": messages, "mode": "friendly"}
    except Exception as e:
        logger.error(f"Friendly history retrieval error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get history: {str(e)}")

# User's chat history endpoints
@api_router.get("/history/sessions", response_model=List[SessionSummary])
async def get_user_sessions(
    mode: Optional[str] = None,
    current_user: UserResponse = Depends(get_current_user)
):
    """Get all chat sessions for the current user"""
    try:
        query = {"user_id": current_user.id}
        if mode:
            query["mode"] = mode
        
        # Optimized: Fetch only required session fields
        sessions = await db.sessions.find(
            query,
            {"session_id": 1, "mode": 1, "updated_at": 1, "created_at": 1, "_id": 0}
        ).sort("updated_at", -1).to_list(100)
        
        # Optimized: Use aggregation pipeline to avoid N+1 queries
        # Get all session_ids
        session_ids = [s["session_id"] for s in sessions]
        
        # Single aggregation query to get message counts, first user message, and last message
        pipeline = [
            {"$match": {"session_id": {"$in": session_ids}}},
            {"$sort": {"timestamp": 1}},
            {"$group": {
                "_id": "$session_id",
                "message_count": {"$sum": 1},
                "all_user_texts": {
                    "$push": {
                        "$cond": [
                            {"$eq": ["$role", "user"]},
                            "$text",
                            "$$REMOVE"
                        ]
                    }
                },
                "last_message": {"$last": "$text"}
            }},
            {"$addFields": {
                "first_user_text": {"$arrayElemAt": ["$all_user_texts", 0]}
            }}
        ]
        
        message_stats = {doc["_id"]: doc for doc in await db.messages.aggregate(pipeline).to_list(None)}
        
        session_summaries = []
        for session in sessions:
            sid = session["session_id"]
            stats = message_stats.get(sid, {})
            
            # Get first user message for title
            first_user_text = stats.get("first_user_text")
            if first_user_text:
                title = first_user_text[:50] + "..." if len(first_user_text) > 50 else first_user_text
            else:
                title = "New Chat"
            
            last_msg = stats.get("last_message", "")
            last_message = last_msg[:100] if last_msg else ""
            
            session_summaries.append(SessionSummary(
                session_id=sid,
                mode=session.get("mode", "maritime"),
                title=title,
                last_message=last_message,
                updated_at=session.get("updated_at", session.get("created_at", datetime.utcnow())),
                message_count=stats.get("message_count", 0)
            ))
        
        return session_summaries
        
    except Exception as e:
        logger.error(f"Session retrieval error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get sessions: {str(e)}")

@api_router.delete("/history/sessions/{session_id}")
async def delete_session(
    session_id: str,
    current_user: UserResponse = Depends(get_current_user)
):
    """Delete a chat session"""
    try:
        # Verify session belongs to user
        session = await db.sessions.find_one({
            "session_id": session_id,
            "user_id": current_user.id
        })
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Delete messages and session
        await db.messages.delete_many({"session_id": session_id})
        await db.sessions.delete_one({"session_id": session_id})
        
        return {"status": "deleted", "session_id": session_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Session deletion error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete session: {str(e)}")

# Feedback endpoints
@api_router.post("/feedback", response_model=FeedbackResponse)
async def submit_feedback(
    feedback: FeedbackCreate,
    current_user: Optional[UserResponse] = Depends(get_current_user_optional)
):
    """Submit feedback (thumbs up/down) for an AI response"""
    try:
        import uuid
        from datetime import datetime
        
        # Validate rating
        if feedback.rating not in ['up', 'down']:
            raise HTTPException(status_code=400, detail="Rating must be 'up' or 'down'")
        
        # Create feedback document
        feedback_doc = {
            "id": str(uuid.uuid4()),
            "message_id": feedback.message_id,
            "session_id": feedback.session_id,
            "user_id": current_user.id if current_user else None,
            "rating": feedback.rating,
            "mode": feedback.mode,
            "timestamp": datetime.utcnow()
        }
        
        await db.feedback.insert_one(feedback_doc)
        
        return FeedbackResponse(
            id=feedback_doc["id"],
            message_id=feedback_doc["message_id"],
            session_id=feedback_doc["session_id"],
            user_id=feedback_doc["user_id"],
            rating=feedback_doc["rating"],
            mode=feedback_doc["mode"],
            timestamp=feedback_doc["timestamp"]
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Feedback submission error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to submit feedback: {str(e)}")

# Voice endpoints
@api_router.post("/voice/transcribe", response_model=VoiceTranscribeResponse)
async def transcribe_voice(
    audio: UploadFile = File(...),
    session_id: str = "default"
):
    """Transcribe audio to text using OpenAI Whisper"""
    try:
        # Validate audio file
        if not audio.content_type or not audio.content_type.startswith('audio/'):
            raise HTTPException(status_code=400, detail="File must be audio format")
        
        # Read audio file
        audio_content = await audio.read()
        audio_file = io.BytesIO(audio_content)
        audio_file.name = audio.filename or "audio.wav"
        
        # Transcribe
        transcribed_text = await voice_service.transcribe_audio(audio_file)
        
        return VoiceTranscribeResponse(
            text=transcribed_text,
            session_id=session_id
        )
        
    except Exception as e:
        logger.error(f"Transcription error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

@api_router.post("/voice/synthesize")
async def synthesize_voice(request: VoiceSynthesizeRequest):
    """Convert text to speech — returns audio/mpeg stream"""
    try:
        audio_bytes = await voice_service.synthesize_speech(
            text=request.text,
            voice=request.voice or "alloy"
        )
        return StreamingResponse(
            io.BytesIO(audio_bytes),
            media_type="audio/mpeg",
            headers={"Content-Disposition": "inline; filename=speech.mp3"}
        )
    except Exception as e:
        logger.error(f"TTS error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"TTS failed: {str(e)}")


@api_router.post("/voice/chat")
async def voice_chat(
    audio: UploadFile = File(...),
    session_id: str = "default",
    mode: str = "maritime"
):
    """Full voice pipeline: audio in → transcribe → AI chat → TTS audio out"""
    try:
        # 1. Validate
        if audio.content_type and not audio.content_type.startswith('audio/'):
            raise HTTPException(status_code=400, detail="File must be audio format")

        # 2. Transcribe
        audio_content = await audio.read()
        audio_file = io.BytesIO(audio_content)
        audio_file.name = audio.filename or "audio.wav"
        transcribed_text = await voice_service.transcribe_audio(audio_file)

        # 3. Get AI response
        service = friendly_service if mode == "friendly" else chat_service
        now = datetime.utcnow()
        await db.sessions.update_one(
            {"session_id": session_id},
            {
                "$set": {"mode": mode, "updated_at": now},
                "$setOnInsert": {"session_id": session_id, "created_at": now}
            },
            upsert=True
        )
        ai_response = await service.send_message(session_id=session_id, user_text=transcribed_text, voice_mode=True)

        # 4. Synthesize response to audio
        audio_bytes = await voice_service.synthesize_speech(text=ai_response, voice="alloy")

        from urllib.parse import quote
        return StreamingResponse(
            io.BytesIO(audio_bytes),
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": "inline; filename=response.mp3",
                "X-Transcription": quote(transcribed_text[:200]),
                "X-AI-Response": quote(ai_response[:200]),
                "X-Session-Id": session_id
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Voice chat error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Voice chat failed: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Transcription", "X-AI-Response", "X-Session-Id"],
)
