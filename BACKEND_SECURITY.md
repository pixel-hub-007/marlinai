# 🔒 Marlin Backend & Security Documentation

## 📋 Table of Contents
1. [Backend Architecture](#backend-architecture)
2. [Security Implementation](#security-implementation)
3. [Data Flow](#data-flow)
4. [API Security](#api-security)
5. [Database Security](#database-security)
6. [Session Management](#session-management)
7. [Rate Limiting](#rate-limiting)
8. [Production Security](#production-security)
9. [Compliance](#compliance)
10. [Best Practices](#best-practices)

---

## 🏗 Backend Architecture

### Technology Stack
```
FastAPI (Python 3.11)
├── Services Layer
│   ├── MarlinChatService (Maritime Mode)
│   ├── MarlinFriendlyService (Mental Wellbeing Mode)
│   └── MarlinVoiceService (Voice Transcription)
├── Database Layer
│   └── MongoDB (Motor - Async Driver)
├── AI Integration
│   ├── Google Gemini 2.5 Flash
│   └── OpenAI Whisper
└── API Layer
    └── REST API with /api prefix
```

### Service Architecture

#### 1. **MarlinChatService** (Maritime Mode)
**Purpose:** Handle maritime-specific queries (SOLAS, MARPOL, navigation, safety)

**Flow:**
```
User Request → FastAPI Endpoint → MarlinChatService
    ↓
Google Gemini API (gemini-2.5-flash)
    ↓
Response + Store in MongoDB → Return to User
```

**Key Features:**
- Strict maritime domain restriction
- Regulatory reference integration
- Emergency procedure guidance
- Session-based conversation history

#### 2. **MarlinFriendlyService** (Mental Wellbeing Mode)
**Purpose:** Provide emotional support and mental health assistance for isolated seafarers

**Flow:**
```
User Request → FastAPI Endpoint → MarlinFriendlyService
    ↓
Google Gemini API (with empathy-focused prompt)
    ↓
Crisis Detection + Support Response → Store → Return
```

**Critical Features:**
- **Crisis Intervention:** Suicide prevention protocols
- **Empathetic AI:** Active listening and validation
- **Resource Provision:** Mental health helpline numbers
- **No Judgment:** Safe space for emotional expression
- **Professional Referral:** Encourages medical officer contact

**Crisis Response Protocol:**
```python
IF user_message contains suicide_indicators:
    1. Express immediate care and concern
    2. Validate their feelings
    3. Emphasize life's value and hope
    4. Provide emergency contacts:
       - Ship's medical officer
       - International Maritime Health Helpline
       - Crisis Text Line
    5. Keep them engaged in conversation
    6. NEVER minimize their pain
```

#### 3. **MarlinVoiceService** (Voice Transcription)
**Purpose:** Convert audio to text for hands-free interaction

**Flow:**
```
Audio File → FastAPI Upload → MarlinVoiceService
    ↓
OpenAI Whisper API (whisper-1)
    ↓
Transcribed Text → Return to Frontend
```

---

## 🔐 Security Implementation

### 1. **API Authentication** (Current: Open / Production: JWT Required)

#### Current Setup (Development)
```python
# No authentication required
# All endpoints are open for development
```

#### Production Setup (Recommended)
```python
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt

security = HTTPBearer()

async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Protected endpoint
@api_router.post("/chat", dependencies=[Depends(verify_token)])
async def send_chat_message(message: MessageCreate):
    # ... endpoint logic
```

**JWT Token Structure:**
```json
{
  "user_id": "seafarer_12345",
  "vessel_id": "IMO_9876543",
  "role": "crew",
  "exp": 1735689600
}
```

---

### 2. **CORS (Cross-Origin Resource Sharing)**

#### Current Implementation
```python
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],  # ⚠️ DEVELOPMENT ONLY
    allow_methods=["*"],
    allow_headers=["*"],
)
```

#### Production Configuration
```python
# Restrict to specific domains
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[
        "https://marlin-ai.com",
        "https://app.marlin-ai.com",
        "https://mobile.marlin-ai.com"
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
    max_age=3600  # Cache preflight requests for 1 hour
)
```

---

### 3. **Environment Variables Protection**

#### Secure Storage
```bash
# .env file (NEVER commit to git)
MONGO_URL=mongodb://username:password@host:port/database
GOOGLE_GEMINI_API_KEY=AIzaSy...
EMERGENT_LLM_KEY=sk-emergent-...
JWT_SECRET_KEY=randomly_generated_256_bit_key
```

#### Loading & Validation
```python
from dotenv import load_dotenv
import os

load_dotenv()

# Validate required variables
required_vars = ['MONGO_URL', 'GOOGLE_GEMINI_API_KEY', 'JWT_SECRET_KEY']
for var in required_vars:
    if not os.getenv(var):
        raise ValueError(f"Missing required environment variable: {var}")
```

---

### 4. **Input Validation & Sanitization**

#### Pydantic Models (Built-in Validation)
```python
from pydantic import BaseModel, Field, validator
import re

class MessageCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    session_id: str = Field(..., min_length=1, max_length=100)
    
    @validator('text')
    def validate_text(cls, v):
        # Remove potential injection attempts
        if any(char in v for char in ['<script>', 'javascript:', 'onerror=']):
            raise ValueError("Invalid characters detected")
        return v.strip()
    
    @validator('session_id')
    def validate_session(cls, v):
        # Ensure alphanumeric + underscore only
        if not re.match(r'^[a-zA-Z0-9_-]+$', v):
            raise ValueError("Invalid session ID format")
        return v
```

#### SQL Injection Prevention
```python
# ✅ SAFE: Using MongoDB with Motor (no SQL)
# MongoDB uses BSON, not SQL queries
# Parameterized queries prevent injection

# Example of safe MongoDB query
await db.messages.find({"session_id": session_id})  # Safe
```

#### XSS (Cross-Site Scripting) Prevention
```python
# Frontend: React escapes by default
# Backend: Return plain text, not HTML
return {"message": response_text}  # Plain text, safe
```

---

### 5. **Rate Limiting**

#### Implementation (Production)
```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Apply rate limits
@api_router.post("/chat")
@limiter.limit("30/minute")  # 30 requests per minute
async def send_chat_message(request: Request, message: MessageCreate):
    # ... endpoint logic

@api_router.post("/friendly-chat")
@limiter.limit("20/minute")  # More restrictive for mental health
async def send_friendly_message(request: Request, message: MessageCreate):
    # ... endpoint logic
```

#### Rate Limit Tiers
| Endpoint | Free Tier | Premium Tier |
|----------|-----------|--------------|
| /api/chat | 30/min, 500/day | 100/min, Unlimited |
| /api/friendly-chat | 20/min, 300/day | 60/min, Unlimited |
| /api/voice/transcribe | 10/min, 50/day | 30/min, 500/day |

---

## 💾 Database Security

### MongoDB Security

#### 1. **Connection Security**
```python
# Production MongoDB URL with authentication
MONGO_URL=mongodb://marlin_user:strong_password@mongo:27017/marlin_db?authSource=admin&tls=true
```

#### 2. **Access Control**
```javascript
// MongoDB User Creation
use marlin_db
db.createUser({
  user: "marlin_app",
  pwd: "complex_password_here",
  roles: [
    { role: "readWrite", db: "marlin_db" }
  ]
})
```

#### 3. **Data Encryption**

**At Rest:**
```yaml
# MongoDB config (mongod.conf)
security:
  enableEncryption: true
  encryptionKeyFile: /path/to/keyfile
```

**In Transit:**
```python
# TLS/SSL Connection
from motor.motor_asyncio import AsyncIOMotorClient

client = AsyncIOMotorClient(
    "mongodb://host:port/",
    tls=True,
    tlsCAFile="/path/to/ca.pem",
    tlsCertificateKeyFile="/path/to/client.pem"
)
```

#### 4. **Data Retention Policy**
```python
# Automatically delete old messages after 90 days
async def cleanup_old_messages():
    cutoff_date = datetime.utcnow() - timedelta(days=90)
    result = await db.messages.delete_many({
        "timestamp": {"$lt": cutoff_date}
    })
    logger.info(f"Deleted {result.deleted_count} old messages")
```

---

## 🔑 Session Management

### Session ID Generation
```python
import secrets
import hashlib

def generate_session_id(user_id: str) -> str:
    # Cryptographically secure random session ID
    random_part = secrets.token_urlsafe(32)
    timestamp = str(datetime.utcnow().timestamp())
    
    # Hash for additional security
    session_string = f"{user_id}:{random_part}:{timestamp}"
    session_id = hashlib.sha256(session_string.encode()).hexdigest()
    
    return session_id
```

### Session Storage
```python
# Store session metadata in MongoDB
async def create_session(user_id: str, vessel_id: str):
    session = {
        "session_id": generate_session_id(user_id),
        "user_id": user_id,
        "vessel_id": vessel_id,
        "created_at": datetime.utcnow(),
        "last_activity": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(hours=24)
    }
    await db.sessions.insert_one(session)
    return session["session_id"]

# Validate session
async def validate_session(session_id: str) -> bool:
    session = await db.sessions.find_one({
        "session_id": session_id,
        "expires_at": {"$gt": datetime.utcnow()}
    })
    
    if session:
        # Update last activity
        await db.sessions.update_one(
            {"session_id": session_id},
            {"$set": {"last_activity": datetime.utcnow()}}
        )
        return True
    return False
```

---

## 🚨 Data Privacy & Compliance

### 1. **GDPR Compliance** (Europe)

#### User Rights Implementation
```python
# Right to Access
@api_router.get("/user/data/{user_id}")
async def get_user_data(user_id: str):
    """Export all user data"""
    messages = await db.messages.find({"user_id": user_id}).to_list(None)
    sessions = await db.sessions.find({"user_id": user_id}).to_list(None)
    return {"messages": messages, "sessions": sessions}

# Right to be Forgotten
@api_router.delete("/user/data/{user_id}")
async def delete_user_data(user_id: str):
    """Permanently delete all user data"""
    await db.messages.delete_many({"user_id": user_id})
    await db.sessions.delete_many({"user_id": user_id})
    return {"status": "deleted"}

# Consent Management
class UserConsent(BaseModel):
    user_id: str
    data_collection: bool
    ai_training: bool
    third_party_sharing: bool
    timestamp: datetime
```

### 2. **Data Minimization**
```python
# Only store essential data
{
    "session_id": "abc123",
    "role": "user",
    "text": "What is SOLAS?",
    "timestamp": "2024-12-26T10:00:00Z"
    # NO: user_name, email, IP address, location
}
```

### 3. **Sensitive Data Handling**
```python
# Mental health conversations - extra protection
async def store_sensitive_message(session_id: str, text: str):
    # Encrypt sensitive mental health data
    encrypted_text = encrypt(text, key=ENCRYPTION_KEY)
    
    message = {
        "session_id": session_id,
        "mode": "friendly",
        "role": "user",
        "text": encrypted_text,  # Encrypted
        "is_sensitive": True,
        "timestamp": datetime.utcnow()
    }
    await db.messages.insert_one(message)
```

---

## 🛡️ Production Security Checklist

### Deployment Security

#### 1. **HTTPS/TLS**
```nginx
# Nginx SSL Configuration
server {
    listen 443 ssl http2;
    server_name api.marlin-ai.com;
    
    ssl_certificate /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    location /api/ {
        proxy_pass http://backend:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### 2. **API Keys Rotation**
```python
# Implement key rotation
class APIKeyManager:
    def __init__(self):
        self.keys = {
            "primary": os.getenv("GEMINI_KEY_PRIMARY"),
            "secondary": os.getenv("GEMINI_KEY_SECONDARY")
        }
        self.active_key = "primary"
    
    async def rotate_keys(self):
        """Switch to secondary key"""
        self.active_key = "secondary"
        logger.info("API key rotated to secondary")
    
    def get_active_key(self):
        return self.keys[self.active_key]
```

#### 3. **Error Handling**
```python
# Don't expose internal errors
@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    
    # Return generic error to user
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal error occurred. Please try again later."}
        # NOT: {"detail": f"Database connection failed: {exc}"}  # ❌ NEVER
    )
```

#### 4. **Logging & Monitoring**
```python
import logging
from pythonjsonlogger import jsonlogger

# Structured logging
logHandler = logging.StreamHandler()
formatter = jsonlogger.JsonFormatter()
logHandler.setFormatter(formatter)
logger.addHandler(logHandler)

# Log important events
logger.info("Chat request", extra={
    "session_id": session_id,
    "mode": "maritime",
    "response_time": 0.5,
    "tokens_used": 150
})

# Security events
logger.warning("Potential attack detected", extra={
    "ip": request.client.host,
    "endpoint": "/api/chat",
    "reason": "SQL injection attempt"
})
```

---

## 🔬 Vulnerability Prevention

### 1. **Dependency Security**
```bash
# Regular security audits
pip-audit requirements.txt

# Update vulnerable packages
pip install --upgrade package-name

# Lock dependencies
pip freeze > requirements.txt
```

### 2. **Code Security**
```python
# Use secrets module for tokens
import secrets
api_key = secrets.token_urlsafe(32)  # ✅

# DON'T use random
import random
api_key = str(random.randint(0, 999999))  # ❌ INSECURE
```

### 3. **Database Injection Prevention**
```python
# ✅ SAFE: Parameterized queries
await db.messages.find({"session_id": session_id})

# ❌ UNSAFE: String concatenation
query = f"SELECT * FROM messages WHERE session_id='{session_id}'"  # DON'T DO THIS
```

---

## 📊 Security Monitoring

### Metrics to Track
```python
from prometheus_client import Counter, Histogram

# Request metrics
request_count = Counter('http_requests_total', 'Total HTTP requests', ['method', 'endpoint'])
request_duration = Histogram('http_request_duration_seconds', 'HTTP request duration')

# Security metrics
failed_auth_count = Counter('auth_failures_total', 'Failed authentication attempts')
rate_limit_hits = Counter('rate_limit_hits_total', 'Rate limit exceeded count')

# Update metrics
request_count.labels(method='POST', endpoint='/api/chat').inc()
```

### Alerting
```python
# Alert on suspicious activity
if failed_auth_count > 10:
    send_alert("Potential brute force attack detected")

if rate_limit_hits > 100:
    send_alert("Excessive rate limiting - possible DDoS")
```

---

## ✅ Security Best Practices Summary

| Category | Best Practice | Status |
|----------|--------------|--------|
| **API Auth** | Implement JWT tokens | 🟡 Planned |
| **HTTPS** | Force TLS 1.2+ | 🟡 Production |
| **CORS** | Restrict origins | 🟢 Implemented |
| **Input Val** | Pydantic validation | 🟢 Implemented |
| **Rate Limit** | Per-endpoint limits | 🟡 Planned |
| **DB Encrypt** | TLS + at-rest encryption | 🟡 Production |
| **Logging** | Structured JSON logs | 🟢 Implemented |
| **Error Handling** | Generic user messages | 🟢 Implemented |
| **Secrets** | Environment variables | 🟢 Implemented |
| **Updates** | Regular dependency audits | 🟡 Ongoing |

---

## 🚀 Quick Security Improvements

### Immediate Actions (Development → Production)
1. ✅ Enable JWT authentication
2. ✅ Restrict CORS to specific domains
3. ✅ Add rate limiting middleware
4. ✅ Enable MongoDB authentication
5. ✅ Use HTTPS/TLS certificates
6. ✅ Implement API key rotation
7. ✅ Add request logging
8. ✅ Set up monitoring alerts

---

**Security is an ongoing process, not a one-time setup. Regular audits and updates are essential!**
