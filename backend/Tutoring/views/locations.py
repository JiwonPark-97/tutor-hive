from django.db.models import Subquery, Value
from django.db.models.functions import Coalesce
from rest_framework.decorators import api_view, permission_classes
from .role import is_supervisor, is_tutor, is_student
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..models import (
    Locations, Appointments, Tutorapptavailability, Tutoravailability, Tutors
)
from rest_framework import status
from django.contrib.auth.decorators import login_required
from drf_yasg.utils import swagger_auto_schema

def get_header_vars(request):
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

    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    print("here")
    if user_role == "Student":
        session = True
        print("student")
    elif user_role == "Tutor":
        session = False
        print("tutor")
    elif user_role == "Admin":
        is_admin = True
        print("admin")

    return (
        user_firstName,
        is_student_tutor,
        session,
        is_tutor_admin,
        is_admin,
        user_role,
    )

@swagger_auto_schema(method="post", tags=["Location"])
@api_view(["POST"])
@login_required
@permission_classes([IsAuthenticated])
def add_location(request):
    """
    Checks that the user is an admin; if the are, adds location.
    """
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    name = request.data.get("location")
    if user_role != "Admin":
        return Response(status=status.HTTP_204_NO_CONTENT)
    location = Locations.objects.filter(name=name).first()
    if location:
        location.active = True
        location.save()
    else:
        Locations.objects.create(
            name=name,
            active=True
        )
    return Response(status=status.HTTP_200_OK)

@swagger_auto_schema(method="get", tags=["Location"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def remove_location(request, name):
    """
    Checks that the user is an admin; if the are, adds location.
    """
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    if user_role != "Admin":
        return Response(status=status.HTTP_204_NO_CONTENT)
    print("Removing location")
    location = Locations.objects.filter(name=name).first()
    location.active = False
    location.save()
    Appointments.objects.filter(location=location, status="Scheduled").update(status="Cancelled")
    Tutorapptavailability.objects.filter(location=location).delete()
    Tutors.objects.filter(default_location=location).update(default_location=None)
    return Response(status=status.HTTP_200_OK)

@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def get_locations(request):
    auth_user = request.user
    print("User adding location:", auth_user)
    if not auth_user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    print("Wtg")
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    print(user_role)
    if user_role != "Admin":
        return Response(status=status.HTTP_204_NO_CONTENT)
    user_firstName, is_student_tutor, session, is_tutor_admin, is_admin, user_role = (
        get_header_vars(request)
    )
    print(user_firstName, is_student_tutor, session, is_tutor_admin, is_admin, user_role)
    print("Getting locations")
    locations_list = [
        {
            "name": f"{location.name}"
        }
        for location in Locations.objects.filter(active=True)
    ]
    return Response(
        {
            "content": locations_list,
            "user_firstName": user_firstName,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
        },
        status=status.HTTP_200_OK,
    )