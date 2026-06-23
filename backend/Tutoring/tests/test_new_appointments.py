import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from datetime import datetime
from Tutoring.models import Appointments, Courses

@pytest.mark.django_db
def test_create_appointment(client, test_students, test_tutors, test_courses):
    """Test creating an appointment with valid data"""

    api_client = APIClient()

    # Select test data from fixtures
    student = test_students[0]  # First student
    tutor = test_tutors[0]  # First tutor
    course = test_courses[0]  # First course

    user = student.auth_user  # Get the student's associated user
    api_client.force_authenticate(user=user)  # Authenticate as student

    # Define valid appointment data
    appointment_data = {
        "tutorID": tutor.uid,
        "courseID": course.courseid,
        "apDate": datetime.today().strftime("%Y-%m-%d"),
        "start": "2025-02-18T10:00:00.000",
        "end": "2025-02-18T10:30:00.000",
        "status": "Scheduled"
    }

    url = reverse("create_appointment")  # Ensure this matches your `path()` name
    response = api_client.post(url, appointment_data, format="json")

    # Check if the appointment was created successfully
    assert response.status_code == 201
    assert "success" in response.data

    # Verify that the appointment exists in the database
    assert Appointments.objects.filter(studentid=student, tutorid=tutor, courseid=course).exists()
