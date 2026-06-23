from datetime import datetime, timedelta
import re
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .email_confirmation import send_confirmation_email
from ..models import (
    AuthUser,
    User,
    Appointments,
    Students,
    Tutors,
    Courses,
    Studentcourses,
    Tutorapptavailability,
    Locations,
)
from rest_framework import status
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .role import is_supervisor, is_tutor, is_student
from django.core.cache import cache  # Import Django's cache
from django.db.models import Q
from drf_yasg.utils import swagger_auto_schema
import hashlib  # To create unique cache keys

"""
new_appointment.py has all the views for the new_appointment page


"""

DAY_MAPPING = {
    "Sun": 0,
    "Mon": 1,
    "Tue": 2,
    "Wed": 3,
    "Thur": 4,
    "Fri": 5,
    "Sat": 6,
}


# Helper function to convert the JavaScript date string into a Django-compatible time format
def convert_to_time(js_date_str):
    # Strip the 'Z' and convert the string into a datetime object
    js_date_str = js_date_str.rstrip("Z")
    # Parse the datetime string into a datetime object
    dt_obj = datetime.strptime(js_date_str, "%Y-%m-%dT%H:%M:%S.%f")
    # Return the time part (HH:MM:SS)
    return dt_obj.time()

def is_time_in_hhmmss_format(time):
    regex = r"^([0-1]?[0-9]|2[0-3]):([0-5][0-9]):([0-5][0-9])$"
    return re.match(regex, time) is not None

@swagger_auto_schema(method="get", tags=["Appointment"])
@swagger_auto_schema(method="post", tags=["Appointment"])
@api_view(["GET", "POST"])
@login_required
@permission_classes([IsAuthenticated])
def fetch_courses(request):
    """
    USED BY NEW APPT PAGE
    """
    if not is_student(request.user):
        return Response(
            {"error": "Permission denied: You are not a student"}, status=403
        )
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user = User.objects.get(id=request.user.id)

    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
    user_role = request.session.get("user_role", "Student")

    # Handle POST request for weekly tutor availability
    if request.method == "POST":
        data = request.data
        start_date = data.get("start_date")  # Get start date of the week
        course_id = data.get("course_id")  # Get course ID
        user_id = request.user.id  # Get user ID from request

        if not start_date or not course_id:
            return Response(
                {"error": "Missing required fields."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        print(
            f"Fetching tutor availability for Course ID: {course_id}, Start Date: {start_date}, User ID: {user_id}"
        )

        # Call tutor_appt_availibility function with the extracted data
        availabilities, tutor_names = tutor_appt_availability(course_id, user_id, start_date)

        return Response({"availibilities": availabilities, "tutor_names": tutor_names}, status=status.HTTP_200_OK)

    # request is for the student's courses, so gather those and return
    student = Students.objects.get(auth_user=request.user.id)
    student_courses = Studentcourses.objects.filter(studentid=student.uid)
    course_list = {}
    for sc in student_courses:
        course = Courses.objects.get(courseid=sc.courseid.courseid)
        course_list[course.courseid] = course.coursename
    
    locations_list = [
            {
                f"{location.name}"
            }
            for location in Locations.objects.filter(active=True)
        ]
    return Response(
        {
            "user_firstName": user.first_name,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
            "courses": course_list,
            "locations": locations_list,
        },
        status=status.HTTP_200_OK,
    )


@swagger_auto_schema(method="post", tags=["Appointment"])
@api_view(["POST"])
@permission_classes([IsAuthenticated])
@csrf_exempt
def create_appointment(request):
    """
    When a post request is sent to make a new appointment,
    takes the apointment details and checks to make sure that there is no conflicting appointment
    and no overlapping times with other appointments!
    If conflict reports error "there is already an appt scheduled"
    """
    if not is_student(request.user):
        return Response(
            {"error": "Permission denied: You are not a student"}, status=403
        )
    if request.method == "POST":
        try:
            print("Creating Appt...")
            # Get data from request
            eventData = request.data
            print(eventData)
            tutor_id = eventData["tutorID"]
            course_id = eventData["courseID"]
            ap_date = eventData["apDate"]
            if(is_time_in_hhmmss_format(eventData["start"])):
                start_time = eventData["start"]
            else:
                start_time = convert_to_time(eventData["start"])
            print(start_time)
            if(is_time_in_hhmmss_format(eventData["end"])):
                end_time = eventData["end"]
            else:
                end_time = convert_to_time(eventData["end"])
            print(end_time)
            status_update = eventData["status"]
            location = eventData["location"]
            print("Location from event:", location)

            print(f"data received: for user: {request.user.id}")

            # Get related objects
            try:
                student = Students.objects.get(auth_user_id=request.user.id)
            except Exception as e:
                print("ERROR")

            print(f"TUTOR auth_user_test= {tutor_id}")
            tutor = Tutors.objects.get(uid=tutor_id)
            course = Courses.objects.get(courseid=course_id)
            user = AuthUser.objects.get(id=request.user.id)

            print(f"Student: {student}")
            print(f"Tutor: {tutor}")
            print(f"Course: {course}")
            print(f"User: {user}")

            #  Check for tutor conflicts (overlapping times)
            tutor_conflict_exists = (
                Appointments.objects.filter(
                    apdate=ap_date, tutorid=tutor, status="Scheduled"
                )
                .filter(Q(starttime__lt=end_time, endtime__gt=start_time))
                .exists()
            )

            if tutor_conflict_exists:
                return JsonResponse(
                    {
                        "error": "The tutor already has an overlapping appointment scheduled at this time."
                    },
                    status=400,
                )

            # Check for student conflicts (overlapping times)
            student_conflict_exists = (
                Appointments.objects.filter(
                    apdate=ap_date, studentid=student, status="Scheduled"
                )
                .filter(
                    Q(
                        starttime__lt=end_time, endtime__gt=start_time
                    )  # Check for overlapping time ranges
                )
                .exists()
            )

            if student_conflict_exists:
                return JsonResponse(
                    {
                        "error": "You already have an overlapping appointment scheduled at this time."
                    },
                    status=400,
                )

            # If no conflict, create the new appointment
            appointment = Appointments.objects.create(
                tutorid=tutor,
                studentid=student,
                courseid=course,
                apdate=ap_date,
                starttime=start_time,
                endtime=end_time,
                status=status_update,
                location=Locations.objects.filter(name=location).first(),
            )

            print(f"availabilities_{course_id}_{student.uid}_{ap_date}")
            # Clear cache after appointment creation
            cache.delete(f"availabilities_{course_id}_{student.uid}_{ap_date}")

            # Send confirmation emails
            appointments_link = "http://localhost:3000/appointments/"
            student_body = f"""
            <html>
            <body>
                <p>Dear {user.first_name} {user.last_name},</p>
                <p>Thank you for scheduling an appointment! Your appointment is scheduled for {ap_date} at {start_time} to {end_time} with {tutor.firstname} {tutor.lastname}. Visit our website to <a href="{appointments_link}">view and edit your appointments</a>.</p>
                <br>
                <p>Best regards,<br>TutorHive</p>
            </body>
            </html>
            """
            send_confirmation_email(user.email, "Appointment Created", student_body)

            tutor_user = tutor.auth_user
            tutor_body = f"""
            <html>
            <body>
                <p>Dear {tutor_user.first_name} {tutor_user.last_name},</p>
                <p>{user.first_name} {user.last_name} scheduled an appointment with you for {ap_date} at {start_time} to {end_time}. Visit our website to <a href="{appointments_link}">view and edit your appointments</a>.</p>
                <br>
                <p>Best regards,<br>TutorHive</p>
            </body>
            </html>
            """
            send_confirmation_email(
                tutor_user.email, "Appointment Scheduled", tutor_body
            )

            return JsonResponse(
                {"success": "Appointment successfully created."}, status=201
            )

        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)

    return JsonResponse({"error": "Invalid request method."}, status=405)


def tutor_appt_availability(course_id, user_id, start_date):
    """
    Make availibility in 30 minute blocks with 5 minute breaks in between based off of a tutors
    inputted appointment availibility. Checks with any conflicting appointments in the database
    so only availible slots are returned.
    Returns a list of json availibility events to be sent back to the frontend.
    """
    # TODO if the requested date is before TODAYS date by more than a week, we can return an empty list

    # Create unique cache key based on course, user, and start_date
    cache_key = f"availabilities_{course_id}_{user_id}_{start_date}"
    cached_data = cache.get(cache_key)

    # if cached_data:
    #     print("Returning Cached Data")
    #     return cached_data  # Return cached results immediately!

    try:
        course = Courses.objects.get(courseid=course_id)
    except Courses.DoesNotExist:
        return []

    student = (
        Students.objects.select_related("auth_user").filter(auth_user=user_id).first()
    )
    if not student:
        return []

    course_tutors = course.tutorcourses_set.select_related("tutorid").all()
    tutor_ids = [ct.tutorid.uid for ct in course_tutors]

    # Preload tutor names
    tutor_names = {
        ct.tutorid.uid: f"{ct.tutorid.firstname} {ct.tutorid.lastname}"
        for ct in course_tutors
    }

    # Preload all tutor availabilities at once
    available_times = Tutorapptavailability.objects.filter(tutorid__uid__in=tutor_ids)

    # Convert start_date string to a datetime object
    start_date = datetime.strptime(start_date, "%Y-%m-%d")

    # Preload all conflicting appointments in one query
    all_appointments = Appointments.objects.filter(
        tutorid__in=tutor_ids,
        apdate__gte=start_date,
        apdate__lt=start_date + timedelta(days=7),  # Assuming a week range
        status="Scheduled",
    ).values("tutorid", "apdate", "starttime", "endtime", "location")

    # Store conflicts in a set - O(1) lookups
    appointment_conflicts = {
        (a["tutorid"], a["apdate"], a["starttime"], a["endtime"])
        for a in all_appointments
    }

    availabilities = []
    for availability in available_times:
        day_of_week = DAY_MAPPING.get(availability.datofweek)
        if day_of_week is None:
            continue

        tutor_name = tutor_names.get(availability.tutorid.uid, "Unknown Tutor")
        title = f"{tutor_name}: {course.coursename} in {availability.location}"
        actual_date = start_date + timedelta(days=day_of_week)
        today = datetime.today().date()
        now = datetime.now()

        # Check if actual_date is before today
        if actual_date.date() < today:
            # dont make blocks for prev days
            continue
        # if availability.endtime < now:
        #     continue

        # Make 30-min appt blocks
        current_time = datetime.combine(actual_date, availability.starttime)
        end_time = datetime.combine(actual_date, availability.endtime)

        while current_time + timedelta(minutes=30) <= end_time:
            block_end_time = current_time + timedelta(minutes=30)
            # 5 min break between tutor appt blocks
            break_end_time = block_end_time + timedelta(minutes=5)

            if current_time < now:
                print(f"CURRENT: {current_time}")
                print(f"now: {now}")
                current_time = break_end_time
                continue

            # Check if block is already scheduled
            if (
                availability.tutorid.uid,
                actual_date.date(),
                current_time.time(),
                block_end_time.time(),
            ) not in appointment_conflicts:
                availabilities.append(
                    {
                        "tutor": tutor_name,
                        "tutorID": availability.tutorid.uid,
                        "resourceId": availability.tutorid.uid,
                        "courseID": course_id,
                        "userID": user_id,
                        "title": title,
                        "start": f"{actual_date.strftime('%Y-%m-%d')}T{current_time.strftime('%H:%M:%S')}",
                        "end": f"{actual_date.strftime('%Y-%m-%d')}T{block_end_time.strftime('%H:%M:%S')}",
                        "location": f"{availability.location.name}"
                    }
                )
            else:
                print("BLOCK SCHEDULED")
            # Move to next appt block
            current_time = break_end_time

    # Store results in cache (expire in 1 hour)
    cache.set(cache_key, availabilities, timeout=3600)

    return availabilities, tutor_names
