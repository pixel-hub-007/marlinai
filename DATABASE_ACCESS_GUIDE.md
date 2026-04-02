# 🗄️ Marlin Database Access Guide for Developers

## 📊 Database Overview

### What's Stored

**MongoDB Database Name:** `test_database`
**Connection:** `mongodb://localhost:27017`

### Collections Structure

#### 1. **users** Collection
```javascript
{
  "_id": ObjectId("..."),
  "id": "uuid-string",
  "email": "user@example.com",
  "name": "John Doe",
  "hashed_password": "$2b$12$...",  // Bcrypt hashed
  "created_at": ISODate("2024-12-26T10:30:00Z")  // ✅ YES, sign-up date stored!
}
```

#### 2. **sessions** Collection
```javascript
{
  "_id": ObjectId("..."),
  "session_id": "maritime_1735216200000",
  "user_id": "uuid-string",  // Links to users collection
  "mode": "maritime",  // or "friendly"
  "updated_at": ISODate("2024-12-26T11:45:00Z"),
  "created_at": ISODate("2024-12-26T10:35:00Z")
}
```

#### 3. **messages** Collection
```javascript
{
  "_id": ObjectId("..."),
  "session_id": "maritime_1735216200000",
  "user_id": "uuid-string",  // Links to users collection
  "mode": "maritime",  // or "friendly"
  "role": "user",  // or "assistant"
  "text": "What are SOLAS requirements?",
  "timestamp": ISODate("2024-12-26T10:35:30Z")
}
```

---

## 🔍 How to Access Data as Developer

### Method 1: MongoDB Shell (Command Line)

```bash
# Connect to MongoDB
mongosh mongodb://localhost:27017/test_database

# Or if using Docker
docker exec -it marlin-mongodb mongosh mongodb://localhost:27017/test_database
```

**Useful Commands:**

```javascript
// Show all collections
show collections

// Count users
db.users.countDocuments()

// View all users (limit 10)
db.users.find().limit(10).pretty()

// Find user by email
db.users.findOne({ email: "user@example.com" })

// Get user with sign-up date
db.users.find(
  {},
  { name: 1, email: 1, created_at: 1, _id: 0 }
).pretty()

// Count messages per user
db.messages.aggregate([
  { $group: { _id: "$user_id", count: { $sum: 1 } } }
])

// Get user's sessions
db.sessions.find({ user_id: "user-uuid-here" }).pretty()

// Get recent messages (last 10)
db.messages.find().sort({ timestamp: -1 }).limit(10).pretty()

// Get messages for a specific session
db.messages.find({ session_id: "maritime_1735216200000" }).pretty()

// Users registered today
db.users.find({
  created_at: {
    $gte: new Date(new Date().setHours(0,0,0,0))
  }
}).pretty()

// Delete all data (BE CAREFUL!)
db.users.deleteMany({})
db.sessions.deleteMany({})
db.messages.deleteMany({})
```

---

### Method 2: MongoDB Compass (GUI - Recommended)

**1. Download MongoDB Compass:**
```bash
https://www.mongodb.com/try/download/compass
```

**2. Connect:**
- Connection String: `mongodb://localhost:27017`
- Database: `test_database`

**3. Visual Features:**
- Browse collections visually
- Filter and search data
- Export data to JSON/CSV
- View document structure
- Execute queries with GUI
- Real-time data updates

---

### Method 3: Python Script (Programmatic Access)

Create a file `/app/scripts/view_users.py`:

```python
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from datetime import datetime

async def view_all_users():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["test_database"]
    
    print("\n" + "="*60)
    print("MARLIN USERS DATABASE")
    print("="*60 + "\n")
    
    users = await db.users.find().to_list(length=100)
    
    if not users:
        print("No users found in database.")
        return
    
    print(f"Total Users: {len(users)}\n")
    
    for i, user in enumerate(users, 1):
        print(f"{i}. {user['name']}")
        print(f"   Email: {user['email']}")
        print(f"   User ID: {user['id']}")
        print(f"   Created: {user['created_at']}")
        
        # Count user's messages
        msg_count = await db.messages.count_documents({"user_id": user['id']})
        session_count = await db.sessions.count_documents({"user_id": user['id']})
        
        print(f"   Sessions: {session_count}")
        print(f"   Messages: {msg_count}")
        print()
    
    client.close()

if __name__ == "__main__":
    asyncio.run(view_all_users())
```

Run it:
```bash
cd /app/scripts
python view_users.py
```

---

### Method 4: Admin API Endpoints (Create Your Own)

Add to `/app/backend/server.py`:

```python
# ADMIN ENDPOINTS (Add authentication in production!)

@api_router.get("/admin/users")
async def admin_get_all_users():
    """Get all users with stats (ADMIN ONLY)"""
    users = await db.users.find().to_list(100)
    
    user_stats = []
    for user in users:
        msg_count = await db.messages.count_documents({"user_id": user['id']})
        session_count = await db.sessions.count_documents({"user_id": user['id']})
        
        # Don't expose password hash
        user_data = {
            "id": user['id'],
            "name": user['name'],
            "email": user['email'],
            "created_at": user['created_at'],
            "total_sessions": session_count,
            "total_messages": msg_count
        }
        user_stats.append(user_data)
    
    return {"users": user_stats, "total": len(user_stats)}

@api_router.get("/admin/stats")
async def admin_get_stats():
    """Get overall system stats"""
    total_users = await db.users.count_documents({})
    total_sessions = await db.sessions.count_documents({})
    total_messages = await db.messages.count_documents({})
    
    # Sessions by mode
    maritime_sessions = await db.sessions.count_documents({"mode": "maritime"})
    friendly_sessions = await db.sessions.count_documents({"mode": "friendly"})
    
    # Recent signups (last 7 days)
    from datetime import datetime, timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_signups = await db.users.count_documents({
        "created_at": {"$gte": week_ago}
    })
    
    return {
        "total_users": total_users,
        "total_sessions": total_sessions,
        "total_messages": total_messages,
        "maritime_sessions": maritime_sessions,
        "friendly_sessions": friendly_sessions,
        "signups_last_7_days": recent_signups,
        "timestamp": datetime.utcnow()
    }

@api_router.get("/admin/user/{user_id}/sessions")
async def admin_get_user_sessions(user_id: str):
    """Get all sessions for a specific user"""
    sessions = await db.sessions.find({"user_id": user_id}).to_list(100)
    
    session_details = []
    for session in sessions:
        msg_count = await db.messages.count_documents({"session_id": session['session_id']})
        
        session_details.append({
            "session_id": session['session_id'],
            "mode": session.get('mode', 'unknown'),
            "created_at": session.get('created_at'),
            "updated_at": session.get('updated_at'),
            "message_count": msg_count
        })
    
    return {"user_id": user_id, "sessions": session_details}
```

**Access via curl:**
```bash
API_URL="https://ocean-ai-voice.preview.emergentagent.com"

# Get all users
curl "$API_URL/api/admin/users" | python3 -m json.tool

# Get system stats
curl "$API_URL/api/admin/stats" | python3 -m json.tool

# Get specific user's sessions
curl "$API_URL/api/admin/user/{user-id}/sessions" | python3 -m json.tool
```

---

### Method 5: Direct MongoDB Queries from Backend

Create `/app/scripts/query_database.py`:

```python
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timedelta
import json

MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "test_database"

async def main():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    print("\n" + "="*70)
    print("MARLIN DATABASE ANALYTICS")
    print("="*70)
    
    # 1. User Statistics
    print("\n📊 USER STATISTICS:")
    total_users = await db.users.count_documents({})
    print(f"   Total Users: {total_users}")
    
    # Users registered in last 24 hours
    yesterday = datetime.utcnow() - timedelta(days=1)
    recent_users = await db.users.count_documents({"created_at": {"$gte": yesterday}})
    print(f"   New Users (24h): {recent_users}")
    
    # 2. Session Statistics
    print("\n💬 SESSION STATISTICS:")
    total_sessions = await db.sessions.count_documents({})
    maritime_count = await db.sessions.count_documents({"mode": "maritime"})
    friendly_count = await db.sessions.count_documents({"mode": "friendly"})
    
    print(f"   Total Sessions: {total_sessions}")
    print(f"   Maritime Mode: {maritime_count}")
    print(f"   Friendly Mode: {friendly_count}")
    
    # 3. Message Statistics
    print("\n📝 MESSAGE STATISTICS:")
    total_messages = await db.messages.count_documents({})
    user_messages = await db.messages.count_documents({"role": "user"})
    ai_messages = await db.messages.count_documents({"role": "assistant"})
    
    print(f"   Total Messages: {total_messages}")
    print(f"   User Messages: {user_messages}")
    print(f"   AI Responses: {ai_messages}")
    
    # 4. Top Users by Activity
    print("\n🏆 TOP 5 ACTIVE USERS:")
    pipeline = [
        {"$group": {"_id": "$user_id", "message_count": {"$sum": 1}}},
        {"$sort": {"message_count": -1}},
        {"$limit": 5}
    ]
    
    top_users = await db.messages.aggregate(pipeline).to_list(5)
    
    for i, user_data in enumerate(top_users, 1):
        user_id = user_data['_id']
        if user_id:
            user = await db.users.find_one({"id": user_id})
            user_name = user['name'] if user else "Unknown"
            print(f"   {i}. {user_name}: {user_data['message_count']} messages")
    
    # 5. Recent Users (Last 5)
    print("\n👥 RECENT USERS:")
    recent_users = await db.users.find().sort("created_at", -1).limit(5).to_list(5)
    
    for i, user in enumerate(recent_users, 1):
        print(f"   {i}. {user['name']} ({user['email']})")
        print(f"      Joined: {user['created_at']}")
    
    # 6. Database Size
    print("\n💾 DATABASE SIZE:")
    stats = await db.command("dbStats")
    size_mb = stats['dataSize'] / (1024 * 1024)
    print(f"   Data Size: {size_mb:.2f} MB")
    print(f"   Storage Size: {stats['storageSize'] / (1024 * 1024):.2f} MB")
    
    print("\n" + "="*70 + "\n")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(main())
```

Run it:
```bash
cd /app/scripts
python query_database.py
```

---

## 📍 Where is the Database Located?

**Physical Location:**
- **Path:** `/var/lib/mongodb/` (inside Docker container)
- **Container:** MongoDB service in Docker
- **Port:** 27017 (localhost)

**Check Database Status:**
```bash
# Check if MongoDB is running
sudo systemctl status mongod

# Or check with supervisor
sudo supervisorctl status

# Check MongoDB logs
tail -f /var/log/mongodb/mongod.log

# Check disk usage
du -sh /var/lib/mongodb
```

---

## 🔐 Important Security Notes

### For Production:

1. **Protect Admin Endpoints:**
```python
from fastapi import Depends, HTTPException

async def verify_admin(current_user: UserResponse = Depends(get_current_user)):
    # Add admin check
    if current_user.email not in ADMIN_EMAILS:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

@api_router.get("/admin/users", dependencies=[Depends(verify_admin)])
async def admin_get_all_users():
    # ... admin logic
```

2. **Add MongoDB Authentication:**
```bash
# Create admin user in MongoDB
mongosh admin --eval '
  db.createUser({
    user: "admin",
    pwd: "secure_password",
    roles: ["root"]
  })
'

# Update connection string
MONGO_URL="mongodb://admin:secure_password@localhost:27017/test_database?authSource=admin"
```

3. **Enable MongoDB Audit Logging:**
```yaml
# /etc/mongod.conf
auditLog:
  destination: file
  format: JSON
  path: /var/log/mongodb/audit.json
```

---

## 📊 Quick Analytics Queries

```javascript
// In mongosh:

// 1. User growth by day
db.users.aggregate([
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m-%d", date: "$created_at" } },
      count: { $sum: 1 }
    }
  },
  { $sort: { _id: 1 } }
])

// 2. Average messages per session
db.messages.aggregate([
  { $group: { _id: "$session_id", count: { $sum: 1 } } },
  { $group: { _id: null, avg: { $avg: "$count" } } }
])

// 3. Most active hours
db.messages.aggregate([
  {
    $group: {
      _id: { $hour: "$timestamp" },
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } }
])

// 4. User engagement (messages per user)
db.messages.aggregate([
  { $match: { user_id: { $ne: null } } },
  { $group: { _id: "$user_id", messages: { $sum: 1 } } },
  { $lookup: {
      from: "users",
      localField: "_id",
      foreignField: "id",
      as: "user"
  }},
  { $unwind: "$user" },
  { $project: { name: "$user.name", email: "$user.email", messages: 1 } },
  { $sort: { messages: -1 } }
])
```

---

## 🎯 Summary

**Yes, everything is stored:**
✅ User sign-up date (`created_at` field)
✅ User email, name, hashed password
✅ All chat sessions with timestamps
✅ Every message sent/received
✅ Session updates (`updated_at`)

**Access Methods:**
1. MongoDB Shell (CLI)
2. MongoDB Compass (GUI)
3. Python scripts
4. Admin API endpoints
5. Direct database queries

**Database Location:**
- MongoDB at `localhost:27017`
- Database name: `test_database`
- Collections: users, sessions, messages

**As a developer, you have FULL access to all data!** 🚀
