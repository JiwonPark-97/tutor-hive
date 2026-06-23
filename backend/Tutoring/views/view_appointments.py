from datetime import datetime, timedelta
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import PermissionDenied
from .admin import admin_appointments
from .email_confirmation import send_confirmation_email
from ..models import Appointments, Students, Tutors
from rest_framework import status
from django.contrib.auth.decorators import login_required
from .role import is_tutor, is_student
from drf_yasg.utils import swagger_auto_schema

# @swagger_auto_schema(method='post', tags=["Appointment"])
# @api_view(['POST'])
# @permission_classes([IsAuthenticated])
# def appointment(request):
#     user = request.user
#     user_firstName = user.first_name
#     student = Students.objects.get(auth_user_id=user.id)
#     is_student_tutor = is_tutor(user) and is_student(user)

#     if request.method == "POST":
#         tutor_id = request.data.get("tutorid")
#         student_id = request.data.get("studentid", student.uid)
#         course_id = request.data.get("courseid", "")
#         ap_date = request.data.get("apdate", "")
#         start_time = request.data.get("starttime", "")
#         end_time = request.data.get("endtime", "")
#         status = 'Scheduled'

#         tutor = Tutors.objects.get(uid=tutor_id)
#         course = Courses.objects.get(courseid=course_id)
#         appointment = Appointments.objects.create(
#             tutorid=tutor,
#             studentid=student,
#             courseid=course,
#             apdate=ap_date,
#             starttime=start_time,
#             endtime=end_time,
#             status=status
#         )
#         return Response({"message": "Appointment created successfully.", "appointment": appointment.id})


@swagger_auto_schema(method="post", tags=["Appointment"])
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cancel_appointment(request, aptid):
    """Cancels an appointment (Sets the appointment's status to cancelled)"""
    if not is_tutor(request.user) and not is_student(request.user):
        print("here no permission section")
        return Response(
            {"error": "Permission denied: You are not a tutor."}, status=403
        )
    print("here in cancelled")
    appointment = get_object_or_404(Appointments, apid=aptid)
    student = uid = appointment.studentid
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


@swagger_auto_schema(method="get", tags=["Appointment"])
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def single_appointment(request, aptid):
    """Fetches details for a single appointment"""
    if not is_tutor(request.user) and not is_student(request.user):
        return Response(
            {"error": "Permission denied: You are not a student or a tutor."},
            status=403,
        )
    print(aptid)
    appointment = get_object_or_404(Appointments, apid=aptid)
    user = request.user
    if is_tutor(user) or is_student(user):
        if request.session["user_role"] == "Student":
            student_object = Students.objects.get(auth_user_id=user.id)
            if not (appointment.studentid.uid == student_object.uid):
                raise PermissionDenied
        else:
            tutor_object = Tutors.objects.get(auth_user_id=user.id)
            if not (appointment.tutorid.uid == tutor_object.uid):
                raise PermissionDenied
            
    now = datetime.now() - timedelta(hours=6)  # Current time (not timezone-aware)
    appointment_datetime_start = datetime.combine(appointment.apdate, appointment.starttime)
    five_minutes_before = appointment_datetime_start - timedelta(minutes=5)
    appointment_datetime_end = datetime.combine(appointment.apdate, appointment.endtime)
    link = ""
    appointment_now = now >= five_minutes_before and appointment_datetime_end >= now
    if appointment_now or is_tutor(request.user):
        link = appointment.tutorid.zoom_link
    print("Link:", link)
    return Response(
        {
            "appointment": {
                "id": appointment.apid,
                "status": appointment.status,
                "course": appointment.courseid.coursename,
                "date": appointment.apdate,
                "title": f"{appointment.courseid.coursename} with {appointment.studentid.firstname + appointment.studentid.lastname if appointment.studentid else appointment.tutorid.firstname + appointment.tutorid.lastname} in {appointment.location.name}",
                "start": appointment.starttime,
                "end": appointment.endtime,
                "tutor": appointment.tutorid.firstname
                + " "
                + appointment.tutorid.lastname,
                "student": appointment.studentid.firstname
                + " "
                + appointment.studentid.lastname,
                "location": appointment.location.name,
                "link": link,
                "url": f"/appointments/{appointment.apid}/",
            }
        },
        status=status.HTTP_200_OK,
    )

@api_view(['GET'])
def set_status(request, aptid, new_status):
    print("Setting status...")
    if not is_tutor(request.user):
        return Response(
            {"error": "Permission denied: You are not a tutor."},
            status=403,
        )
    print(aptid)
    appointment = get_object_or_404(Appointments, apid=aptid)
    user = request.user
    if is_tutor(user):
        if request.session["user_role"] == "Student":
            student_object = Students.objects.get(auth_user_id=user.id)
            if not (appointment.studentid.uid == student_object.uid):
                raise PermissionDenied
        else:
            tutor_object = Tutors.objects.get(auth_user_id=user.id)
            if not (appointment.tutorid.uid == tutor_object.uid):
                print("Incorrect tutor")
                raise PermissionDenied
            
    appointment.status = new_status
    appointment.save()
    return Response(status=status.HTTP_200_OK)

def get_student_appointments(user):
    """Gets and organizes a student's appointments"""
    print(user)
    student_object = Students.objects.get(auth_user=user)
    appointments = Appointments.objects.filter(studentid=student_object)
    return [
        {
            "title": f"{appointment.courseid.coursename} with {appointment.tutorid.firstname} {appointment.tutorid.lastname} in {appointment.location.name}",
            "start": datetime.combine(
                appointment.apdate, appointment.starttime
            ).strftime("%Y-%m-%dT%H:%M:%S"),
            "end": datetime.combine(appointment.apdate, appointment.endtime).strftime(
                "%Y-%m-%dT%H:%M:%S"
            ),
            "location": {appointment.location.name},
            "url": f"/appointments/{appointment.apid}/",
        }
        for appointment in appointments
        if appointment.status != "Cancelled"
    ]


def get_tutor_appointments(user):
    """Gets and organizes a tutor's appointments"""
    tutor_object = Tutors.objects.get(auth_user=user)
    appointments = Appointments.objects.filter(tutorid=tutor_object)
    return [
        {
            "id": appointment.apid,
            "title": f"{appointment.courseid.coursename} with {appointment.studentid.firstname + appointment.studentid.lastname} in {appointment.location.name}",
            "start": datetime.combine(
                appointment.apdate, appointment.starttime
            ).strftime("%Y-%m-%dT%H:%M:%S"),
            "end": datetime.combine(appointment.apdate, appointment.endtime).strftime(
                "%Y-%m-%dT%H:%M:%S"
            ),
            "location": {appointment.location.name},
            "url": f"/appointments/{appointment.apid}/",
        }
        for appointment in appointments
        if appointment.status != "Cancelled"
    ]


@swagger_auto_schema(method="get", tags=["Appointment"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def my_appointment(request):
    """Fetches all appointments of current user"""
    if not is_tutor(request.user) and not is_student(request.user):
        return Response(
            {"error": "Permission denied: You are not a student or a tutor."},
            status=403,
        )
    user = request.user
    is_admin = False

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

    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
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

    return Response(
        {
            "session": session,
            "appointments": (
                student_appointments if user_role == "Student" else tutor_appointments
            ),
            "user_role": user_role,
            "is_admin": is_admin,
        },
        status=status.HTTP_200_OK,
    )
