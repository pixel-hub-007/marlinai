#!/usr/bin/env python3
"""
Quick script to view all users in Marlin database
"""
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from datetime import datetime

async def view_all_users():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["test_database"]
    
    print("\n" + "="*70)
    print("MARLIN USERS DATABASE")
    print("="*70 + "\n")
    
    users = await db.users.find().to_list(length=100)
    
    if not users:
        print("❌ No users found in database.")
        print("\nTo create a test user, visit the site and sign up!")
        return
    
    print(f"✅ Total Users: {len(users)}\n")
    
    for i, user in enumerate(users, 1):
        print(f"{'='*70}")
        print(f"USER #{i}")
        print(f"{'='*70}")
        print(f"Name:       {user['name']}")
        print(f"Email:      {user['email']}")
        print(f"User ID:    {user['id']}")
        print(f"Signed Up:  {user['created_at']}")
        
        # Count user's activity
        msg_count = await db.messages.count_documents({"user_id": user['id']})
        session_count = await db.sessions.count_documents({"user_id": user['id']})
        
        maritime_sessions = await db.sessions.count_documents({"user_id": user['id'], "mode": "maritime"})
        friendly_sessions = await db.sessions.count_documents({"user_id": user['id'], "mode": "friendly"})
        
        print(f"\nActivity Stats:")
        print(f"  • Total Sessions:    {session_count}")
        print(f"    - Maritime Mode:   {maritime_sessions}")
        print(f"    - Friendly Mode:   {friendly_sessions}")
        print(f"  • Total Messages:    {msg_count}")
        print()
    
    # Overall stats
    print(f"{'='*70}")
    print("OVERALL STATISTICS")
    print(f"{'='*70}")
    
    total_sessions = await db.sessions.count_documents({})
    total_messages = await db.messages.count_documents({})
    maritime_total = await db.sessions.count_documents({"mode": "maritime"})
    friendly_total = await db.sessions.count_documents({"mode": "friendly"})
    
    print(f"Total Sessions:      {total_sessions}")
    print(f"  • Maritime:        {maritime_total}")
    print(f"  • Friendly:        {friendly_total}")
    print(f"Total Messages:      {total_messages}")
    print(f"Registered Users:    {len(users)}")
    print()
    
    client.close()

if __name__ == "__main__":
    asyncio.run(view_all_users())
