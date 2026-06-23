from datetime import date, time
import pytest
from django.test import Client
from django.contrib.auth import get_user_model

from Tutoring.models import (
    Admins, Appointments, Avatars, Courses, Feedback, Studentcourses, Students,
    Tutorapptavailability, Tutoravailability, Tutorcourses, Tutors, AuthUser, AuthGroup, AuthUserGroups
)
User = get_user_model()

@pytest.fixture
def client():
    """Provides a Django test client for HTTP requests."""
    return Client()

@pytest.fixture
def test_groups(db):
    """Fixture to create Student and Tutor groups."""
    student_group, _ = AuthGroup.objects.get_or_create(name="Student")
    tutor_group, _ = AuthGroup.objects.get_or_create(name="Tutor")

    return {"Student": student_group, "Tutor": tutor_group}

@pytest.fixture
def test_users(db):
    """Fixture to create Django Users with different roles."""
    users = {}

    for i in range(1, 9):  # 8 users
        users[f"user{i}"] = User.objects.create_user(
            username=f"user{i}",
            password="password123",
            is_staff=(i == 8),  # User 8 is admin
            is_superuser=(i == 8)  # User 8 is superuser
        )
    
    return users

@pytest.fixture
def test_auth_users(db, test_users):
    """Fixture to create corresponding AuthUser instances."""
    auth_users = {}

    for username, user in test_users.items():
        auth_users[username] = AuthUser.objects.create(
            username=user.username,
            password=user.password,
            first_name=user.first_name,
            last_name=user.last_name,
            email=user.email,
            is_superuser=user.is_superuser,
            is_staff=user.is_staff,
            is_active=user.is_active,
            date_joined = user.date_joined,
        )
    
    return auth_users

@pytest.fixture
def test_user_groups(db, test_auth_users, test_groups):
    """Fixture to assign users to groups based on their roles."""
    
    # Users 1-4 → Students
    for i in range(1, 5):
        AuthUserGroups.objects.create(user=test_auth_users[f"user{i}"], group=test_groups["Student"])

    # Users 3 & 4 → Also Tutors
    for i in range(3, 5):
        AuthUserGroups.objects.create(user=test_auth_users[f"user{i}"], group=test_groups["Tutor"])

    # Users 7 & 8 → Tutors
    for i in range(7, 9):
        AuthUserGroups.objects.create(user=test_auth_users[f"user{i}"], group=test_groups["Tutor"])

    return test_auth_users  # Return modified users

@pytest.fixture
def test_students(db, test_auth_users):
    """Fixture to create student users."""
    students = [
        Students.objects.create(auth_user=test_auth_users[f"user{i}"], firstname=f"Student{i}", lastname=f"Last{i}")
        for i in range(1, 5)
    ]
    return students

@pytest.fixture
def test_tutors(db, test_auth_users):
    """Fixture to create tutor users."""
    tutors = [
        Tutors.objects.create(auth_user=test_auth_users[f"user{i}"], firstname=f"Tutor{i}", lastname=f"Last{i}")
        for i in [3, 4, 7, 8]
    ]
    return tutors

@pytest.fixture
def test_admins(db, test_auth_users):
    """Fixture to create admin users (user 8)."""
    admin = Admins.objects.create(auth_user=test_auth_users["user8"], firstname="Admin8", lastname="Last8")
    return [admin]

@pytest.fixture
def test_courses(db):
    """Fixture to create courses."""
    courses = [
        Courses.objects.create(courseid=i, abbr=f"CSE{i}", coursenum=100 + i, coursename=f"Course {i}")
        for i in range(1, 6)
    ]
    return courses

@pytest.fixture
def test_student_courses(db, test_students, test_courses):
    """Fixture to assign students to courses."""
    student_courses = [
        Studentcourses.objects.create(studentid=test_students[i % len(test_students)], courseid=test_courses[i % len(test_courses)])
        for i in range(5)
    ]
    return student_courses

@pytest.fixture
def test_tutor_courses(db, test_tutors, test_courses):
    """Fixture to assign tutors to courses."""
    tutor_courses = [
        Tutorcourses.objects.create(tutorid=test_tutors[i % len(test_tutors)], courseid=test_courses[i % len(test_courses)])
        for i in range(5)
    ]
    return tutor_courses

@pytest.fixture
def test_appointments(db, test_students, test_tutors, test_courses):
    """Fixture to create test appointments."""
    appointments = [
        Appointments.objects.create(
            tutorid=test_tutors[i % len(test_tutors)],
            studentid=test_students[i % len(test_students)],
            courseid=test_courses[i % len(test_courses)],
            apdate=date.today(),
            starttime=time(10 + i, 0),
            endtime=time(10 + i, 30),
            status="Scheduled"
        )
        for i in range(3)
    ]
    return appointments

@pytest.fixture
def test_feedback(db, test_appointments):
    """Fixture to create feedback."""
    feedbacks = [
        Feedback.objects.create(
            apid=appointment,
            writerid=appointment.studentid.uid,
            receiverid=appointment.tutorid.uid,
            isfromstudent=1,
            feedbacktext="Great session!"
        )
        for appointment in test_appointments
    ]
    return feedbacks

@pytest.fixture
def test_tutor_availability(db, test_tutors):
    """Fixture to create tutor availability."""
    availabilities = [
        Tutoravailability.objects.create(
            tutorid=tutor, datofweek="Mon", starttime=time(9, 0), endtime=time(12, 0)
        )
        for tutor in test_tutors
    ]
    return availabilities

@pytest.fixture
def test_tutor_appt_availability(db, test_tutors):
    """Fixture to create tutor appointment availability."""
    appt_availabilities = [
        Tutorapptavailability.objects.create(
            tutorid=tutor, datofweek="Tue", starttime=time(13, 0), endtime=time(16, 0)
        )
        for tutor in test_tutors
    ]
    return appt_availabilities

@pytest.fixture
def test_avatars(db, test_auth_users):
    """Fixture to create avatars for users."""
    avatars = [
        Avatars.objects.create(auth_user=user, avatar_id=i) for i, user in enumerate(test_auth_users.values(), start=1)
    ]
    return avatars
