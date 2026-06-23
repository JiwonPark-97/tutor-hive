from django.db.models import Subquery, Value
from django.db.models.functions import Coalesce
from rest_framework.decorators import api_view, permission_classes
from .email_confirmation import send_appointment_cancellation_email
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..models import (
    AuthUser,
    AuthUserGroups,
    User,
    Appointments,
    Students,
    Tutors,
    Admins,
    Tutorapptavailability,
    Tutoravailability,
    Tutorcourses,
    Studentcourses
)
from rest_framework import status
from django.contrib.auth.decorators import login_required
from drf_yasg.utils import swagger_auto_schema


def get_uid(auth_user):
    """
    Gets the uid of the atuh_user.
    """
    # Subqueries to find the UID in the respective tables
    student_uid = Students.objects.filter(auth_user=auth_user).values("uid")[:1]
    tutor_uid = Tutors.objects.filter(auth_user=auth_user).values("uid")[:1]
    admin_uid = Admins.objects.filter(auth_user=auth_user).values("uid")[:1]

    # Fetch the user and annotate with the correct UID
    user = (
        User.objects.filter(id=auth_user.id)
        .annotate(
            uid=Coalesce(
                Subquery(student_uid),  # Check Students first
                Subquery(tutor_uid),  # Then Tutors
                Subquery(admin_uid),  # Then Admins
                Value(None),  # Default to None if not found
            )
        )
        .first()
    )
    return user.uid


@swagger_auto_schema(method="get", tags=["Admin"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def add_user_role(request, username, newrole):
    """
    Checks that the user is an admin; if the are, adds the new role to
    the user with the given username.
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

    auth_user = AuthUser.objects.get(username=username)
    u_id = get_uid(auth_user)
    print("UID: ", u_id)

    if newrole == "Admin":
        return add_admin_role(auth_user, u_id)
    elif newrole == "Tutor":
        return add_tutor_role(auth_user, u_id)
    elif newrole == "Student":
        return add_student_role(auth_user, u_id)

    return Response(status=status.HTTP_204_NO_CONTENT)


@swagger_auto_schema(method="get", tags=["Admin"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def remove_user_role(request, username, oldrole):
    """
    Checks that the user is an admin; if the are, removes the old role from
    the user with the given username.
    """
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    auth_user = AuthUser.objects.get(username=username)
    u_id = get_uid(auth_user)
    if user_role != "Admin":
        return Response(status=status.HTTP_204_NO_CONTENT)
    print("UID: ", u_id)
    remove_user_role_backend(u_id, oldrole, auth_user)
    return Response(status=status.HTTP_200_OK)


def remove_user_role_backend(u_id, oldrole, auth_user):
    print("Removing", oldrole, "role.")
    if oldrole == "Admin":
        Admins.objects.filter(auth_user_id=auth_user).delete()
        auth_user.is_superuser = False
        auth_user.save()
    elif oldrole == "Tutor":
        appointments = Appointments.objects.filter(tutorid=u_id, status="Scheduled")
        for appointment in appointments:
            send_appointment_cancellation_email(appointment)
        appointments.update(
            status="Cancelled"
        )
        tutor = Tutors.objects.filter(auth_user_id=auth_user).first()
        print(tutor)
        print(tutor.active)
        tutor.active = False
        Tutorcourses.objects.filter(tutorid=tutor).delete()
        Tutoravailability.objects.filter(tutorid=tutor).delete()
        Tutorapptavailability.objects.filter(tutorid=tutor).delete()
        tutor.save()
        AuthUserGroups.objects.filter(user_id=auth_user, group_id=1).delete()
    elif oldrole == "Student":
        exists_in_tutors = Tutors.objects.filter(uid=u_id).exists()
        exists_in_admins = Admins.objects.filter(uid=u_id).exists()
        print("Admins:", Admins.objects.all())
        print("Is admin:", exists_in_admins)
        if exists_in_tutors or exists_in_admins:
            student = Students.objects.filter(auth_user_id=auth_user).first()
            student.active = False
            Studentcourses.objects.filter(studentid=student).delete()
            student.save()
            appointments = Appointments.objects.filter(studentid=u_id, status="Scheduled")
            for appointment in appointments:
                send_appointment_cancellation_email(appointment)
            appointments.update(
                status="Cancelled"
            )
            AuthUserGroups.objects.filter(user_id=auth_user, group_id=2).delete()
            return Response(status=status.HTTP_200_OK)

    exists_in_students = Students.objects.filter(auth_user=auth_user, active=True).exists()
    exists_in_tutors = Tutors.objects.filter(auth_user=auth_user, active=True).exists()
    exists_in_admins = Admins.objects.filter(auth_user=auth_user).exists()

    if not exists_in_students and not exists_in_tutors and not exists_in_admins:
        return add_student_role(auth_user, u_id)


def add_admin_role(auth_user, uid):
    """
    Adds the admin role to the given auth_user with the given uid.
    """
    Admins.objects.create(
        uid=uid,
        firstname=auth_user.first_name,
        lastname=auth_user.last_name,
        auth_user_id=auth_user.id,
    )
    print(Admins.objects.all())
    auth_user.is_superuser = True
    auth_user.save()
    if Students.objects.filter(auth_user=auth_user, active=True).exists():
        remove_user_role_backend(uid, "Student", auth_user)
    return Response(status=status.HTTP_200_OK)


def add_tutor_role(auth_user, uid):
    """
    Adds the tutor role to the given auth_user with the given uid.
    """
    tutor = Tutors.objects.filter(uid=uid).first()
    print(tutor)
    if tutor:
        tutor.active = True
        tutor.save()
    else:
        Tutors.objects.create(
            uid=uid,
            firstname=auth_user.first_name,
            lastname=auth_user.last_name,
            auth_user_id=auth_user.id,
            active=True
        )
    AuthUserGroups.objects.create(user_id=auth_user.id, group_id=1)
    return Response(status=status.HTTP_200_OK)


def add_student_role(auth_user, uid):
    """
    Adds the student role to the given auth_user with the given uid.
    """
    print("Adding student: ", uid)
    student = Students.objects.filter(uid=uid).first()
    print(student)
    if student:
        student.active = True
        student.save()
    else:
        Students.objects.create(
            uid=uid,
            firstname=auth_user.first_name,
            lastname=auth_user.last_name,
            auth_user_id=auth_user.id,
            active=True
        )
    AuthUserGroups.objects.create(user_id=auth_user.id, group_id=2)
    if Admins.objects.filter(auth_user=auth_user).exists():
        remove_user_role_backend(uid, "Admin", auth_user)
    return Response(status=status.HTTP_200_OK)
