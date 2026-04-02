"""
Marlin AI - End-to-End Diagnostic Test
Tests: imports, MongoDB connection, Gemini API, backend startup, and API endpoints.
"""
import sys, os, time, json, asyncio, uuid
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

RESULTS = []
PASS = "PASS"
FAIL = "FAIL"
SKIP = "SKIP"

def record(name, status, detail=""):
    RESULTS.append({"test": name, "status": status, "detail": detail})
    icon = {"PASS": "✅", "FAIL": "❌", "SKIP": "⚠️"}[status]
    print(f"  {icon} {name}: {status}" + (f" — {detail}" if detail else ""))


# ── 1. Core imports ──────────────────────────────────────────────
print("\n[1/6] Core Imports")
try:
    from dotenv import load_dotenv
    from pathlib import Path
    load_dotenv(Path(__file__).parent / "backend" / ".env")
    record("dotenv + .env loading", PASS)
except Exception as e:
    record("dotenv + .env loading", FAIL, str(e))

try:
    from google import genai
    record("google-genai SDK", PASS)
except Exception as e:
    record("google-genai SDK", FAIL, str(e))

try:
    from motor.motor_asyncio import AsyncIOMotorClient
    record("motor (MongoDB async driver)", PASS)
except Exception as e:
    record("motor (MongoDB async driver)", FAIL, str(e))

try:
    from fastapi import FastAPI
    import uvicorn
    record("FastAPI + uvicorn", PASS)
except Exception as e:
    record("FastAPI + uvicorn", FAIL, str(e))

try:
    from services import MarlinChatService, MarlinFriendlyService, MarlinVoiceService
    record("services.py (no emergentintegrations)", PASS)
except Exception as e:
    record("services.py", FAIL, str(e))

try:
    from models import MessageCreate, ChatResponse, UserCreate, Token
    record("models.py", PASS)
except Exception as e:
    record("models.py", FAIL, str(e))

try:
    from auth import create_access_token, verify_password, get_password_hash, verify_token
    record("auth.py", PASS)
except Exception as e:
    record("auth.py", FAIL, str(e))


# ── 2. MongoDB connectivity ─────────────────────────────────────
print("\n[2/6] MongoDB Connectivity")
try:
    mongo_url = os.environ.get("MONGO_URL", "")
    if not mongo_url:
        record("MONGO_URL env var", FAIL, "Not set in .env")
    else:
        record("MONGO_URL env var", PASS, f"...{mongo_url[-30:]}")

    import certifi
    client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=20000, tlsCAFile=certifi.where())
    db_name = os.environ.get("DB_NAME", "marlin_db")

    async def test_mongo():
        db = client[db_name]
        await db.command("ping")
        return True

    asyncio.run(test_mongo())
    record("MongoDB ping", PASS, f"Connected to {db_name}")
except Exception as e:
    record("MongoDB ping", FAIL, str(e)[:120])


# ── 3. Gemini API key & model ───────────────────────────────────
print("\n[3/6] Gemini API (gemini-2.5-flash)")
gemini_key = os.environ.get("GOOGLE_GEMINI_API_KEY", "")
if not gemini_key:
    record("GOOGLE_GEMINI_API_KEY env var", FAIL, "Not set")
else:
    record("GOOGLE_GEMINI_API_KEY env var", PASS, f"Key starts with {gemini_key[:8]}...")

try:
    g_client = genai.Client(api_key=gemini_key)
    response = g_client.models.generate_content(
        model="gemini-2.5-flash",
        contents="Reply with only: OK",
        config={"system_instruction": "You are a test assistant. Reply only with OK."}
    )
    text = response.text.strip()
    record("Gemini 2.5 Flash API call", PASS, f"Response: '{text[:60]}'")
except Exception as e:
    record("Gemini 2.5 Flash API call", FAIL, str(e)[:150])


# ── 4. Service-layer unit test ──────────────────────────────────────────────
print("\n[4/6] Service Layer (MarlinChatService)")
try:
    test_client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=20000, tlsCAFile=certifi.where())
    test_db = test_client[os.environ.get("DB_NAME", "marlin_db")]
    chat_svc = MarlinChatService(db=test_db, api_key=gemini_key)
    friendly_svc = MarlinFriendlyService(db=test_db, api_key=gemini_key)

    async def test_services():
        results = {}
        # Maritime chat
        sid = f"test_{uuid.uuid4().hex[:8]}"
        resp = await chat_svc.send_message(
            session_id=sid,
            user_text="What does SOLAS stand for?"
        )
        await test_db.messages.delete_many({"session_id": sid})
        results["maritime"] = resp
        # Friendly chat
        sid2 = f"test_friendly_{uuid.uuid4().hex[:8]}"
        resp2 = await friendly_svc.send_message(
            session_id=sid2,
            user_text="Hello, I'm feeling a bit lonely today."
        )
        await test_db.messages.delete_many({"session_id": sid2})
        results["friendly"] = resp2
        return results

    svc_results = asyncio.run(test_services())
    record("Maritime chat (SOLAS question)", PASS, f"Response length: {len(svc_results['maritime'])} chars")
    record("Friendly chat (wellbeing)", PASS, f"Response length: {len(svc_results['friendly'])} chars")
except Exception as e:
    record("Service layer", FAIL, str(e)[:150])


# ── 5. FastAPI app import ───────────────────────────────────────
print("\n[5/6] FastAPI App Construction")
try:
    from server import app
    routes = [r.path for r in app.routes]
    record("server.py app import", PASS, f"{len(routes)} routes registered")
    
    api_routes = [r for r in routes if r.startswith("/api")]
    record("API routes available", PASS, ", ".join(api_routes[:8]))
except Exception as e:
    record("server.py app import", FAIL, str(e)[:150])


# ── 6. HTTP endpoint test (start server briefly) ────────────────
print("\n[6/6] Live HTTP Endpoint Test")
import threading, socket

def is_port_free(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) != 0

if not is_port_free(8000):
    record("Port 8000 check", SKIP, "Port already in use, skipping live test")
else:
    server_thread = None
    try:
        import httpx

        config = uvicorn.Config(app, host="127.0.0.1", port=8000, log_level="error")
        server = uvicorn.Server(config)

        def run_server():
            asyncio.run(server.serve())

        server_thread = threading.Thread(target=run_server, daemon=True)
        server_thread.start()
        time.sleep(3)  # Wait for server startup

        # Test health endpoint
        r = httpx.get("http://127.0.0.1:8000/api/", timeout=5)
        record("GET /api/ (health)", PASS, f"Status {r.status_code}: {r.json().get('status')}")

        # Test chat endpoint
        r = httpx.post("http://127.0.0.1:8000/api/chat", json={
            "text": "What is MARPOL?",
            "session_id": f"httptest_{uuid.uuid4().hex[:8]}"
        }, timeout=30)
        if r.status_code == 200:
            msg = r.json().get("message", "")
            record("POST /api/chat (MARPOL question)", PASS, f"Status 200, {len(msg)} chars")
            # Cleanup
            asyncio.run(test_db.messages.delete_many({"session_id": r.json().get("session_id")}))
        else:
            record("POST /api/chat", FAIL, f"Status {r.status_code}: {r.text[:100]}")

        # Test friendly chat endpoint
        r2 = httpx.post("http://127.0.0.1:8000/api/friendly-chat", json={
            "text": "I miss my family",
            "session_id": f"httptest_f_{uuid.uuid4().hex[:8]}"
        }, timeout=30)
        if r2.status_code == 200:
            msg2 = r2.json().get("message", "")
            record("POST /api/friendly-chat", PASS, f"Status 200, {len(msg2)} chars")
            asyncio.run(test_db.messages.delete_many({"session_id": r2.json().get("session_id")}))
        else:
            record("POST /api/friendly-chat", FAIL, f"Status {r2.status_code}: {r2.text[:100]}")

        server.should_exit = True

    except ImportError:
        record("httpx not installed", SKIP, "pip install httpx to run HTTP tests")
    except Exception as e:
        record("Live HTTP test", FAIL, str(e)[:150])


# ── Report ───────────────────────────────────────────────────────
print("\n" + "=" * 65)
print("  MARLIN AI — TEST REPORT")
print(f"  Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"  Model: gemini-2.0-flash (free tier)")
print("=" * 65)

passed = sum(1 for r in RESULTS if r["status"] == PASS)
failed = sum(1 for r in RESULTS if r["status"] == FAIL)
skipped = sum(1 for r in RESULTS if r["status"] == SKIP)
total = len(RESULTS)

for r in RESULTS:
    icon = {"PASS": "✅", "FAIL": "❌", "SKIP": "⚠️"}[r["status"]]
    line = f"  {icon} {r['test']}"
    if r["detail"]:
        line += f"  →  {r['detail']}"
    print(line)

print("-" * 65)
print(f"  Total: {total}  |  ✅ Passed: {passed}  |  ❌ Failed: {failed}  |  ⚠️ Skipped: {skipped}")

if failed == 0:
    print("\n  🎉 ALL TESTS PASSED — Marlin is ready to sail!")
else:
    print(f"\n  ⚠️  {failed} test(s) failed — see details above.")

print("=" * 65)
