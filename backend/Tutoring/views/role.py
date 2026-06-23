from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..models import User, Tutors, Students
from rest_framework import status
from django.contrib.auth.decorators import login_required
from drf_yasg.utils import swagger_auto_schema


def is_student(user):
    if user.groups.filter(name="Student").exists():
        return Students.objects.get(auth_user__username=user).active
    return False


def is_tutor(user):
    if user.groups.filter(name="Tutor").exists():
        return Tutors.objects.get(auth_user__username=user).active
    return False


def is_supervisor(user):
    return user.is_superuser


@swagger_auto_schema(method="get", tags=["Role"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def role(request):
    """Fetches current role details of logged in user"""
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
    # if request.method == "POST":
    #     user_role = request.data.get("role", "")
    #     print(user_role)
    #     request.session['user_role'] = user_role
    #     if user_role == "Student":
    #         session = True
    #     elif user_role == "Tutor":
    #         session = False
    #     elif user_role == "Admin":
    #         is_admin = True
    user_role = request.session.get("user_role", "Student")
    return Response(
        {
            "user_firstName": user_firstName,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
        },
        status=status.HTTP_200_OK,
    )


@swagger_auto_schema(method="get", tags=["Role"])
@swagger_auto_schema(method="post", tags=["Role"])
@api_view(["GET", "POST"])
@login_required
@permission_classes([IsAuthenticated])
def set_role(request):
    """Changes role of logged in user (can only change to roles available to them)"""
    print("Setting role...")
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    potential_role = None

    if request.method == "POST":
        request.session["user_role"] = request.data.get("role", "")
        if is_supervisor(user) and is_tutor(user):
            is_tutor_admin = True
            if request.session["user_role"] == "Tutor":
                potential_role = "Admin"
            else:
                is_admin = True
                potential_role = "Tutor"
                print("Potential role: ", potential_role)
        elif is_tutor(user) and is_student(user):
            is_student_tutor = True
            if request.session["user_role"] == "Tutor":
                potential_role = "Student"
            else:
                potential_role = "Tutor"
        return Response(
            {
                "user_firstName": user.first_name,
                "is_student_tutor": is_student_tutor,
                "session": session,
                "user_role": request.session["user_role"],
                "is_admin": is_admin,
                "is_tutor_admin": is_tutor_admin,
                "potential_role": potential_role,
            },
            status=status.HTTP_200_OK,
        )

    print("Is admin-tutor: ", is_supervisor(user) and is_tutor(user))
    if is_supervisor(user) and is_tutor(user):
        request.session["user_role"] = "Admin"
        is_tutor_admin = True
        is_admin = True
        session = False
        potential_role = "Tutor"
        print("Potential role: ", potential_role)
    elif is_tutor(user) and is_student(user):
        is_student_tutor = True
        request.session["user_role"] = "Student"
        session = True
        potential_role = "Tutor"
    elif is_supervisor(user):
        request.session["user_role"] = "Admin"
        is_admin = True
        session = False
    elif is_student(user):
        request.session["user_role"] = "Student"
        session = True
    elif is_tutor(user):
        request.session["user_role"] = "Tutor"
        session = False
    return Response(
        {
            "user_firstName": user.first_name,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": request.session["user_role"],
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
            "potential_role": potential_role,
        },
        status=status.HTTP_200_OK,
    )
