from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .admin import admin_dashboard
from .view_appointments import get_student_appointments, get_tutor_appointments
from ..models import User
from rest_framework import status
from django.contrib.auth.decorators import login_required
from .role import is_supervisor, is_tutor, is_student
from drf_yasg.utils import swagger_auto_schema


@swagger_auto_schema(method="get", tags=["Dashboard"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def dashboard(request):
    """Get all upcoming appointments for Students and Tutors. For Admins, shows the current status of the tutoring center"""
    user = User.objects.get(id=request.user.id)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False

    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    user_role = request.session.get("user_role", "Student")
    print("dashboard:", user_role)
    if user_role == "Student":
        if not is_student(request.user):
            return Response(
                {"error": "Permission denied: You are not a student."}, status=403
            )
        session = True
        dashboard_content = get_student_appointments(request.user.id)
        print(dashboard_content)
        print("student")
    elif user_role == "Tutor":
        if not is_tutor(request.user):
            return Response(
                {"error": "Permission denied: You are not a tutor."}, status=403
            )
        session = False
        dashboard_content = get_tutor_appointments(request.user.id)
        print("tutor")
    elif user_role == "Admin":
        if not request.user.is_superuser:
            return Response(
                {"error": "Permission denied: You are not a superuser."}, status=403
            )
        is_admin = True
        print("admin")
        return admin_dashboard(request)
    return Response(
        {
            "user_firstName": user.first_name,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "content": dashboard_content,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
        },
        status=status.HTTP_200_OK,
    )
