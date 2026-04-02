from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime
import uuid

# User Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    hashed_password: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserResponse(BaseModel):
    id: str
    email: str
    name: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Chat Models
class MessageCreate(BaseModel):
    text: str
    session_id: str
    user_id: Optional[str] = None

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    user_id: Optional[str] = None
    role: str  # 'user' or 'assistant'
    text: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class ChatResponse(BaseModel):
    message: str
    session_id: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class SessionSummary(BaseModel):
    session_id: str
    mode: str
    title: str
    last_message: str
    updated_at: datetime
    message_count: int

class ConversationHistory(BaseModel):
    session_id: str
    messages: List[Message]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

# Voice Models
class VoiceTranscribeRequest(BaseModel):
    session_id: str

class VoiceTranscribeResponse(BaseModel):
    text: str
    session_id: str

class VoiceSynthesizeRequest(BaseModel):
    text: str
    voice: Optional[str] = "alloy"

class VoiceSynthesizeResponse(BaseModel):
    audio_url: str
    text: str

# Feedback Models
class FeedbackCreate(BaseModel):
    message_id: str  # ID of the assistant message being rated
    session_id: str
    rating: str  # 'up' or 'down'
    mode: str  # 'maritime' or 'friendly'

class FeedbackResponse(BaseModel):
    id: str
    message_id: str
    session_id: str
    user_id: Optional[str]
    rating: str
    mode: str
    timestamp: datetime
