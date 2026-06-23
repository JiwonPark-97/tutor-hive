from asyncio import events
from datetime import datetime, timedelta
from django.forms import ValidationError
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import PermissionDenied
from .models import AuthGroup, AuthUser, AuthUserGroups, User, Appointments, Students, Tutors, Admins, Courses, Feedback, Tutorcourses, Tutoravailability, Studentcourses, Tutorapptavailability
from django.contrib.auth import authenticate, login
from django.shortcuts import redirect
from rest_framework import status
from django.contrib.auth import logout
from django.contrib.auth.decorators import login_required
from rest_framework.permissions import AllowAny
from django.db.models import Count
import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json

DAY_MAPPING = {
    "Sun": 0,
    "Mon": 1,
    "Tue": 2,
    "Wed": 3,
    "Thur": 4,
    "Fri": 5,
    "Sat": 6,
}

DAY_MAPPING_REVERSE = {
    0: "Sun",
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thur",
    5: "Fri",
    6: "Sat",
}

def is_student(user):
    return user.groups.filter(name="Student").exists()

def is_tutor(user):
    return user.groups.filter(name="Tutor").exists()

def is_supervisor(user):
    return user.is_superuser

def parse_time(time_string):
    try:
        # Remove the 'Z' and convert to datetime
        time_string = time_string.replace('“', '"').replace('”', '"')  # Replace curly quotes if any
        time_string = time_string.rstrip('Z')  # Remove the 'Z' at the end

        # If the string includes milliseconds, strip them out, or just use the time without milliseconds
        time_obj = datetime.strptime(time_string, "%H:%M:%S.%f" if '.' in time_string else "%H:%M:%S").time()
        return time_obj
    except Exception as e:
        print(f"Error parsing time: {e}")
        return None
    
@api_view(['GET', 'PUT'])
@login_required
@permission_classes([IsAuthenticated])
def get_courses(request):
    '''
    Gets the courses for the corresponding user.
    If the user is a student, gets all courses, and marks whether 
    the student is currently enrolled in the course.
    If the user is a tutor, gets all courses, and marks whether 
    the tutor is able to tutor the course.
    If the user is an admin, gets all courses.
    '''
    auth_user = request.user
    print(auth_user)
    if is_supervisor(auth_user):
        return get_admin_courses()
    elif is_tutor(auth_user):
        return get_tutor_courses(auth_user)
    else:
        return get_student_courses()

def get_tutor_courses(auth_user):
    '''
    auth_user must be a tutor.
    Gets all courses, and marks whether 
    the tutor is able to tutor the course.
    '''
    tutor = Tutors.objects.get(auth_user=auth_user.id)
    tutor_courses = Tutorcourses.objects.filter(tutorid=tutor.uid)
    course_ids = tutor_courses.values_list('courseid', flat=True)
    courses = Courses.objects.filter(courseid__in=course_ids)
    tutor_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "tutors": "Y",
        }
        for course in courses
    ]

    other_courses = Courses.objects.exclude(courseid__in=tutor_courses.values_list('courseid', flat=True))
    other_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "tutors": "N",
        }
        for course in other_courses
    ]
    returning = tutor_courses_list + other_courses_list
    print(returning)
    return Response({
        "content": returning,
    }, status=status.HTTP_200_OK)

def get_admin_courses():
    '''
    auth_user must be an admin.
    Gets all courses.
    '''
    courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
        }
        for course in Courses.objects.all()
    ]

    print(courses_list)
    return Response({
        "content": courses_list,
    }, status=status.HTTP_200_OK)

def get_student_courses(auth_user):
    '''
    auth_user must be a student.
    Gets all courses, and marks whether 
    the student is currently taking the course.
    '''
    student = Students.objects.get(auth_user=auth_user.id)
    student_courses = Studentcourses.objects.filter(studentid=student.uid)
    course_ids = student_courses.values_list('courseid', flat=True)
    courses = Courses.objects.filter(courseid__in=course_ids)
    student_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "enrolled": "Y",
        }
        for course in courses
    ]

    other_courses = Courses.objects.exclude(courseid__in=student_courses.values_list('courseid', flat=True))
    other_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "enrolled": "N",
        }
        for course in other_courses
    ]
    returning = student_courses_list + other_courses_list
    print(returning)
    return Response({
        "content": returning,
    }, status=status.HTTP_200_OK)

@api_view(['GET', 'PUT'])
@login_required
@permission_classes([IsAuthenticated])
def add_course(request, course_name):
    '''
    Adds the course to the student or tutor.
    If the user is a student, adds the class as one the 
    student is taking.
    If the user is a tutor, adds the class as one the 
    tutor can tutor.
    '''
    auth_user = request.user
    if is_student(auth_user):
        return student_add_course(course_name, auth_user)
    elif is_tutor:
        return tutor_add_course(course_name, auth_user)
    else:
        return Response(status=status.HTTP_204_NO_CONTENT)

def student_add_course(course_name, auth_user):
    '''
    Adds the class as one the 
    student is taking.
    '''
    print(course_name)
    student = Students.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Studentcourses.objects.create(courseid=course, studentid=student)
    return Response(status=status.HTTP_200_OK)

def tutor_add_course(course_name, auth_user):
    '''
    Adds the class as one the 
    tutor can tutor.
    '''
    print(course_name)
    tutor = Tutors.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Tutorcourses.objects.create(courseid=course, tutorid=tutor)
    return Response(status=status.HTTP_200_OK)

@api_view(['POST'])
@login_required
@permission_classes([IsAuthenticated])
def admin_add_course(request):
    abbreviation = request.data.get('abbr')
    num = request.data.get('number')
    name = request.data.get('name')

    print(request.data)
    
    Courses.objects.create(abbr=abbreviation, coursenum=num, coursename=name)
    return Response(status=status.HTTP_200_OK)

@api_view(['GET', 'PUT'])
@login_required
@permission_classes([IsAuthenticated])
def remove_course(request, course_name):
    '''
    Removes the course on behalf of the user.
    If the user is a student, removes the class from one the 
    student is taking.
    If the user is a tutor, removes the class from one the 
    tutor can tutor.
    If the user is an admin, removes the class from all students 
    and tutors and from the possible courses.
    '''
    auth_user = request.user
    if is_supervisor(auth_user):
        return admin_remove_course(course_name)
    elif is_tutor(auth_user):
        return tutor_remove_course(course_name, auth_user)
    else:
        return student_remove_course(course_name, auth_user)

def student_remove_course(course_name, auth_user):
    '''
    Removes the class from one the 
    student is taking.
    '''
    student = Students.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Studentcourses.objects.filter(courseid=course.courseid, studentid=student.uid).delete()
    return Response(status=status.HTTP_200_OK)

def tutor_remove_course(course_name, auth_user):
    '''
    Removes the class from one the 
    tutor can tutor.
    '''
    tutor = Tutors.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Tutorcourses.objects.filter(courseid=course.courseid, tutorid=tutor.uid).delete()
    return Response(status=status.HTTP_200_OK)

def admin_remove_course(course_name):
    '''
    Removes the class from all students 
    and tutors and from the possible courses.
    '''
    print(course_name)
    course = Courses.objects.get(coursename=course_name)
    Tutorcourses.objects.filter(courseid=course.courseid).delete()
    Studentcourses.objects.filter(courseid=course.courseid).delete()
    Courses.objects.get(coursename=course_name).delete()
    return Response(status=status.HTTP_200_OK)


@api_view(['GET', 'PUT'])
@login_required
@permission_classes([IsAuthenticated])
def get_tutor_availability(request):
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user = User.objects.get(id=request.user.id)
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
        
    user_role = request.session.get('user_role', 'Student')
    
    tutor = Tutors.objects.get(auth_user=request.user.id)
    if request.method == 'PUT':
        new_schedule = request.data
        print(new_schedule)
        for schedule in new_schedule:
            print(schedule)
            print(DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None))
            try:
                # Try to convert schedule["id"] to an integer
                schedule_id = int(schedule["id"])
                print("in if")  # Successfully parsed as int
                # Proceed with checking if the Tutorapptavailability exists
                if Tutorapptavailability.objects(avid=schedule_id).exists():
                    time = Tutorapptavailability.objects.filter(
                        avid=schedule_id, 
                        tutorid=tutor.uid, 
                        datofweek=DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None),
                        starttime=parse_time(schedule["startTime"]), 
                        endtime=parse_time(schedule["endTime"])
                    )
                    if time:
                        continue
                    else:
                        if(DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0]) is None):
                            continue
                        existing_time_object = Tutorapptavailability.objects.get(avid=schedule_id)
                        existing_time_object.tutorid=tutor
                        existing_time_object.datofweek=DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None)
                        existing_time_object.starttime=parse_time(schedule["startTime"])
                        existing_time_object.endtime=parse_time(schedule["endTime"])
                        existing_time_object.save()
                        print("added")
            except ValueError:
                # If it's not parsable to int, it will go here
                print("in else")
                new_time = Tutorapptavailability(
                    tutorid=tutor, 
                    datofweek=DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None),
                    starttime=parse_time(schedule["startTime"]), 
                    endtime=parse_time(schedule["endTime"])
                )
                new_time.save()
                print("added")
        return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin}, status=status.HTTP_200_OK)

    tutor_availabilities = tutor.tutorapptavailability_set.all()
    availabilities = []
    for availability in tutor_availabilities:
        day_of_week = DAY_MAPPING.get(availability.datofweek, None)
        start_time = availability.starttime.strftime('%H:%M:%S')
        end_time = availability.endtime.strftime('%H:%M:%S')
        
        availabilities.append({
                "id": availability.avid,
                "daysOfWeek": [day_of_week],
                "startTime": start_time,
                "endTime": end_time,
                "startRecur": "2025-01-06",
                "endRecur": "2025-04-30",
                "location": "TBD-ZOOM",
            })
        print(availabilities)
    return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin, "availibilities": availabilities}, status=status.HTTP_200_OK)

# Helper function to convert the JavaScript date string into a Django-compatible time format
def convert_to_time(js_date_str):
    # Strip the 'Z' and convert the string into a datetime object
    js_date_str = js_date_str.rstrip('Z')
    # Parse the datetime string into a datetime object
    dt_obj = datetime.strptime(js_date_str, "%Y-%m-%dT%H:%M:%S.%f")
    # Return the time part (HH:MM:SS)
    return dt_obj.time()



@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def tutor_courses(request):
    '''
     USED BY TUTOR CALENDAR PAGE
    '''
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user = User.objects.get(id=request.user.id)
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    user_role = request.session.get('user_role', 'Student')
    
    print(request.user.id)
    student = Students.objects.get(auth_user=request.user.id)
    print(student)
    student_courses = Studentcourses.objects.filter(studentid=student.uid)
    course_list = []
    for sc in student_courses:
        course = Courses.objects.get(courseid=sc.courseid.courseid)
        course_list.append(course.coursename)
    if request.GET.get('coursename') is not None:
        requested_courses = request.GET.get('coursename')
        print("requested_courses:",requested_courses)
        availibilities = get_tutor_availabilities(requested_courses, request.user.id)
        print(availibilities)
        return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin,"courses": course_list, "availibilities": availibilities}, status=status.HTTP_200_OK)
    return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin,"courses": course_list}, status=status.HTTP_200_OK)
    
def substring_comes_after(string, sub1, sub2):
  index1 = string.find(sub1)
  index2 = string.find(sub2)
  if index1 == -1 or index2 == -1:
    return False
  return index1 < index2

def string_contains_special_character(string):
    return "!" in string or "@" in string or "#" in string or "$" in string or "%" in string or "^" in string or "&" in string or "*" in string or "(" in string or ")" in string

def send_confirmation_email(receiver_email, subject, body):
    sender_email = os.getenv("EMAIL_HOST_USER")
    password = os.getenv("EMAIL_HOST_PASSWORD")
    smtp_host = os.getenv("EMAIL_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("EMAIL_PORT", "587"))

    if not sender_email or not password:
        print("Email is not configured. Skipping confirmation email.")
        return

    # Create the email
    message = MIMEMultipart()
    message["From"] = sender_email
    message["To"] = receiver_email
    message["Subject"] = subject
    message.attach(MIMEText(body, "html"))

    # Send the email
    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()  # Upgrade connection to secure
            server.login(sender_email, password)  # Log in to your email account
            server.send_message(message)  # Send the email
            print("Email sent successfully!")
    except Exception as e:
        print(f"Error: {e}")

@api_view(['POST'])
@permission_classes([AllowAny])
def confirm_email(request, username):
    '''
    Confirms the user with the given username, allowing them permission 
    to login to the system.
    '''
    print("Username: " + username)
    try:
        auth_user = AuthUser.objects.get(username=username)
        auth_user.is_active = 1  # Set is_active to True (1 would be incorrect here)
        auth_user.save()  # Don't forget to save the changes
        return Response(status=status.HTTP_201_CREATED)
    except:
        # Handle the case where the user does not exist
        print("Error updating.")
        return Response(status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([AllowAny])
def signup(request):
    '''
    Signs the user up with the corresponding username, password, email, first name, last name, 
    and student id. The email and username must both be unique.
    '''
    username = request.data.get('username')
    password = request.data.get('password')
    email = request.data.get('email')
    first_name = request.data.get('first_name')
    last_name = request.data.get('last_name')
    student_id = request.data.get('student_id')

    # Validate inputs
    if not username or not password or not email or not first_name or not last_name or not student_id:
        return Response({'message': "All fields are required."}, status=status.HTTP_200_OK)
    
    if len(username) < 6:
        return Response({'message': "Username must have at least six characters."}, status=status.HTTP_200_OK)
    
    if " " in username:
        return Response({'message': "Username cannot contain spaces."}, status=status.HTTP_200_OK)

    if User.objects.filter(username=username).exists():
        return Response({'message': "Username is already taken."}, status=status.HTTP_200_OK)
    
    if not student_id.isnumeric():
        return Response({'message': "Student ID must be a number."}, status=status.HTTP_200_OK)

    if Students.objects.filter(uid=student_id).exists():
        return Response({'message': "Student ID is already registered."}, status=status.HTTP_200_OK)

    if not substring_comes_after(email, "@", "."):
        return Response({'message': "Valid email required."}, status=status.HTTP_200_OK)

    if User.objects.filter(email=email).exists():
        return Response({'message': "Email is already registered."}, status=status.HTTP_200_OK)
    
    if len(password) < 6:
        return Response({'message': "Password must have at least six characters."}, status=status.HTTP_200_OK)
    
    if not any(char.islower() for char in password):
        return Response({'message': "Password must contain at least one lowercase character."}, status=status.HTTP_200_OK)
    
    if not any(char.isupper() for char in password):
        return Response({'message': "Password must contain at least one uppercase character."}, status=status.HTTP_200_OK)
    
    if not any(char.isdigit() for char in password):
        return Response({'message': "Password must contain at least one number."}, status=status.HTTP_200_OK)
    
    if not string_contains_special_character(password):
        return Response({'message': "Password must contain at least one special character."}, status=status.HTTP_200_OK)

    # Create the user
    try:
        confirmation_link = f"http://localhost:3000/confirmemail/{username}"
        body = f"""
<html>
<body>
    <p>Dear {first_name} {last_name},</p>
    <p>Thank you for signing up for TutorHive! Please click the link below to confirm your email address and go to the sign-in page:</p>
    <a href="{confirmation_link}">Confirm Your Email</a>
    <br>
    <p>Best regards,<br>TutorHive</p>
</body>
</html>
"""
        send_confirmation_email(email, "TutorHive Email Confirmation", body)
        return Response({'message': 'User created successfully'}, status=status.HTTP_201_CREATED)
    except:
        return Response({'message': 'Error occurred'}, status=status.HTTP_200_OK)

@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def set_role(request):
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    potential_role = None
    
    if request.method == "POST":
        request.session['user_role'] = request.data.get("role", "")
        if is_supervisor(user) and is_tutor(user):
            is_tutor_admin = True
            if request.session['user_role'] == 'Tutor':
                potential_role = "Admin"
            else:
                is_admin = True
                potential_role = "Tutor"
        elif is_tutor(user) and is_student(user):
            is_student_tutor = True
            if request.session['user_role'] == 'Tutor':
                potential_role = "Student"
            else:
                potential_role = "Tutor"
        return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role": request.session['user_role'], "is_admin": is_admin, "is_tutor_admin":is_tutor_admin, "potential_role":potential_role}, status=status.HTTP_200_OK)
            
    if is_supervisor(user) and is_tutor(user):
        request.session['user_role'] = 'Admin'
        is_tutor_admin = True
        is_admin = True
        session = False
        potential_role = "Tutor"
    elif is_tutor(user) and is_student(user):
        is_student_tutor = True
        request.session['user_role'] = 'Student'
        session = True
        potential_role = "Tutor"
    elif is_supervisor(user):
        request.session['user_role'] = 'Admin'
        is_admin = True
        session = False
    elif is_student(user):
        request.session['user_role'] = 'Student'
        session = True
    elif is_tutor(user):
        request.session['user_role'] = 'Tutor'
        session = False
    return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role": request.session['user_role'], "is_admin": is_admin, "is_tutor_admin":is_tutor_admin, "potential_role":potential_role}, status=status.HTTP_200_OK)

    

@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def dashboard(request):
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
    
    user_role = request.session.get('user_role', 'Student')
    print("dashboard:", user_role)
    if user_role == "Student":
        session = True
        dashboard_content = get_student_appointments(request.user.id)
        print(dashboard_content)
        print("student")
    elif user_role == "Tutor":
        session = False
        dashboard_content = get_tutor_appointments(request.user.id)
        print("tutor")
    elif user_role == "Admin":
        is_admin = True
        print("admin")
        return admin_dashboard(request)
    return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "content": dashboard_content, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin}, status=status.HTTP_200_OK)
    
def admin_dashboard(request):
    """Admin Dashboard: High-level overview of data"""

    print("admin_dashboard CALLED")
    print(f"Received request at: {request.path}")

    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False

    # Determine user roles
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    # Get current role
    user_role = request.session.get('user_role', 'Admin')

# Get current date
    today = datetime.today().date()
    start_of_week = today - timedelta(days=today.weekday())  # Start of the current week (Monday)
    start_of_month = today.replace(day=1)  # First day of the month

    # 📌 Appointments Data
    appointments_today = Appointments.objects.filter(apdate=today).count()
    unique_students_today = Appointments.objects.filter(apdate=today).values("studentid").distinct().count()

    appointments_week = Appointments.objects.filter(apdate__gte=start_of_week).count()
    unique_students_week = Appointments.objects.filter(apdate__gte=start_of_week).values("studentid").distinct().count()

    appointments_month = Appointments.objects.filter(apdate__gte=start_of_month).count()
    unique_students_month = Appointments.objects.filter(apdate__gte=start_of_month).values("studentid").distinct().count()

    top_courses = (
        Appointments.objects.values("courseid__coursename")
        .annotate(count=Count("courseid"))
        .order_by("-count")[:3]
    )

    formatted_courses = [{"name": c["courseid__coursename"], "count": c["count"]} for c in top_courses]

    top_tutors = (
        Appointments.objects.values("tutorid__firstname", "tutorid__lastname")
        .annotate(count=Count("tutorid"))
        .order_by("-count")[:3]
    )

    formatted_tutors = [{"name": f"{t['tutorid__firstname']} {t['tutorid__lastname']}", "count": t["count"]} for t in top_tutors]

    dashboard_content = {
        "appointments_today": {"count": appointments_today, "unique_students": unique_students_today},
        "appointments_week": {"count": appointments_week, "unique_students": unique_students_week},
        "appointments_month": {"count": appointments_month, "unique_students": unique_students_month},
        "top_courses": formatted_courses,
        "top_tutors": formatted_tutors,
    }

    return Response({
        "user_firstName": user.first_name,
        "is_student_tutor": is_student_tutor,
        "session": session,
        "content": dashboard_content,
        "user_role": "Admin",
        "is_admin": True,
        "is_tutor_admin": is_tutor_admin
    }, status=200)

def admin_appointments(request):
    """Admin Appointments: Return detailed appointment data"""
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False

    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    user_role = request.session.get('user_role', 'Admin')

    # Fetch all appointments
    appointments = Appointments.objects.all()
    appointments_list = [
        {
            "id": appointment.apid,
            "course": f"{appointment.courseid.coursename}",
            "student": f"{appointment.studentid.firstname} {appointment.studentid.lastname}",
            "tutor": f"{appointment.tutorid.firstname} {appointment.tutorid.lastname}",
            "start": datetime.combine(appointment.apdate, appointment.starttime).strftime('%Y-%m-%dT%H:%M:%S'),
            "end": datetime.combine(appointment.apdate, appointment.endtime).strftime('%Y-%m-%dT%H:%M:%S'),
            "status": appointment.status  # completed, cancelled, no-show
        }
        for appointment in appointments
    ]

    return Response({
        "user_firstName": user.first_name,
        "is_student_tutor": is_student_tutor,
        "session": session,
        "content": appointments_list,
        "user_role": user_role,
        "is_admin": True,
        "is_tutor_admin": is_tutor_admin
    }, status=status.HTTP_200_OK)

@api_view(['GET'])
@login_required
@permission_classes([IsAuthenticated])
def admin_tutors(request):
    """
    Returns a list of tutors with their names, courses, and appointment counts (daily, weekly, monthly).
    Only accessible to admin users.
    """
    print("admin_tutors API was called")

    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False

    # Determine user roles
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    # Get current role
    user_role = request.session.get('user_role', 'Admin')

    print(f"User: {request.user}, is_superuser: {request.user.is_superuser}")

    # Ensure only admins can access
    if not request.user.is_superuser:  
        return Response({"error": "Unauthorized"}, status=403)

    tutors = Tutors.objects.all()

    tutor_data = []

    today = datetime.today().date()
    start_of_week = today - timedelta(days=today.weekday())  # Start of the current week (Monday)
    start_of_month = today.replace(day=1)  # First day of the month

    for tutor in tutors:
        # Count appointments per tutor for different timeframes
        daily_count = Appointments.objects.filter(tutorid=tutor.uid, apdate=today).count()
        weekly_count = Appointments.objects.filter(tutorid=tutor.uid, apdate__gte=start_of_week).count()
        monthly_count = Appointments.objects.filter(tutorid=tutor.uid, apdate__gte=start_of_month).count()

        tutor_data.append({
            "id": tutor.uid,
            "name": f"{tutor.firstname or ''} {tutor.lastname or ''}".strip(),
            "appointments_today": daily_count,
            "appointments_week": weekly_count,
            "appointments_month": monthly_count,
        })

    return Response({
        "user_firstName": user.first_name,
        "is_student_tutor": is_student_tutor,
        "session": session,
        "content": tutor_data,
        "user_role": user_role,
        "is_admin": is_admin,
        "is_tutor_admin": is_tutor_admin
    }, status=200)


def admin_users(request):
    """Admin Appointments: Return detailed appointment data"""
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False

    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    user_role = request.session.get('user_role', 'Admin')

    # Fetch all appointments
    admins = Admins.objects.all()
    admins_list = [
        {
            "id": f"{admin.uid}",
            "name": f"{admin.firstname} {admin.lastname}",
            "username": f"{admin.auth_user.username}",
            "email": f"{admin.auth_user.email}",
            "role": "Admin"
        }
        for admin in admins
    ]

    admins_uids = Admins.objects.values_list('uid', flat=True)
    tutors = Tutors.objects.exclude(uid__in=admins_uids)

    tutors_list = [
        {
            "id": f"{tutor.uid}",
            "name": f"{tutor.firstname} {tutor.lastname}",
            "username": f"{tutor.auth_user.username}",
            "email": f"{tutor.auth_user.email}",
            "role": "Tutor"
        }
        for tutor in tutors
    ]

    all_uids = list(admins_uids) + list(Tutors.objects.values_list('uid', flat=True))
    students = Students.objects.exclude(uid__in=all_uids)

    students_list = [
        {
            "id": f"{student.uid}",
            "name": f"{student.firstname} {student.lastname}",
            "username": f"{student.auth_user.username}",
            "email": f"{student.auth_user.email}",
            "role": "Student"
        }
        for student in students
    ]

    return Response({
        "user_firstName": user.first_name,
        "is_student_tutor": is_student_tutor,
        "session": session,
        "content": students_list + tutors_list + admins_list,
        "user_role": user_role,
        "is_admin": True,
        "is_tutor_admin": is_tutor_admin
    }, status=status.HTTP_200_OK)

@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def admin_courses(request):
    """Admin Courses: Return course analytics data"""
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False

    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    user_role = request.session.get('user_role', 'Admin')

    # Fetch course statistics
    course_data = Appointments.objects.values("courseid__coursename") \
        .annotate(total_appointments=Count("courseid"),
                  unique_students=Count("studentid", distinct=True)) \
        .order_by("-total_appointments")

    return Response({
        "user_firstName": user.first_name,
        "is_student_tutor": is_student_tutor,
        "session": session,
        "content": list(course_data),
        "user_role": user_role,
        "is_admin": True,
        "is_tutor_admin": is_tutor_admin
    }, status=status.HTTP_200_OK)


@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def role(request):
    user = request.user
    user_firstName = user.first_name
    is_student_tutor = False
    is_tutor_admin = False
    session = False
    is_admin = False
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
        
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if request.method == "POST":
        user_role = request.data.get("role", "")
        print(user_role)
        request.session['user_role'] = user_role
        if user_role == "Student":
            session = True
        elif user_role == "Tutor":
            session = False
        elif user_role == "Admin":
            is_admin = True
    user_role = request.session.get("user_role", "Student")
    return Response({"user_firstName": user_firstName, "is_student_tutor": is_student_tutor, "session": session, "is_admin":is_admin, "is_tutor_admin":is_tutor_admin}, status=status.HTTP_200_OK)
 
@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def my_appointment(request):
    user = request.user
    user_firstName = user.first_name
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
        print("is a tutor and an admin")
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
    
    # if request.method == "POST":
    #     user_role = request.data.get("role", "")
    #     print(user_role)
    #     request.session['user_role'] = user_role
    #     if user_role == "Student":
    #         session = True
    #     else:
    #         session = False
    #         tutor_appointments = get_tutor_appointments(user_firstName)
    #         return Response({"user_firstName": user_firstName, "is_student_tutor": is_student_tutor, "session": session, "appointments": tutor_appointments}, status=status.HTTP_200_OK)

    user_role = request.session.get('user_role', 'Student')  # default to Student if not set
    print("here")
    if user_role == "Student":
        session = True
        student_appointments = get_student_appointments(request.user.id)
        print("student")
    elif user_role == "Tutor":
        session = False
        tutor_appointments = get_tutor_appointments(request.user.id)
        print("tutor")
    elif user_role == "Admin":
        is_admin = True
        print("admin")
        return admin_appointments(request)
    
    return Response({"user_firstName": user_firstName, "is_student_tutor": is_student_tutor, "session": session, "appointments": student_appointments if user_role == "Student" else tutor_appointments, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin}, status=status.HTTP_200_OK)


@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def users(request):
    user_role = request.session.get('user_role', 'Student')  # default to Student if not set
    if user_role == "Admin":
        return admin_users(request)
    
    return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def change_user_role(request, username, oldrole, newrole):
    '''
    Checks that the user is an admin; if the are, changes the user with the 
    given username to the newrole, removing their oldrole.
    '''
    user_role = request.session.get('user_role', 'Student')  # default to Student if not set
    if user_role == "Admin":
        return admin_change_user_role(username, oldrole, newrole)
    
    return Response(status=status.HTTP_204_NO_CONTENT)

def admin_change_user_role(username, oldrole, newrole):
    '''
    Changes the user with the given username to the newrole, removing their oldrole.
    '''
    auth_user = AuthUser.objects.get(username=username)
    u_id = 0

    if oldrole == "Admin":
        u_id = Admins.objects.get(auth_user_id=auth_user).uid
        auth_user.is_superuser=False
        Admins.objects.filter(auth_user_id=auth_user).delete()
    elif oldrole =="Tutor":
        u_id = Tutors.objects.get(auth_user_id=auth_user).uid
        Tutors.objects.filter(auth_user_id=auth_user).delete()
    else: # oldrole == "Student"
        u_id = Students.objects.get(auth_user_id=auth_user).uid
        Students.objects.filter(auth_user_id=auth_user).delete()

    if newrole == "Admin":
        Admins.objects.create(uid=u_id, firstname=auth_user.first_name, lastname=auth_user.last_name, auth_user_id=auth_user.id)
        auth_user.is_superuser=True
        auth_user.save()
    elif newrole =="Tutor":
        Tutors.objects.create(uid=u_id, firstname=auth_user.first_name, lastname=auth_user.last_name, auth_user_id=auth_user.id)
    elif newrole == "Student":
        Students.objects.create(uid=u_id, firstname=auth_user.first_name, lastname=auth_user.last_name, auth_user_id=auth_user.id)

    return Response(status=status.HTTP_200_OK)


def get_student_appointments(user):
    student_object = Students.objects.get(auth_user=user)
    appointments = Appointments.objects.filter(studentid=student_object)
    return [
        {
            "title": f"{appointment.courseid.coursename} with {appointment.tutorid.firstname} {appointment.tutorid.lastname}",
            "start": datetime.combine(appointment.apdate, appointment.starttime).strftime('%Y-%m-%dT%H:%M:%S'),
            "end": datetime.combine(appointment.apdate, appointment.endtime).strftime('%Y-%m-%dT%H:%M:%S'),
            "location": "TBD-ZOOM",
            "url": f"/appointments/{appointment.apid}/",
        }
        for appointment in appointments if appointment.status != "Cancelled"
    ]

def get_tutor_appointments(user):
    tutor_object = Tutors.objects.get(auth_user=user)
    appointments = Appointments.objects.filter(tutorid=tutor_object)
    return [
        {
            "id": appointment.apid,
            "title": f"{appointment.courseid.coursename} with {appointment.studentid.firstname + appointment.studentid.lastname}",
            "start": datetime.combine(appointment.apdate, appointment.starttime).strftime('%Y-%m-%dT%H:%M:%S'),
            "end": datetime.combine(appointment.apdate, appointment.endtime).strftime('%Y-%m-%dT%H:%M:%S'),
            "location": "TBD-ZOOM",
            "url": f"/appointments/{appointment.apid}/",
        }
        for appointment in appointments if appointment.status != "Cancelled"
    ]
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def single_appointment(request, aptid):
    print(aptid)
    appointment = get_object_or_404(Appointments, apid=aptid)
    user = request.user
    user_firstName = user.first_name
    
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user_role = request.session.get('user_role', 'Student')
    user = User.objects.get(id=request.user.id)
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
    
    if is_tutor(user) or is_student(user):
        if request.session['user_role'] == "Student":
            student_object = Students.objects.get(auth_user_id=user.id)
            if not (appointment.studentid.uid == student_object.uid):
                raise PermissionDenied
        else:
            tutor_object = Tutors.objects.get(auth_user_id=user.id)
            if not (appointment.tutorid.uid == tutor_object.uid):
                raise PermissionDenied
    
    return Response({
        "user_firstName": user_firstName,"is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin,
        "appointment": {
            "id": appointment.apid,
            "status": appointment.status,
            "course": appointment.courseid.coursename,
            "date": appointment.apdate,
            "title": f"{appointment.courseid.coursename} with {appointment.studentid.firstname + appointment.studentid.lastname if appointment.studentid else appointment.tutorid.firstname + appointment.tutorid.lastname}",
            "start": appointment.starttime,
            "end": appointment.endtime,
            "tutor": appointment.tutorid.firstname+ " " + appointment.tutorid.lastname,
            "location": "TBD-ZOOM",
            "url": f"/appointments/{appointment.apid}/",
        }
    }, status=status.HTTP_200_OK
)
    
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_appointment(request, aptid):
    appointment = get_object_or_404(Appointments, apid=aptid)
    student = uid=appointment.studentid
    user = student.auth_user
    tutor = appointment.tutorid
    tutor_user = tutor.auth_user
    appointment.status = "Cancelled"
    appointment.save()

    appointments_link = "http://localhost:3000/appointments/"
    body = f"""
<html>
<body>
    <p>Dear {user.first_name} {user.last_name},</p>
    <p>Your appointment scheduled for {appointment.apdate} at {appointment.starttime} to {appointment.endtime} with {tutor.firstname} {tutor.lastname} was successfully cancelled. Visit our website to <a href="{appointments_link}">view and edit your appointments</a>.</p>
    <br>
    <p>Best regards,<br>TutorHive</p>
</body>
</html>
"""
    send_confirmation_email(user.email, "Appointment Cancelled", body)

    body = f"""
<html>
<body>
    <p>Dear {tutor_user.first_name} {tutor_user.last_name},</p>
    <p>An appointment scheduled for {appointment.apdate} at {appointment.starttime} to {appointment.endtime} with {user.first_name} {user.last_name} was cancelled. Visit our website to <a href="{appointments_link}">view and edit your appointments</a>.</p>
    <br>
    <p>Best regards,<br>TutorHive</p>
</body>
</html>
"""
    send_confirmation_email(tutor_user.email, "Appointment Cancelled", body)

    return Response(status=status.HTTP_200_OK)
    
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def appointment(request):
    user = request.user
    user_firstName = user.first_name
    student = Students.objects.get(auth_user_id=user.id)
    is_student_tutor = is_tutor(user) and is_student(user)

    if request.method == "POST":
        tutor_id = request.data.get("tutorid")
        student_id = request.data.get("studentid", student.uid)
        course_id = request.data.get("courseid", "")
        ap_date = request.data.get("apdate", "")
        start_time = request.data.get("starttime", "")
        end_time = request.data.get("endtime", "")
        status = 'Scheduled'

        tutor = Tutors.objects.get(uid=tutor_id)
        course = Courses.objects.get(courseid=course_id)
        appointment = Appointments.objects.create(
            tutorid=tutor,
            studentid=student,
            courseid=course,
            apdate=ap_date,
            starttime=start_time,
            endtime=end_time,
            status=status
        )
        return Response({"message": "Appointment created successfully.", "appointment": appointment.id})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def view_feedback(request):
    feedback_list = Feedback.objects.filter(writerid=request.user.id)
    return Response({"feedback_list": [{"id": f.id, "content": f.content} for f in feedback_list]})

@api_view(['POST'])
def login_form(request):
    next_url = request.data.get("next", "/appointments/")
    username = request.data.get("username", "")
    password = request.data.get("password", "")
    
    user = authenticate(username=username, password=password)
    if user is None:
        return Response({"error": "Username and password do not match"}, status=status.HTTP_400_BAD_REQUEST)
    
    login(request, user)
    print(f"User {request.user.username} logged in successfully")
    if not request.session.get('user_role'):
        if(is_supervisor(user)):
            request.session['user_role'] = 'Admin'
            print("user is admin")
        else:
            request.session['user_role'] = 'Student'  # Default role if not set
    return redirect(next_url) if next_url else Response({"message": "Logged in successfully", "role": request.session.get('user_role')}, status=status.HTTP_200_OK)

@api_view(['POST'])
def logout_form(request):
    if 'user_role' in request.session:
        del request.session['user_role']
    logout(request)
    return Response({"message": "Logged out successfully"}, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
@login_required
def profile(request):
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    is_student_tutor = is_student(request.user) and is_tutor(request.user)
    is_tutor_admin = is_tutor(request.user) and is_supervisor(request.user)
    is_admin = is_supervisor(request.user)
    session_role = request.session.get('user_role', 'Student')  # Default to 'Student'
    print("profile:",session_role)
    session = session_role == "Student"
    
    return Response({
        "user_first_name": user.first_name,
        "is_student_tutor": is_student_tutor,
        "session": session,
        "user_role": session_role,
        "is_tutor_admin": is_tutor_admin,
        "is_admin":is_admin
    }, status=status.HTTP_200_OK)
