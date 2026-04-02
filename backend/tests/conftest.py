"""Shared pytest fixtures for Marlin API tests"""
import pytest
import requests
import os
import uuid

# Get BASE_URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

if not BASE_URL:
    raise ValueError("REACT_APP_BACKEND_URL environment variable is required")

@pytest.fixture(scope="session")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="session")
def test_user_data():
    """Generate unique test user data"""
    unique_id = str(uuid.uuid4())[:8]
    return {
        "email": f"test_{unique_id}@marlin.com",
        "password": "TestPass123!",
        "name": f"Test User {unique_id}"
    }

@pytest.fixture(scope="session")
def registered_user(api_client, test_user_data):
    """Register a test user and return token + user data"""
    response = api_client.post(
        f"{BASE_URL}/api/auth/register",
        json=test_user_data
    )
    if response.status_code == 200:
        data = response.json()
        return {
            "token": data["access_token"],
            "user": data["user"],
            "credentials": test_user_data
        }
    elif response.status_code == 400 and "already registered" in response.text:
        # User exists, try login
        login_response = api_client.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": test_user_data["email"],
                "password": test_user_data["password"]
            }
        )
        if login_response.status_code == 200:
            data = login_response.json()
            return {
                "token": data["access_token"],
                "user": data["user"],
                "credentials": test_user_data
            }
    pytest.skip(f"Failed to register/login test user: {response.text}")

@pytest.fixture(scope="session")
def auth_headers(registered_user):
    """Get authorization headers with valid token"""
    return {"Authorization": f"Bearer {registered_user['token']}"}

@pytest.fixture
def unique_session_id():
    """Generate unique session ID for each test"""
    return f"test_session_{uuid.uuid4()}"
