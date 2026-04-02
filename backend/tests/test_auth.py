"""Authentication endpoint tests for Marlin API

Tests:
- POST /api/auth/register - User registration
- POST /api/auth/login - User login
- GET /api/auth/me - Get current user (requires JWT)
- Edge cases: duplicate email, invalid credentials, invalid token
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestAuthRegister:
    """Tests for POST /api/auth/register"""
    
    def test_register_new_user_success(self, api_client):
        """Test successful user registration with unique email"""
        unique_id = str(uuid.uuid4())[:8]
        user_data = {
            "email": f"newuser_{unique_id}@marlin.com",
            "password": "SecurePass123!",
            "name": f"New User {unique_id}"
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=user_data)
        
        # Status assertion
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Data assertions
        data = response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert "token_type" in data, "Response should contain token_type"
        assert data["token_type"] == "bearer"
        assert "user" in data, "Response should contain user object"
        assert data["user"]["email"] == user_data["email"]
        assert data["user"]["name"] == user_data["name"]
        assert "id" in data["user"], "User should have an ID"
        assert len(data["access_token"]) > 0, "Token should not be empty"
        
        print(f"✓ Successfully registered user: {user_data['email']}")
    
    def test_register_duplicate_email_fails(self, api_client, registered_user):
        """Test that registering with existing email returns 400"""
        duplicate_data = {
            "email": registered_user["credentials"]["email"],
            "password": "AnotherPass123!",
            "name": "Duplicate User"
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=duplicate_data)
        
        # Should fail with 400
        assert response.status_code == 400, f"Expected 400 for duplicate email, got {response.status_code}"
        
        # Check error message
        data = response.json()
        assert "detail" in data
        assert "already registered" in data["detail"].lower() or "email" in data["detail"].lower()
        
        print(f"✓ Correctly rejected duplicate email registration")
    
    def test_register_invalid_email_format(self, api_client):
        """Test registration with invalid email format"""
        invalid_data = {
            "email": "not-an-email",
            "password": "TestPass123!",
            "name": "Invalid Email User"
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=invalid_data)
        
        # Should fail with 422 (validation error)
        assert response.status_code == 422, f"Expected 422 for invalid email, got {response.status_code}"
        
        print(f"✓ Correctly rejected invalid email format")
    
    def test_register_missing_fields(self, api_client):
        """Test registration with missing required fields"""
        incomplete_data = {
            "email": "incomplete@marlin.com"
            # Missing password and name
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=incomplete_data)
        
        # Should fail with 422 (validation error)
        assert response.status_code == 422, f"Expected 422 for missing fields, got {response.status_code}"
        
        print(f"✓ Correctly rejected incomplete registration data")


class TestAuthLogin:
    """Tests for POST /api/auth/login"""
    
    def test_login_success(self, api_client, registered_user):
        """Test successful login with valid credentials"""
        login_data = {
            "email": registered_user["credentials"]["email"],
            "password": registered_user["credentials"]["password"]
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/login", json=login_data)
        
        # Status assertion
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Data assertions
        data = response.json()
        assert "access_token" in data
        assert "token_type" in data
        assert data["token_type"] == "bearer"
        assert "user" in data
        assert data["user"]["email"] == login_data["email"]
        
        print(f"✓ Successfully logged in user: {login_data['email']}")
    
    def test_login_invalid_password(self, api_client, registered_user):
        """Test login with wrong password returns 401"""
        login_data = {
            "email": registered_user["credentials"]["email"],
            "password": "WrongPassword123!"
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/login", json=login_data)
        
        # Should fail with 401
        assert response.status_code == 401, f"Expected 401 for wrong password, got {response.status_code}"
        
        data = response.json()
        assert "detail" in data
        
        print(f"✓ Correctly rejected invalid password")
    
    def test_login_nonexistent_email(self, api_client):
        """Test login with non-existent email returns 401"""
        login_data = {
            "email": "nonexistent@marlin.com",
            "password": "SomePassword123!"
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/login", json=login_data)
        
        # Should fail with 401
        assert response.status_code == 401, f"Expected 401 for non-existent email, got {response.status_code}"
        
        print(f"✓ Correctly rejected non-existent email")


class TestAuthMe:
    """Tests for GET /api/auth/me"""
    
    def test_get_me_with_valid_token(self, api_client, registered_user, auth_headers):
        """Test getting current user with valid JWT token"""
        response = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        
        # Status assertion
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Data assertions
        data = response.json()
        assert "id" in data
        assert "email" in data
        assert "name" in data
        assert data["email"] == registered_user["credentials"]["email"]
        assert data["name"] == registered_user["credentials"]["name"]
        
        print(f"✓ Successfully retrieved current user info")
    
    def test_get_me_without_token(self, api_client):
        """Test getting current user without token returns 403"""
        response = api_client.get(f"{BASE_URL}/api/auth/me")
        
        # Should fail with 401 or 403 (no credentials)
        assert response.status_code in [401, 403], f"Expected 401/403 without token, got {response.status_code}"
        
        print(f"✓ Correctly rejected request without token")
    
    def test_get_me_with_invalid_token(self, api_client):
        """Test getting current user with invalid token returns 401"""
        invalid_headers = {"Authorization": "Bearer invalid_token_12345"}
        
        response = api_client.get(f"{BASE_URL}/api/auth/me", headers=invalid_headers)
        
        # Should fail with 401
        assert response.status_code == 401, f"Expected 401 for invalid token, got {response.status_code}"
        
        print(f"✓ Correctly rejected invalid token")
    
    def test_get_me_with_malformed_token(self, api_client):
        """Test getting current user with malformed Authorization header"""
        malformed_headers = {"Authorization": "NotBearer sometoken"}
        
        response = api_client.get(f"{BASE_URL}/api/auth/me", headers=malformed_headers)
        
        # Should fail with 401 or 403
        assert response.status_code in [401, 403], f"Expected 401/403 for malformed header, got {response.status_code}"
        
        print(f"✓ Correctly rejected malformed Authorization header")
