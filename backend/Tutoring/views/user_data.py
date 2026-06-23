from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..models import User
from rest_framework import status
from django.contrib.auth.decorators import login_required
from .role import is_supervisor, is_tutor, is_student
from drf_yasg.utils import swagger_auto_schema


@swagger_auto_schema(method="get", tags=["User Data"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def user_data(request):
    """Get's the current user's data"""
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user = User.objects.get(id=request.user.id)
    # if is_supervisor(user) and is_tutor(user):
    #     is_tutor_admin = True
    # if is_tutor(user) and is_student(user):
    #     is_student_tutor = True

    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
        session = False
        if request.session["user_role"] == "Admin":
            is_admin = True
    elif is_tutor(user) and is_student(user):
        is_student_tutor = True
        session = True
    elif is_supervisor(user):
        is_admin = True
        session = False
    elif is_student(user):
        session = True
    elif is_tutor(user):
        session = False

    user_role = request.session.get("user_role", "Student")
    print(user_role)
    return Response(
        {
            "user_firstName": user.first_name,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
        },
        status=status.HTTP_200_OK,
    )
