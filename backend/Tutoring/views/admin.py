from datetime import datetime, timedelta
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .role import is_supervisor, is_student, is_tutor
from ..models import User, Appointments, Students, Tutors, Admins, Tutorcourses, Tutorapptavailability, Locations, Feedback, Courses, Studentcourses
from rest_framework import status
from django.contrib.auth.decorators import login_required
from django.db.models import Count, Q
from drf_yasg.utils import swagger_auto_schema
from django.db.models import Exists, OuterRef, Subquery, Value, AutoField
from django.db.models.functions import Coalesce
from collections import defaultdict
import csv
from django.http import HttpResponse



def admin_users(request):
    """Admin Appointments: Return detailed appointment data"""
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False

    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    print(is_tutor_admin)
    
    # Get all users
    users = User.objects.all()

    # Annotate each user with whether they exist in Tutor, Student, and Admin tables
    users_with_roles = users.annotate(
        is_tutor=Exists(Tutors.objects.filter(auth_user=OuterRef('id'), active=True)),
        is_student=Exists(Students.objects.filter(auth_user=OuterRef('id'), active=True)),
        is_admin=Exists(Admins.objects.filter(auth_user=OuterRef('id'))),
        uid=Coalesce(
            Subquery(Admins.objects.filter(auth_user=OuterRef('id')).values('uid')[:1]), 
            Subquery(Tutors.objects.filter(auth_user=OuterRef('id')).values('uid')[:1]), 
            Subquery(Students.objects.filter(auth_user=OuterRef('id')).values('uid')[:1]),
            Value(None, output_field=AutoField())  # Fallback in case no uid is found
        )
    )
    users_list = [
        {
            "id": f"{user.uid}",
            "name": f"{user.first_name} {user.last_name}",
            "username": f"{user.username}",
            "email": f"{user.email}",
            "is_student": f"{user.is_student}",
            "is_tutor": f"{user.is_tutor}",
            "is_admin": f"{user.is_admin}"
        }
        for user in users_with_roles
    ]

    user_role = request.session.get('user_role', 'Admin')
    return Response({
        "user_firstName": user.first_name,
        "is_student_tutor": is_student_tutor,
        "session": session,
        "content": users_list,
        "user_role": user_role,
        "is_admin": True,
        "is_tutor_admin": is_tutor_admin
    }, status=status.HTTP_200_OK)



@api_view(['GET', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def admin_courses(request):
    """Admin Courses: Return course analytics data"""
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    # Fetch course statistics
    course_data = (
        Appointments.objects.values("courseid__coursename")
        .annotate(
            total_appointments=Count("courseid"),
            unique_students=Count("studentid", distinct=True),
        )
        .order_by("-total_appointments")
    )

    return Response(
        {
            "content": list(course_data),
        },
        status=status.HTTP_200_OK,
    )


def admin_dashboard(request):
    """Admin Dashboard: High-level overview of data"""
    # Get current date
    today = datetime.today().date()
    start_of_week = today - timedelta(
        days=today.weekday()
    )  # Start of the current week (Monday)
    start_of_month = today.replace(day=1)  # First day of the month

    # Appointments data    
    appts_today_qs = Appointments.objects.filter(apdate=today)
    appointments_today = appts_today_qs.count()
    unique_students_today = appts_today_qs.values_list("studentid", flat=True).distinct().count()

    appts_week_qs = Appointments.objects.filter(apdate__gte=start_of_week)
    appointments_week = appts_week_qs.count()
    unique_students_week = appts_week_qs.values_list("studentid", flat=True).distinct().count()

    appts_month_qs = Appointments.objects.filter(apdate__gte=start_of_month)
    appointments_month = appts_month_qs.count()
    unique_students_month = appts_month_qs.values_list("studentid", flat=True).distinct().count()

    # Courses data
    top_courses = (
        Appointments.objects.values("courseid__coursename")
        .annotate(count=Count("courseid"))
        .order_by("-count")[:3]
    )

    formatted_courses = [
        {"name": c["courseid__coursename"], "count": c["count"]} for c in top_courses
    ]

    # Tutors data
    top_tutors = (
        Appointments.objects.filter(tutorid__active=True).values("tutorid__firstname", "tutorid__lastname")
        .annotate(count=Count("tutorid"))
        .order_by("-count")[:3]
    )

    formatted_tutors = [
        {
            "name": f"{t['tutorid__firstname']} {t['tutorid__lastname']}",
            "count": t["count"],
        }
        for t in top_tutors
    ]

    # Locations data
    top_locations = (
        Appointments.objects.filter(location__active=True).values("location__name")
        .annotate(count=Count("location"))
        .order_by("-count")[:3]
    )

    formatted_locations = [
        {
            "name": f"{t['location__name']}",
            "count": t["count"],
        }
        for t in top_locations
    ]

    dashboard_content = {
        "appointments_today": {
            "count": appointments_today,
            "unique_students": unique_students_today,
        },
        "appointments_week": {
            "count": appointments_week,
            "unique_students": unique_students_week,
        },
        "appointments_month": {
            "count": appointments_month,
            "unique_students": unique_students_month,
        },
        "top_courses": formatted_courses,
        "top_tutors": formatted_tutors,
        "top_locations": formatted_locations,
    }

    return Response(
        {
            "content": dashboard_content,
        },
        status=200,
    )


def admin_appointments(request):
    """Admin Appointments: Return detailed appointment data"""

    # Fetch all appointments
    
    # appointments = Appointments.objects.all()
    
    # Optimize query by preloading related Course, Student, and Tutor data
    # This avoids 3 extra database hits when accessing foreign key fields
    # appointments = Appointments.objects.select_related("courseid", "studentid", "tutorid").all()
    appointments = Appointments.objects.select_related("courseid", "studentid", "tutorid", "location")\
        .only(
            "apid", "apdate", "starttime", "endtime", "status", "location__name",
            "courseid__coursename",
            "studentid__firstname", "studentid__lastname",
            "tutorid__firstname", "tutorid__lastname"
        )



    appointments_list = [
        {
            "id": appointment.apid,
            "course": f"{appointment.courseid.coursename}",
            "student": f"{appointment.studentid.firstname} {appointment.studentid.lastname}",
            "tutor": f"{appointment.tutorid.firstname} {appointment.tutorid.lastname}",
            "start": datetime.combine(
                appointment.apdate, appointment.starttime
            ).strftime("%Y-%m-%dT%H:%M:%S"),
            "end": datetime.combine(appointment.apdate, appointment.endtime).strftime(
                "%Y-%m-%dT%H:%M:%S"
            ),
            "status": appointment.status,  # completed, cancelled, no-show
            "location": appointment.location.name,
        }
        for appointment in appointments
    ]

    return Response(
        {
            "content": appointments_list,
        },
        status=status.HTTP_200_OK,
    )


@api_view(['GET'])
@login_required
@permission_classes([IsAuthenticated])
def export_appointments_csv(request):
    if not request.user.is_superuser:
        return Response({"error": "Unauthorized"}, status=403)

    # Get all appointments with related fields
    appointments = Appointments.objects.select_related("courseid", "studentid", "tutorid").all()

    # Create the response with CSV headers
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="appointments.csv"'

    writer = csv.writer(response)
    writer.writerow(['ID', 'Course', 'Student', 'Tutor', 'Date', 'Start Time', 'End Time', 'Status'])

    for a in appointments:
        writer.writerow([
            a.apid,
            a.courseid.coursename,
            f"{a.studentid.firstname} {a.studentid.lastname}",
            f"{a.tutorid.firstname} {a.tutorid.lastname}",
            a.apdate.strftime('%Y-%m-%d'),
            a.starttime.strftime('%H:%M'),
            a.endtime.strftime('%H:%M'),
            a.status
        ])

    return response

# Helper for hiring recommendation 
def predict_urgency(enrolled, tutors, appts):
    if tutors == 0:
        return {"score": 100, "level": "Urgent"}
    
    ratio = enrolled / tutors if tutors else float("inf")

    if ratio >= 15 or appts >= 40:
        return {"score": 90, "level": "Understaffed"}
    elif ratio >= 10 or appts >= 25:
        return {"score": 70, "level": "Monitor"}
    elif ratio >= 5:
        return {"score": 50, "level": "Good"}
    else:
        return {"score": 20, "level": "None"}

@swagger_auto_schema(method="get", tags=["Admin"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def admin_tutors(request):
    """
    Returns a list of tutors with their names, courses, and appointment counts (daily, weekly, monthly).
    Only accessible to admin users.
    """
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    print("admin_tutors API was called")

    print(f"User: {request.user}, is_superuser: {request.user.is_superuser}")

    # Ensure only admins can access
    if not request.user.is_superuser:
        return Response({"error": "Unauthorized"}, status=403)

    tutors = Tutors.objects.all()

    tutor_data = []

    today = datetime.today().date()
    start_of_week = today - timedelta(
        days=today.weekday()
    )  # Start of the current week (Monday)
    start_of_month = today.replace(day=1)  # First day of the month
    
    # preload all relevant appointments in one query
    all_appointments = Appointments.objects.filter(
        apdate__gte=start_of_month
    ).only("tutorid", "apdate")

    appt_counts = defaultdict(lambda: {"day": 0, "week": 0, "month": 0})

    for appt in all_appointments:
        tid = appt.tutorid_id
        if tid is None:
            continue
        if appt.apdate == today:
            appt_counts[tid]["day"] += 1
        if appt.apdate >= start_of_week:
            appt_counts[tid]["week"] += 1
        appt_counts[tid]["month"] += 1

    tutor_data = []
    
    for tutor in tutors:
        # Reuse precomputed appointment counts
        daily_count = appt_counts[tutor.uid]["day"]
        weekly_count = appt_counts[tutor.uid]["week"]
        monthly_count = appt_counts[tutor.uid]["month"]

        # optiomization: limit fields fetched for availability
        availability = Tutorapptavailability.objects.filter(tutorid=tutor.uid).only(
            "datofweek", "starttime", "endtime"
        )

        availability_data = {}
        for slot in availability:
            day = slot.datofweek
            time_range = f"{slot.starttime.strftime('%H:%M')}-{slot.endtime.strftime('%H:%M')}"
            if day not in availability_data:
                availability_data[day] = []
            availability_data[day].append(time_range)

        tutor_data.append(
            {
                "id": tutor.uid,
                "name": f"{tutor.firstname or ''} {tutor.lastname or ''}".strip(),
                "active": f"{tutor.active}",
                "appointments_today": daily_count,
                "appointments_week": weekly_count,
                "appointments_month": monthly_count,
                "availability": availability_data,
            }
        )
    course_recommendations = []

    for course in Courses.objects.all():
        enrolled = Studentcourses.objects.filter(courseid=course.courseid).count()
        tutors_for_course = Tutorcourses.objects.filter(courseid=course.courseid).select_related('tutorid')
        active_tutors = [tc.tutorid for tc in tutors_for_course if tc.tutorid and tc.tutorid.active]

        tutor_count = len(active_tutors)
        appts = Appointments.objects.filter(courseid=course.courseid, apdate__gte=start_of_month).count()

        urgency = predict_urgency(enrolled, tutor_count, appts)

        if urgency["level"] != "None":
            course_recommendations.append({
                "course_abbr": course.abbr,
                "course_num": course.coursenum,
                "course_name": course.coursename,
                "enrolled_students": enrolled,
                "active_tutors": tutor_count,
                "appointments_last_month": appts,
                "urgency_score": urgency["score"],
                "urgency_level": urgency["level"]
            })


    return Response(
        {
            "content": tutor_data,
            "recommendations": course_recommendations
        },
        status=200,
    )


@swagger_auto_schema(method="get", tags=["Admin"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def tutor_details(request, tutorid):
    """
    Returns detailed information about a specific tutor, including:
    - First & Last Name
    - Their Appointments (Daily, Weekly, Monthly)
    - Subjects They Teach
    """
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    # print(f"tutor_details API was called for tutor ID: {tutorid}")
    # print(f"Request: ", request)
    # print(f"Request User: {request.user} (Authenticated: {request.user.is_authenticated})")

    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    is_student = False

    is_tutor = False

    user_role = request.session.get("user_role", "Admin")
    if user_role == "Admin":
        is_admin = True
    elif user_role == "Tutor":
        is_tutor = True
    elif user_role == "Student":
        is_student = True

    # Determine user roles
    if is_supervisor(user) and is_tutor:
        is_tutor_admin = True
    elif is_student and is_tutor:
        is_student_tutor = True
    elif is_student and is_tutor:
        is_admin = True

    # Ensure only admins can access
    if not request.user.is_superuser:
        return Response({"error": "Unauthorized"}, status=403)

    try:
        tutor = Tutors.objects.get(uid=tutorid)  # Fetch tutor by ID
    except Tutors.DoesNotExist:
        return Response({"error": "Tutor not found"}, status=404)

    # Get today's date, start of the week, and start of the month
    today = datetime.today().date()
    start_of_week = today - timedelta(
        days=today.weekday()
    )  # Start of the current week (Monday)
    start_of_month = today.replace(day=1)  # First day of the month

    # Fetch tutor's appointments
    appointments = Appointments.objects.filter(tutorid=tutorid).select_related(
        "courseid", "studentid"
    )

    # Count appointments for daily, weekly, and monthly views
    daily_count = appointments.filter(apdate=today).count()
    weekly_count = appointments.filter(apdate__gte=start_of_week).count()
    monthly_count = appointments.filter(apdate__gte=start_of_month).count()

    # Format appointments into JSON
    appointments_list = [
        {
            "id": appt.apid,
            "course": f"{appt.courseid.coursename}",
            "student": f"{appt.studentid.firstname} {appt.studentid.lastname}",
            "start": datetime.combine(appt.apdate, appt.starttime).strftime(
                "%Y-%m-%dT%H:%M:%S"
            ),
            "end": datetime.combine(appt.apdate, appt.endtime).strftime(
                "%Y-%m-%dT%H:%M:%S"
            ),
            "status": appt.status,
        }
        for appt in appointments
    ]

    # Fetch courses the tutor teaches
    tutor_courses = Tutorcourses.objects.filter(tutorid=tutorid).select_related(
        "courseid"
    )
    subjects = [course.courseid.coursename for course in tutor_courses]
    
    # Fetch feedback received by this tutor
    feedback = Feedback.objects.filter(receiverid=tutor.auth_user_id)

    # Format feedback data
    feedback_list = [
    {
        "id": f.apid.apid,
        "writer": f.writerid.id,
        "writer_name": f"{f.writerid.first_name} {f.writerid.last_name}".strip(),
        "content": f.content,
        "created_at": f.created_at.isoformat(),
    }
    for f in feedback
]

    # Build response data
    tutor_data = {
        "id": tutor.uid,
        "first_name": tutor.firstname,
        "last_name": tutor.lastname,
        "appointments_today": daily_count,
        "appointments_week": weekly_count,
        "appointments_month": monthly_count,
        "appointments": appointments_list,
        "subjects": subjects,
        "active": tutor.active,
        "feedback": feedback_list
    }

    return Response(
        {
            "content": tutor_data,
        },
        status=200,
    )


@swagger_auto_schema(method="get", tags=["Admin"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def users(request):
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    if user_role == "Admin":
        return admin_users(request)

    return Response(status=status.HTTP_204_NO_CONTENT)