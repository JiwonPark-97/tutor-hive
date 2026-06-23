from django.db.models import Q, Count
from django.utils.timezone import now
from django.forms import ValidationError
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import PermissionDenied
from ..models import (
    AuthGroup,
    AuthUser,
    AuthUserGroups,
    User,
    Appointments,
    Students,
    Tutors,
    Admins,
    Courses,
    Feedback,
)
from django.contrib.auth import authenticate, login
from django.shortcuts import redirect
from rest_framework import status
from django.contrib.auth import logout
from django.contrib.auth.decorators import login_required
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .role import is_supervisor, is_tutor, is_student
from django.db import IntegrityError
"""
    Views for the feedback page
    view_feedback to get all of the requesters written/received feedback from the db
    add_feedback for requester to submit their feedback on past appts
    get_user_appointments to get all of requesters past appts they can give feedback

"""

@api_view(['GET'])
@login_required
@permission_classes([IsAuthenticated])
def view_feedback(request):
    print(f"FEEDBACK USER ID: {request.user.id}")
    session_role = request.session.get("user_role")
    print(f"session: {session_role}")
    user = request.user.id
    user_object = AuthUser.objects.get(id=user)
    feedback_list = []

    if session_role == "Student" or session_role == "Tutor":
        print(f"Fetching student/tutor feedback: ")
        feedback_list.extend(Feedback.objects.filter(writerid=user_object))
        feedback_list.extend(Feedback.objects.filter(receiverid=user_object))
    elif session_role == "Admin":
        print(f"Fetching all ADMIN feedback...")
        feedback_list.extend(Feedback.objects.all())
    else:
        print("Invalid role error")
        return JsonResponse({'error': 'Invalid role'}, status=400)
    
    print("About to return response")


    return Response({
        "feedback_list": [{
            "id": f.apid.apid, #apid
            "writer": f.writerid.id, 
            "writer_name": f.writerid.first_name,
            "receiver": f.receiverid.id,
            "receiver_name": f.receiverid.first_name,
            "content": f.content,
            "created_at": f.created_at.isoformat()} 
            for f in feedback_list]})


@api_view(['OPTIONS', 'POST'])
@login_required
@permission_classes([IsAuthenticated])
def add_feedback(request):
    print("INSIDE ADD FEEDBACK METHOD")
    session_role = request.session.get("user_role")
    try:
        print("INSIDE TRY")
        apid = request.data.get("apid")
        print(f"APID {apid}")
        try:
            print("GETTING APPT")
            appointment = Appointments.objects.get(apid=apid)
        except (Appointments.DoesNotExist, AuthUser.DoesNotExist):
            print("ERROR HERE ON 86")
            return Response({"error": "Invalid appointment id"}, status=404)
        print("Got appointment for feedback")
        content = request.data.get("content", "").strip()
        writer = AuthUser.objects.get(id=request.user.id)
        print("MADE IT TO LINE 87 IN FEEDBACK.PY")

        if session_role == "Student":
            print("MADE IT TO LINE 94 IN FEEDBACK.PY")
            receiver = AuthUser.objects.get(id=appointment.tutorid.auth_user_id)
        elif session_role == "Tutor":
            print("97")
            receiver = AuthUser.objects.get(id=appointment.studentid.auth_user_id)
        else:
            # bad because admin don't give feedback
            print("101")
            receiver = None
    
        # Validate required fields
        if not all([apid, writer, receiver]):
            print("97")
            return Response({"error": "Missing required fields"}, status=400)

        print("ALL FIELDS THERE")
        print(f"APID: {apid}")
        print(f"writer: {writer.first_name}")
        print(f"receiver: {receiver.first_name}")
        print(f"content: {content}")
        
        print("116")
        # Ensure feedback doesn't already exist for this combination
        # if Feedback.objects.filter(apid=appointment, writerid=writer, receiverid=receiver).exists():
        #     return Response({"error": "Feedback already exists for this appointment"}, status=400)
        print("118")
        # Create and save the feedback
        feedback = Feedback.objects.create(
            apid=appointment,
            writerid=writer,
            receiverid=receiver,
            content=content,
            created_at=now()
        )

        return Response({"message": "Feedback submitted successfully!", "feedback_id": feedback.id}, status=201)

    except IntegrityError:
        return Response({"error": "Feedback already exists for this appointment."}, status=400)
    except ValidationError as e:
        return Response({"error": str(e)}, status=400)
    except Exception as e:
        return Response({"error": f"An unexpected error occurred: {str(e)}"}, status=500)


@api_view(['GET'])
@login_required
@permission_classes([IsAuthenticated])
def get_user_appointments(request):
    print("INSIDEGET USER APPTS")
    session_role = request.session.get("user_role")
    print(f"session: {session_role}")
    user = request.user.id
    print(f"user: {user}")
    current_date = now().date()

    if session_role == "Student":
        student = Students.objects.get(auth_user_id=user)
        print(f"Fetching student appts: {student.auth_user_id}")
        appointments = Appointments.objects.filter(
            studentid=student,
            ).exclude(status="Cancelled").filter(
            apdate__lt= current_date # Past dates
            )
    elif session_role == "Tutor":
        tutor = Tutors.objects.get(auth_user_id=user)
        print(tutor)
        appointments = Appointments.objects.filter(
            tutorid=tutor
            ).exclude(status="Cancelled").filter(
            apdate__lt= current_date # Past dates
            )
    elif session_role == "Admin":
        student = Students.objects.get(auth_user=user)
        tutor = Tutors.objects.get(auth_user=user)
        appointments = Appointments.objects.filter(
                Q(tutorid=tutor) | Q(studentid=student), 
                apdate__lt= current_date
                )
    else:
        print("ERROR OF SOME SORT")
        return JsonResponse({'error': 'Invalid role'}, status=400)

    formatted_appointments = [
        {
            "id": appointment.apid,
            "tutor": appointment.tutorid.auth_user_id,
            "student": appointment.studentid.auth_user_id,
            "title": (
                f"{appointment.courseid.coursename} with {appointment.studentid.firstname} {appointment.studentid.lastname}"
                if session_role == "Tutor"
                else f"{appointment.courseid.coursename} with {appointment.tutorid.firstname} {appointment.tutorid.lastname}"
            ),
            "date": appointment.apdate.strftime("%m/%d/%Y")
        }
        for appointment in appointments
    ]

    return JsonResponse(formatted_appointments, safe=False)