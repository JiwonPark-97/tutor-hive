from datetime import datetime
from drf_yasg import openapi
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_yasg.utils import swagger_auto_schema
from .schedule_tutor_availability import DAY_MAPPING
from ..models import (
    User,
    Students,
    Tutors,
    Courses,
    Tutorcourses,
    Studentcourses,
)
from rest_framework import status
from django.contrib.auth.decorators import login_required
from .role import is_supervisor, is_tutor, is_student


@swagger_auto_schema( method='get',
    operation_description="Fetch tutor availability filtered by course name.",
    tags=["Tutor Calendar"],
    manual_parameters=[
        openapi.Parameter(
            'coursename',  # Parameter name
            openapi.IN_QUERY,  # This is a query parameter (?coursename=Algorithms)
            description="Filter tutors by course name",
            type=openapi.TYPE_STRING,
            required=False  # Optional parameter
        ),
    ],
    responses={200: "Tutor Calendar Fetched Successfully"}
)
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def tutor_courses(request):
    """
    Fetches all courses a student is enrolled in
    """
    if not is_student(request.user):
        print("here no permission section")
        return Response(
            {"error": "Permission denied: You are not a student."}, status=403
        )
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user = User.objects.get(id=request.user.id)
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True

    user_role = request.session.get("user_role", "Student")

    print(request.user.id)
    student = Students.objects.get(auth_user=request.user.id)
    print(student)
    student_courses = Studentcourses.objects.filter(studentid=student.uid)
    course_list = []
    for sc in student_courses:
        course = Courses.objects.get(courseid=sc.courseid.courseid)
        course_list.append(course.coursename)
    if request.GET.get("coursename") is not None:
        requested_courses = request.GET.get("coursename")
        print("requested_courses:", requested_courses)
        availibilities = get_tutor_availabilities(requested_courses, request.user.id)
        print(availibilities)
        return Response(
            {
                "user_firstName": user.first_name,
                "is_student_tutor": is_student_tutor,
                "session": session,
                "user_role": user_role,
                "is_admin": is_admin,
                "is_tutor_admin": is_tutor_admin,
                "courses": course_list,
                "availibilities": availibilities,
            },
            status=status.HTTP_200_OK,
        )
    return Response(
        {
            "user_firstName": user.first_name,
            "is_student_tutor": is_student_tutor,
            "session": session,
            "user_role": user_role,
            "is_admin": is_admin,
            "is_tutor_admin": is_tutor_admin,
            "courses": course_list,
        },
        status=status.HTTP_200_OK,
    )


def get_tutor_availabilities(coursename, user):
    """Fetches all tutor availabilities according to the courses selected"""
    coursename_list = [course.strip() for course in coursename.split(",")]
    available_times = []
    availabilities = []
    info = {}
    ids = {}
    current_weekday = datetime.today().weekday()
    for course in coursename_list:
        course_id = Courses.objects.get(coursename=course)
        tutor_courses = Tutorcourses.objects.filter(courseid=course_id)
        for tutor_course in tutor_courses:
            student_exists = Students.objects.get(auth_user=user)
            tutor_exists = Tutors.objects.get(auth_user=tutor_course.tutorid.auth_user)
            # print(tutor_exists.auth_user)
            if student_exists.auth_user == tutor_exists.auth_user:
                print("student exists")
                continue
            available_times.extend(tutor_course.tutorid.tutoravailability_set.all())
            tutor = Tutors.objects.get(uid=tutor_course.tutorid.uid)
            tutor_course_info = info.get(f"{tutor.firstname} {tutor.lastname}", [])
            tutor_course_info.append(f"{course_id.abbr} {course_id.coursenum}")
            # Update the dictionary with the unique course info
            info[f"{tutor.firstname} {tutor.lastname}"] = list(set(tutor_course_info))
            ids[tutor.uid] = tutor.firstname + " " + tutor.lastname
    available_times_distinct = list(set(available_times))

    for availability in available_times_distinct:
        print(availability.datofweek)
        day_of_week = DAY_MAPPING.get(availability.datofweek, None)
        if day_of_week is None:
            continue  # Skip if the day is not in DAY_MAPPING
        # event_date = None

        # if (day_of_week - current_weekday) < 0:
        #     if day_of_week == 0:
        #         day_of_week = current_weekday
        #     event_date = datetime.today() - timedelta(days=day_of_week)
        #     print(day_of_week)
        #     print("if", event_date)
        # else:
        #     event_date = datetime.today() + timedelta(days=current_weekday)
        #     print("else", event_date)

        start_time = availability.starttime.strftime("%H:%M:%S")
        end_time = availability.endtime.strftime("%H:%M:%S")
        tutor_name = None
        for id in ids:
            if id == availability.tutorid.uid:
                tutor_name = ids[id]
        print(tutor_name)
        courses_taught = ", ".join(
            info.get(tutor_name, [])
        )  # Get the list of courses and join them
        print(courses_taught)
        title = f"{tutor_name}: {courses_taught}"
        availabilities.append(
            {
                "daysOfWeek": [day_of_week],
                "startTime": start_time,
                "endTime": end_time,
                "startRecur": "2025-01-06",
                "endRecur": "2025-04-30",
                "title": title,
                "location": "TBD-ZOOM",
            }
        )
    print(availabilities)
    return availabilities
