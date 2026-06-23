import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

User = get_user_model()

@pytest.mark.django_db
def test_login(client, test_users):
    """Test if user can obtain access and refresh tokens"""
    # user = User.objects.create_user(username="testuser", password="testpass")
    url = reverse("token_obtain_pair")  # This should match your URL name in `urls.py`

    response = client.post(url, {"username": "user1", "password": "password123"})
    print(response.status_code, response.content)

    assert response.status_code == 200
    assert "access" in response.data
    assert "refresh" in response.data

@pytest.mark.django_db
def test_user_logout_simulated(test_users):
    """Simulate logout by ensuring token is deleted on the frontend."""
    client = APIClient()
    # 1️⃣ Get JWT tokens
    url = reverse("token_obtain_pair")
    response = client.post(url, {"username": "user1", "password": "password123"})

    assert response.status_code == 200  # Ensure login is successful
    assert "access" in response.data
    assert "refresh" in response.data

    # 2️⃣ Simulate logout: Just remove token manually
    client.credentials()  # Clears Authorization header

    # 3️⃣ Ensure protected route is now inaccessible
    protected_url = reverse("profile")  # Replace with a real endpoint
    response = client.get(protected_url)

    assert response.status_code == 401  # Unauthorized

