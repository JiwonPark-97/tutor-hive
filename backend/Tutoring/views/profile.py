import random
import re
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..models import (
    AuthUser,
    User,
    Avatars,
    Tutors,
    Locations,
)
from rest_framework import status
from django.contrib.auth.decorators import login_required
from .role import is_supervisor, is_tutor, is_student
from drf_yasg.utils import swagger_auto_schema


@swagger_auto_schema(method="get", tags=["Profile"])
@api_view(["GET"])
@permission_classes([IsAuthenticated])
@login_required
def profile(request):
    """Gets profile details of a logged in user"""
    user = User.objects.get(id=request.user.id)
    print(user)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    is_student_tutor = is_student(request.user) and is_tutor(request.user)
    is_tutor_admin = is_tutor(request.user) and is_supervisor(request.user)
    default_location = "No Default Location"
    zoom_link = ""
    if is_tutor(request.user):
        tutor = Tutors.objects.get(auth_user=request.user.id)
        print(tutor.default_location)
        if tutor.default_location != None:
            default_location = tutor.default_location.name
        print(default_location)
        zoom_link = tutor.zoom_link
    # is_admin = is_supervisor(request.user)
    session_role = request.session.get("user_role", "Student")  # Default to 'Student'
    print("profile:", session_role)
    session = session_role == "Student"
    auth_user = AuthUser.objects.get(id=request.user.id)
    try:
        avatar_exists = Avatars.objects.get(auth_user=auth_user)
        avatar = avatar_exists.avatar_id
    except:
        random_number = random.randint(1, 12)
        avatar = Avatars(auth_user=auth_user, avatar_id=random_number)
        avatar.save()
        avatar = avatar.avatar_id
    
    locations_list = [
        {
            f"{location.name}"
        }
        for location in Locations.objects.filter(active=True).exclude(name=default_location)
    ]
    return Response(
        {
            "user_first_name": user.first_name,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": session_role,
            "is_tutor_admin": is_tutor_admin,
            "is_admin": is_admin,
            "user_full_name": user.first_name + " " + user.last_name,
            "email": user.email,
            "avatar": avatar,
            "default_location": default_location,
            "zoom_link": zoom_link,
            "locations": locations_list
        },
        status=status.HTTP_200_OK,
    )

def isValidZoomLink(url):
    zoom_regex = r'^(https?:\/\/)?([\w-]+\.)?zoom\.us\/(j|s)\/\d+(\?pwd=[\w-]+)?$'
    return bool(re.match(zoom_regex, url))

@swagger_auto_schema(method="put", tags=["Profile"])
@api_view(["PUT"])
@permission_classes([IsAuthenticated])
@login_required
def update_profile(request):
    """Updates details of a logged in user"""
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    is_student_tutor = is_student(request.user) and is_tutor(request.user)
    is_tutor_admin = is_tutor(request.user) and is_supervisor(request.user)
    session_role = request.session.get("user_role", "Student")  # Default to 'Student'
    print(request.data)

    if is_tutor(user):
        tutor = Tutors.objects.get(auth_user=request.user.id)
        default_location = request.data["default_location"][0]
        if default_location == "N":
            default_location = "No Default Location"
        print(default_location)
        zoom_link = request.data["zoom_link"]
        if tutor.default_location != default_location:
            if default_location == "No Default Location":
                tutor.default_location = None
            else:
                tutor.default_location = Locations.objects.filter(name=default_location).first()
        print(default_location)
        if tutor.zoom_link != zoom_link:
            if not isValidZoomLink(zoom_link):
                error = "Invalid Zoom Link"
                return Response(
                    {
                        "user_first_name": user.first_name,
                        "is_student_tutor": is_student_tutor,
                        "session": session,
                        "user_role": session_role,
                        "is_tutor_admin": is_tutor_admin,
                        "is_admin": is_admin,
                        "user_full_name": user.first_name + " " + user.last_name,
                        "email": user.email,
                        "default_location": default_location,
                        "zoom_link": zoom_link,
                        "locations": locations_list,
                        "error": error,
                    },
                    status=status.HTTP_200_OK,
                )
            else:
                tutor.zoom_link = zoom_link
        tutor.save()
    locations_list = [
        {
            f"{location.name}"
        }
        for location in Locations.objects.filter(active=True).exclude(name=default_location)
    ]
    if "profile_picture" in request.data:
        match = re.search(r"avatar(\d+)\.png", request.data["profile_picture"])

        if match:
            avatar_number = int(match.group(1))  # Convert to integer if needed
            print(avatar_number)
            auth_user = AuthUser.objects.get(id=request.user.id)
            avatar_exists = Avatars.objects.filter(
                auth_user=auth_user, avatar_id=avatar_number
            )
            if avatar_exists:
                return Response(
                    {
                        "user_first_name": user.first_name,
                        "is_student_tutor": is_student_tutor,
                        "session": session,
                        "user_role": session_role,
                        "is_tutor_admin": is_tutor_admin,
                        "is_admin": is_admin,
                        "user_full_name": user.first_name + " " + user.last_name,
                        "email": user.email,
                        "default_location": default_location,
                        "zoom_link": zoom_link,
                        "locations": locations_list
                    },
                    status=status.HTTP_200_OK,
                )
            avatar = Avatars(auth_user=auth_user, avatar_id=avatar_number)
            avatar.save()
    else:
        user_full_name = request.data["user_full_name"]
        name_parts = user_full_name.split(" ", 1)
        user_first_name = name_parts[0]
        user_last_name = name_parts[1] if len(name_parts) > 1 else ""
        email = request.data["email"]
        email_exists = (
            User.objects.filter(email=email)
            .exclude(username=request.user.username)
            .exists()
        )
        if user.email != email:
            if email_exists:
                error = "Email already exists"
                return Response(
                    {
                        "user_first_name": user.first_name,
                        "is_student_tutor": is_student_tutor,
                        "session": session,
                        "user_role": session_role,
                        "is_tutor_admin": is_tutor_admin,
                        "is_admin": is_admin,
                        "user_full_name": user.first_name + " " + user.last_name,
                        "email": user.email,
                        "default_location": default_location,
                        "zoom_link": zoom_link,
                        "locations": locations_list,
                        "error": error,
                    },
                    status=status.HTTP_200_OK,
                )
            else:
                user.email = email
        if user.first_name != user_first_name:
            user.first_name = user_first_name
        if user.last_name != user_last_name:
            user.last_name = user_last_name
        user.save()
        print("in else")
    return Response(
        {
            "user_first_name": user.first_name,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": session_role,
            "is_tutor_admin": is_tutor_admin,
            "is_admin": is_admin,
            "user_full_name": user.first_name + " " + user.last_name,
            "email": user.email,
            "default_location": default_location,
            "zoom_link": zoom_link,
            "locations": locations_list
        },
        status=status.HTTP_200_OK,
    )
