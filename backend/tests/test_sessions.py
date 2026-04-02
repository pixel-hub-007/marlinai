"""Session management endpoint tests for Marlin API

Tests:
- GET /api/history/sessions - Get all user sessions (requires auth)
- DELETE /api/history/sessions/{session_id} - Delete session (requires auth)
- Session ownership verification

Note: Tests that require chat API calls may be skipped due to Gemini rate limits.
"""
import pytest
import requests
import os
import uuid
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Rate limit handling
RATE_LIMIT_WAIT = 15


def send_chat_with_retry(api_client, url, json_data, headers=None, max_retries=2):
    """Send chat request with retry on rate limit"""
    for attempt in range(max_retries):
        response = api_client.post(url, json=json_data, headers=headers)
        if response.status_code == 200:
            return response
        elif response.status_code == 500 and "429" in response.text:
            print(f"Rate limited, waiting {RATE_LIMIT_WAIT}s before retry...")
            time.sleep(RATE_LIMIT_WAIT)
        else:
            return response
    return response


class TestGetUserSessions:
    """Tests for GET /api/history/sessions"""
    
    def test_get_sessions_requires_auth(self, api_client):
        """Test that getting sessions without auth returns 403"""
        response = api_client.get(f"{BASE_URL}/api/history/sessions")
        
        assert response.status_code in [401, 403], f"Expected 401/403 without auth, got {response.status_code}"
        
        print(f"✓ Sessions endpoint correctly requires authentication")
    
    def test_get_sessions_with_auth(self, api_client, auth_headers):
        """Test getting sessions with valid authentication"""
        response = api_client.get(
            f"{BASE_URL}/api/history/sessions",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list of sessions"
        
        print(f"✓ Retrieved {len(data)} sessions for authenticated user")
    
    def test_get_sessions_after_chat(self, api_client, auth_headers):
        """Test that sessions appear after sending chat messages"""
        session_id = f"test_session_list_{uuid.uuid4()}"
        
        # Send a chat message with auth
        message_data = {
            "text": "What is STCW convention?",
            "session_id": session_id
        }
        chat_response = send_chat_with_retry(
            api_client,
            f"{BASE_URL}/api/chat",
            message_data,
            headers=auth_headers
        )
        
        # Handle rate limit gracefully
        if chat_response.status_code == 500 and "429" in chat_response.text:
            pytest.skip("Gemini API rate limited - skipping test")
        
        assert chat_response.status_code == 200, f"Chat failed: {chat_response.text}"
        
        time.sleep(2)
        
        # Get sessions
        sessions_response = api_client.get(
            f"{BASE_URL}/api/history/sessions",
            headers=auth_headers
        )
        
        assert sessions_response.status_code == 200
        sessions = sessions_response.json()
        
        # Find our session
        our_session = next((s for s in sessions if s["session_id"] == session_id), None)
        assert our_session is not None, f"Session {session_id} should appear in user's sessions"
        
        # Verify session structure
        assert "mode" in our_session
        assert "title" in our_session
        assert "message_count" in our_session
        assert our_session["mode"] == "maritime"
        
        print(f"✓ Session correctly appears in user's session list")
        time.sleep(RATE_LIMIT_WAIT)
    
    def test_get_sessions_filter_by_mode(self, api_client, auth_headers):
        """Test filtering sessions by mode"""
        # Get maritime sessions only
        response = api_client.get(
            f"{BASE_URL}/api/history/sessions?mode=maritime",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        sessions = response.json()
        
        # All returned sessions should be maritime mode
        for session in sessions:
            assert session["mode"] == "maritime", f"Expected maritime mode, got {session['mode']}"
        
        print(f"✓ Session filtering by mode works correctly")


class TestDeleteSession:
    """Tests for DELETE /api/history/sessions/{session_id}"""
    
    def test_delete_session_requires_auth(self, api_client):
        """Test that deleting session without auth returns 403"""
        session_id = "some_session_id"
        response = api_client.delete(f"{BASE_URL}/api/history/sessions/{session_id}")
        
        assert response.status_code in [401, 403], f"Expected 401/403 without auth, got {response.status_code}"
        
        print(f"✓ Delete session correctly requires authentication")
    
    def test_delete_own_session(self, api_client, auth_headers):
        """Test deleting user's own session"""
        session_id = f"test_delete_{uuid.uuid4()}"
        
        # First create a session by sending a message
        message_data = {
            "text": "What is port state control?",
            "session_id": session_id
        }
        chat_response = send_chat_with_retry(
            api_client,
            f"{BASE_URL}/api/chat",
            message_data,
            headers=auth_headers
        )
        
        # Handle rate limit gracefully
        if chat_response.status_code == 500 and "429" in chat_response.text:
            pytest.skip("Gemini API rate limited - skipping test")
        
        assert chat_response.status_code == 200, f"Chat failed: {chat_response.text}"
        
        time.sleep(2)
        
        # Delete the session
        delete_response = api_client.delete(
            f"{BASE_URL}/api/history/sessions/{session_id}",
            headers=auth_headers
        )
        
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}: {delete_response.text}"
        
        data = delete_response.json()
        assert data["status"] == "deleted"
        assert data["session_id"] == session_id
        
        # Verify session is gone from list
        sessions_response = api_client.get(
            f"{BASE_URL}/api/history/sessions",
            headers=auth_headers
        )
        sessions = sessions_response.json()
        deleted_session = next((s for s in sessions if s["session_id"] == session_id), None)
        assert deleted_session is None, "Deleted session should not appear in list"
        
        print(f"✓ Session deleted successfully")
        time.sleep(RATE_LIMIT_WAIT)
    
    def test_delete_nonexistent_session(self, api_client, auth_headers):
        """Test deleting a session that doesn't exist returns 404"""
        session_id = f"nonexistent_{uuid.uuid4()}"
        
        response = api_client.delete(
            f"{BASE_URL}/api/history/sessions/{session_id}",
            headers=auth_headers
        )
        
        assert response.status_code == 404, f"Expected 404 for non-existent session, got {response.status_code}"
        
        print(f"✓ Correctly returns 404 for non-existent session")
    
    def test_delete_other_users_session(self, api_client, auth_headers):
        """Test that user cannot delete another user's session"""
        # Create a session without auth (anonymous)
        session_id = f"test_other_user_{uuid.uuid4()}"
        message_data = {
            "text": "What is flag state?",
            "session_id": session_id
        }
        # Send without auth headers - creates anonymous session
        api_client.post(f"{BASE_URL}/api/chat", json=message_data)
        
        time.sleep(1)
        
        # Try to delete with different user's auth
        response = api_client.delete(
            f"{BASE_URL}/api/history/sessions/{session_id}",
            headers=auth_headers
        )
        
        # Should return 404 (session not found for this user)
        assert response.status_code == 404, f"Expected 404 when deleting other's session, got {response.status_code}"
        
        print(f"✓ Correctly prevents deleting other user's session")


class TestVoiceTranscribe:
    """Tests for POST /api/voice/transcribe"""
    
    def test_voice_transcribe_requires_audio(self, api_client):
        """Test that voice transcribe requires audio file"""
        response = api_client.post(f"{BASE_URL}/api/voice/transcribe")
        
        # Should fail with 422 (missing required file)
        assert response.status_code == 422, f"Expected 422 without audio file, got {response.status_code}"
        
        print(f"✓ Voice transcribe correctly requires audio file")
    
    def test_voice_transcribe_invalid_file_type(self, api_client):
        """Test that voice transcribe rejects non-audio files"""
        # Create a fake text file
        files = {
            "audio": ("test.txt", b"This is not audio", "text/plain")
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/voice/transcribe",
            files=files,
            data={"session_id": "test_session"}
        )
        
        # Should fail with 400 or 422 (invalid file type or validation error)
        assert response.status_code in [400, 422], f"Expected 400/422 for non-audio file, got {response.status_code}"
        
        print(f"✓ Voice transcribe correctly rejects non-audio files")
