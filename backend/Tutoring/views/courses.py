from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .role import is_supervisor, is_tutor, is_student
from ..models import Students, Tutors, Courses, Tutorcourses, Studentcourses, Appointments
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


@swagger_auto_schema(method="get", tags=["Course"])
# @swagger_auto_schema(method="put", tags=["Course"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def get_courses(request):
    """
    Gets the courses for the corresponding user.
    If the user is a student, gets all courses, and marks whether
    the student is currently enrolled in the course.
    If the user is a tutor, gets all courses, and marks whether
    the tutor is able to tutor the course.
    If the user is an admin, gets all courses.
    """
    auth_user = request.user
    print("User:", auth_user)
    user_firstName, is_student_tutor, session, is_tutor_admin, is_admin, user_role = (
        get_header_vars(request)
    )
    if user_role == "Admin":
        if not request.user.is_superuser:
            return Response(
                {"error": "Permission denied: You are not a superuser"}, status=403
            )
        return get_admin_courses(
            user_firstName,
            is_student_tutor,
            session,
            is_tutor_admin,
            is_admin,
            user_role,
        )
    elif user_role == "Tutor":
        if not is_tutor(request.user):
            return Response(
                {"error": "Permission denied: You are not a tutor"}, status=403
            )
        return get_tutor_courses(
            auth_user,
            user_firstName,
            is_student_tutor,
            session,
            is_tutor_admin,
            is_admin,
            user_role,
        )
    else:
        if not is_student(request.user):
            return Response(
                {"error": "Permission denied: You are not a student"}, status=403
            )
        return get_student_courses(
            auth_user,
            user_firstName,
            is_student_tutor,
            session,
            is_tutor_admin,
            is_admin,
            user_role,
        )


def get_tutor_courses(
    auth_user,
    user_firstName,
    is_student_tutor,
    session,
    is_tutor_admin,
    is_admin,
    user_role,
):
    """
    auth_user must be a tutor.
    Gets all courses, and marks whether
    the tutor is able to tutor the course.
    """
    tutor = Tutors.objects.get(auth_user=auth_user.id)
    tutor_courses = Tutorcourses.objects.filter(tutorid=tutor.uid)
    course_ids = tutor_courses.values_list("courseid", flat=True)
    courses = Courses.objects.filter(courseid__in=course_ids)
    tutor_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "info": "Y",
        }
        for course in courses
    ]

    other_courses = Courses.objects.exclude(
        courseid__in=tutor_courses.values_list("courseid", flat=True)
    )
    other_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "info": "N",
        }
        for course in other_courses
    ]
    returning = tutor_courses_list + other_courses_list
    print(returning)
    return Response(
        {
            "content": returning,
            "user_firstName": user_firstName,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
        },
        status=status.HTTP_200_OK,
    )


def get_admin_courses(
    user_firstName, is_student_tutor, session, is_tutor_admin, is_admin, user_role
):
    """
    auth_user must be an admin.
    Gets all courses.
    """
    courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
        }
        for course in Courses.objects.filter(active=True)
    ]

    print(courses_list)
    return Response(
        {
            "content": courses_list,
            "user_firstName": user_firstName,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
        },
        status=status.HTTP_200_OK,
    )


def get_student_courses(
    auth_user,
    user_firstName,
    is_student_tutor,
    session,
    is_tutor_admin,
    is_admin,
    user_role,
):
    """
    auth_user must be a student.
    Gets all courses, and marks whether
    the student is currently taking the course.
    """
    student = Students.objects.get(auth_user=auth_user.id)
    student_courses = Studentcourses.objects.filter(studentid=student.uid)
    course_ids = student_courses.values_list("courseid", flat=True)
    courses = Courses.objects.filter(courseid__in=course_ids)
    student_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "info": "Y",
        }
        for course in courses
    ]

    other_courses = Courses.objects.exclude(
        courseid__in=student_courses.values_list("courseid", flat=True)
    )
    other_courses_list = [
        {
            "abbr": f"{course.abbr}",
            "number": f"{course.coursenum}",
            "name": f"{course.coursename}",
            "info": "N",
        }
        for course in other_courses
    ]
    returning = student_courses_list + other_courses_list
    print(returning)
    return Response(
        {
            "content": returning,
            "user_firstName": user_firstName,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
        },
        status=status.HTTP_200_OK,
    )


@swagger_auto_schema(method="get", tags=["Course"])
@swagger_auto_schema(method="post", tags=["Course"])
@api_view(["GET", "POST"])
@login_required
@permission_classes([IsAuthenticated])
def add_course(request, course_name):
    """
    Adds the course to the student or tutor.
    If the user is a student, adds the class as one the
    student is taking.
    If the user is a tutor, adds the class as one the
    tutor can tutor.
    """
    if not is_tutor(request.user) and not is_student(request.user):
        return Response(
            {"error": "Permission denied: You are not a student or a tutor."},
            status=403,
        )
    auth_user = request.user
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    if user_role == "Student":
        if not is_student(request.user):
            return Response(
                {"error": "Permission denied: You are not a student."}, status=403
            )
        return student_add_course(course_name, auth_user)
    elif user_role == "Tutor":
        if not is_tutor(request.user):
            return Response(
                {"error": "Permission denied: You are not a tutor."}, status=403
            )
        return tutor_add_course(course_name, auth_user)
    # else:
    #     return Response(status=status.HTTP_204_NO_CONTENT)


def student_add_course(course_name, auth_user):
    """
    Adds the class as one the
    student is taking.
    """
    print(course_name)
    student = Students.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Studentcourses.objects.create(courseid=course, studentid=student)
    return Response(status=status.HTTP_200_OK)


def tutor_add_course(course_name, auth_user):
    """
    Adds the class as one the
    tutor can tutor.
    """
    print(course_name)
    tutor = Tutors.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Tutorcourses.objects.create(courseid=course, tutorid=tutor)
    return Response(status=status.HTTP_200_OK)


@swagger_auto_schema(method="post", tags=["Course"])
@api_view(["POST"])
@login_required
@permission_classes([IsAuthenticated])
def admin_add_course(request):
    if not request.user.is_superuser:
        return Response(
            {"error": "Permission denied: You are not a superuser"}, status=403
        )
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    if user_role != "Admin":
        return Response(status=status.HTTP_204_NO_CONTENT)
    abbreviation = request.data.get("abbr")
    num = request.data.get("number")
    name = request.data.get("name")

    course = Courses.objects.filter(abbr=abbreviation, coursenum=num).first()
    if course:
        course.active = True
        course.coursename = name
        course.save()
    else:
        Courses.objects.create(abbr=abbreviation, coursenum=num, coursename=name)
    
    return Response(status=status.HTTP_200_OK)


@swagger_auto_schema(method="get", tags=["Course"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def remove_course(request, course_name):
    """
    Removes the course on behalf of the user.
    If the user is a student, removes the class from one the
    student is taking.
    If the user is a tutor, removes the class from one the
    tutor can tutor.
    If the user is an admin, removes the class from all students
    and tutors and from the possible courses.
    """
    auth_user = request.user
    user_role = request.session.get(
        "user_role", "Student"
    )  # default to Student if not set
    if user_role == "Admin":
        if not auth_user.is_superuser:
            return Response(
                {"error": "Permission denied: You are not a superuser"}, status=403
            )
        return admin_remove_course(course_name)
    elif user_role == "Tutor":
        if not is_tutor(auth_user):
            return Response(
                {"error": "Permission denied: You are not a tutor"}, status=403
            )
        return tutor_remove_course(course_name, auth_user)
    else:
        if not is_student(auth_user):
            return Response(
                {"error": "Permission denied: You are not a student"}, status=403
            )
        return student_remove_course(course_name, auth_user)


def student_remove_course(course_name, auth_user):
    """
    Removes the class from one the
    student is taking.
    """
    student = Students.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Studentcourses.objects.filter(
        courseid=course.courseid, studentid=student.uid
    ).delete()
    return Response(status=status.HTTP_200_OK)


def tutor_remove_course(course_name, auth_user):
    """
    Removes the class from one the
    tutor can tutor.
    """
    tutor = Tutors.objects.get(auth_user=auth_user.id)
    course = Courses.objects.get(coursename=course_name)
    Tutorcourses.objects.filter(courseid=course.courseid, tutorid=tutor.uid).delete()
    return Response(status=status.HTTP_200_OK)


def admin_remove_course(course_name):
    """
    Removes the class from all students
    and tutors and from the possible courses.
    """
    print(course_name)
    course = Courses.objects.get(coursename=course_name)
    Tutorcourses.objects.filter(courseid=course.courseid).delete()
    Studentcourses.objects.filter(courseid=course.courseid).delete()
    Courses.objects.filter(coursename=course_name).update(active=False)
    Appointments.objects.filter(courseid=course.courseid, status="Scheduled").update(status="Cancelled")
    return Response(status=status.HTTP_200_OK)
