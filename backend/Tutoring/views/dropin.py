from datetime import datetime
from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .schedule_tutor_availability import DAY_MAPPING
from ..models import (
    User,
    Students,
    Tutors,
    Courses,
    Tutorcourses,
    Studentcourses,
    StudentQueue,
    TutorDuty,
    Locations,
    AuthUser
)
from rest_framework import status
from django.contrib.auth.decorators import login_required
from django.db.models import Max
from django.db import IntegrityError
from .role import is_supervisor, is_tutor, is_student



@swagger_auto_schema(method="get", tags=["DropIn"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def dropin_queue(request):
    """
    Returns all of the students and the tutors in the dropin
    for a specified location or course based on the user's role.
    Also, bc db structure is annoying and tutors have uids, checks to see if the requester
    is in the queue with tons of logic 
    """
    print("Gathering queue data...")

    course_id = request.GET.get('course_id')
    location_id = request.GET.get('location_id')
    user_role = request.session.get("user_role", "Student")
    user = AuthUser.objects.get(id=request.user.id)
    inStudentQueue = False
    onDuty = False  
    print(f"COURSE: {course_id}, LOCATION: {location_id}, USER ROLE: {user_role}")

    if not course_id and not location_id:
        return Response({'error': 'Course ID or Location ID is required'}, status=400)

    try:
        if course_id:
            course = Courses.objects.select_related('location').get(courseid=course_id)
            location_id = course.location.id  # Get the location ID from course if provided
        elif location_id:
            location = Locations.objects.get(id=location_id)  # Assuming you have a Location model
    except (Courses.DoesNotExist, Locations.DoesNotExist) as e:
        print("Error fetching course or location:", e)
        return Response({'error': 'Course or Location not found'}, status=404)

    # If user is a student, fetch by course
    if user_role == 'Student':
        try:
            student = Students.objects.get(auth_user=user)
        except Students.DoesNotExist:
            print("Student record not found for user.")
            student = None

        # Get all students in queue first
        student_queryset = StudentQueue.objects.filter(course_id=course_id).select_related('student', 'tutor').order_by('position')
        students = list(student_queryset.values('id', 'student__firstname', 'position', 'tutor__firstname', 'description', 'question'))

        # Check if current student is in the queryset (in Python, not DB)
        if student:
            inStudentQueue = any(entry.student_id == student.uid for entry in student_queryset)

        tutors = list(TutorDuty.objects.filter(location_id=location_id)
                    .values('id', 'tutor__firstname', 'helping', 'tutor__uid'))

    elif user_role == 'Tutor':
        try:
            tutor = Tutors.objects.get(auth_user=user)
        except Tutors.DoesNotExist:
            print("Tutor record not found for user.")
            tutor = None

        student_queryset = StudentQueue.objects.filter(course__location=location_id).select_related('student', 'tutor').order_by('position')
        students = list(student_queryset.values('id', 'student__firstname', 'position', 'tutor__firstname', 'description', 'question'))

        tutor_queryset = TutorDuty.objects.filter(location_id=location_id).select_related('tutor')
        tutors = list(tutor_queryset.values('id', 'tutor__firstname', 'helping', 'tutor__uid'))

        if tutor:
            onDuty = any(entry.tutor_id == tutor.uid for entry in tutor_queryset)
            print(f"ON DUTY??: {onDuty}")

    else:
        return Response({'error': 'User role is not valid for this request'}, status=400)
    
    

    print(f"Students: {students}")
    print(f"Tutors: {tutors}")

    return Response({'students': students, 'tutors': tutors, 'inStudentQueue': inStudentQueue, 'OnDuty': onDuty})




@swagger_auto_schema(method="get", tags=["DropIn"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def dropin_courses(request):
    """
    Used for drop-in courses. 
    """
    print("INSIDE DROPIN FETCH COURSES")

    if not is_student(request.user):
        return Response(
            {"error": "Permission denied: You are not a student"}, status=403
        )
    
    user_role = request.session.get("user_role", "Student")
    course_list = {}
    print("here")

    if user_role == "Admin":
        return Response(
            {"error": "Permission denied: You are not a student or tutor"}, status=403
        )
    elif user_role == "Student":
        # Gather student enrolled courses
        student = Students.objects.get(auth_user=request.user.id)
        student_courses = Studentcourses.objects.filter(studentid=student.uid)
        for sc in student_courses:
            course = Courses.objects.get(courseid=sc.courseid.courseid)
            course_list[course.courseid] = course.coursename
    elif user_role == "Tutor":
        return Response(
            {"error": "Permission denied: You are not a student"}, status=403
        )
    
    print(course_list)

    return Response(
        {
            "courses": course_list,
        },
        status=status.HTTP_200_OK,
    )


@swagger_auto_schema(method="get", tags=["DropIn"])
@api_view(["GET"])
@login_required
@permission_classes([IsAuthenticated])
def dropin_locations(request):
    """
    Used for drop-in locations. 
    """
    print("INSIDE DROPIN FETCH LOCATIONS")

    if not is_tutor(request.user):
        return Response(
            {"error": "Permission denied: You are not a tutor"}, status=403
        )
    
    user_role = request.session.get("user_role")
    user = AuthUser.objects.get(id=request.user.id)
    locations = {}

    if user_role == "Tutor":
        # Gather Tutored locations
        tutor = Tutors.objects.get(auth_user=user)
        tutor_courses = Tutorcourses.objects.filter(tutorid=tutor)
        tutor_locations = Locations.objects.filter(
            id__in=Courses.objects.filter(
                courseid__in=tutor_courses.values('courseid')
            ).values_list('location_id', flat=True).distinct()
        )
        for location in tutor_locations:
            locations[location.id] = location.name
            
    else:
        return Response(
            {"error": "Permission denied: You are not a tutor"}, status=403
        )
    print(locations)
    return Response(
        {
            "locations": locations,
        },
        status=status.HTTP_200_OK,
    )



@api_view(["POST"])
@login_required
@permission_classes([IsAuthenticated])
def join_queue(request):
    """
    Adds a student to the queue for a selected location with position at the end of the queue.
    """
    user = AuthUser.objects.get(id=request.user.id)
    # MUST BE STUDENT
    try:
        student = Students.objects.get(auth_user=user)
    except Students.DoesNotExist:
        return Response({"error": "You must be a student to join the queue."}, status=400)

    selected_course_id = request.data.get("selected_course_id")
    description = request.data.get("description")
    question = request.data.get("question")
    print(selected_course_id)
    print(description)
    print(question)
    
    if not selected_course_id:
        return Response({"error": "Course ID is required"}, status=400)

    try:
        course = Courses.objects.get(courseid=selected_course_id)
    except Courses.DoesNotExist:
        return Response({"error": "Course not found."}, status=404)

    # Find the current highest position in the queue for this location
    last_position = StudentQueue.objects.filter(course=course).aggregate(Max('position'))['position__max']
    
    # Set the student's position to the next available position in the queue
    position = last_position + 1 if last_position is not None else 1

    try:
        StudentQueue.objects.create(
            student=student,
            course=course,
            position=position,
            tutor=None,  # Tutor is initially set to None
            question=question,
            description=description
        )
    except Exception as e:
        # Return an error response if the entry could not be created
        return Response({"error": f"Failed to add student to the queue. {str(e)}"}, status=500)

    return Response({"message": "Successfully added to the queue", "position": position}, status=200)


@api_view(["POST"])
@login_required
@permission_classes([IsAuthenticated])
def leave_queue(request):
    """
    Removes a student from the queue...
    """
    user = AuthUser.objects.get(id=request.user.id)
    try:
        student = Students.objects.get(auth_user=user)
    except Students.DoesNotExist:
        return Response({"error": "You must be a student to modify the queue."}, status=400)

    selected_course_id = request.data.get("selected_course_id")  # Get the selected course ID

    if not selected_course_id:
        return Response({"error": "Course ID is required"}, status=400)

    try:
        course = Courses.objects.get(courseid=selected_course_id)  # Get course by ID
    except Courses.DoesNotExist:
        return Response({"error": "Course not found."}, status=404)

    # Check if the student is in the queue for this course
    try:
        queue_entry = StudentQueue.objects.get(student=student, course=course)  # Get the queue entry for student and course
    except StudentQueue.DoesNotExist:
        return Response({"error": "Student is not in the queue for this course."}, status=404)

    # Remove the student from the queue
    queue_entry.delete()

    return Response({"message": "Successfully removed from the queue."}, status=200)

    
@api_view(["POST"])
@login_required
@permission_classes([IsAuthenticated])
def join_duty(request):
    """
    Adds a tutor to duty
    """
    print("ENTER DUTY")
    try:
        user = AuthUser.objects.get(id=request.user.id)
        tutor = Tutors.objects.get(auth_user=user)
    except Tutors.DoesNotExist:
        return Response({"error": "You must be a Tutor to go on duty."}, status=400)
    except AuthUser.DoesNotExist:
        return Response({"error": "User not found."}, status=404)

    location_id = request.data.get("location")
    if not location_id:
        return Response({"error": "Missing location ID."}, status=400)

    try:
        location = Locations.objects.get(id=location_id)
    except Locations.DoesNotExist:
        return Response({"error": "Location not found."}, status=404)

    existing_duty = TutorDuty.objects.filter(tutor=tutor).first()
    if existing_duty:
        return Response({
            "error": f"Already on duty at {existing_duty.location.name}. "
                     f"Leave duty there before going on duty here."
        }, status=400)

    try:
        TutorDuty.objects.create(tutor=tutor, location=location)
        return Response({'message': 'Tutor added to duty queue successfully.'}, status=201)
    except IntegrityError as e:
        return Response({'error': 'Could not go on duty due to a system error.'}, status=500)

    

@api_view(["POST"])
@login_required
@permission_classes([IsAuthenticated])
def leave_duty(request):
    """
    Removes a tutor from duty
    """
    print("LEAVE DUTY")
    try:
        user = AuthUser.objects.get(id=request.user.id)
        tutor = Tutors.objects.get(auth_user=user)
    except Tutors.DoesNotExist:
        return Response({"error": "You must be a Tutor to go off duty."}, status=400)
    except AuthUser.DoesNotExist:
        return Response({"error": "User not found."}, status=404)

    # Get the location ID from the request data
    locationId = request.data.get("location")

    # Check if the tutor is on duty at this location
    tutor_duty = TutorDuty.objects.filter(tutor=tutor, location=locationId).first()
    
    if not tutor_duty:
        return Response({'message': 'You are not on duty at this location.'}, status=400)
    
    # Remove the tutor from duty
    tutor_duty.delete()
    return Response({'message': 'Tutor removed from duty queue successfully.'}, status=200)
    

@api_view(['POST'])
@login_required
@permission_classes([IsAuthenticated])
def remove_student_from_queue(request):
    '''
    Given queue entry id, removes that row from the queue
    '''
    queue_id = request.data.get('queue_id')
    print(f"Trying to remove queue id: {queue_id}")

    if not queue_id:
        return Response({"error": "Missing queue_id"}, status=400)

    try:
        queue_entry = StudentQueue.objects.get(id=queue_id)

        if queue_entry.tutor:
            # If being helped before being removed, free that tutor
            duty_entry = TutorDuty.objects.get(tutor=queue_entry.tutor)
            duty_entry.helping = False
            duty_entry.save()

        queue_entry.delete()
        return Response({"message": "Student removed from queue"}, status=200)
    except StudentQueue.DoesNotExist:
        return Response({"error": "Queue entry not found"}, status=404)
    except TutorDuty.DoesNotExist:
        return Response({"error": "Could not free Tutor Duty Entry as it wasn't found"}, status=404)
    

@api_view(['POST'])
@login_required
@permission_classes([IsAuthenticated])
def help_student(request):
    '''
    Assigns a TA to start helping a student
    '''
    queue_id = request.data.get('queue_id')
    print(f"Trying to help queue id: {queue_id}")

    if not queue_id:
        return Response({"error": "Missing queue_id"}, status=400)

    try:
        user = AuthUser.objects.get(id=request.user.id)
        tutor = Tutors.objects.get(auth_user=user)
        queue_entry = StudentQueue.objects.get(id=queue_id)
        duty_entry = TutorDuty.objects.get(tutor=tutor)

        # Update the queue entry to assign the tutor
        queue_entry.tutor = tutor
        queue_entry.save()

        # Update the tutor duty entry to mark as helping
        duty_entry.helping = True
        duty_entry.save()

        return Response({"message": "Tutor is now helping the student"}, status=200)
    
    except Tutors.DoesNotExist:
        print("1")
        return Response({"error": "Tutor non existent."}, status=400)
    except AuthUser.DoesNotExist:
        print("2")
        return Response({"error": "User not found."}, status=404)
    except StudentQueue.DoesNotExist:
        print("3")
        return Response({"error": "Queue entry not found"}, status=404)
    except TutorDuty.DoesNotExist:
        print("4")
        return Response({"error": "Tutor duty entry not found"}, status=404)
    

@api_view(['POST'])
@login_required
@permission_classes([IsAuthenticated])
def stop_helping_student(request):
    '''
    Removes student from TA helping
    '''
    queue_id = request.data.get('queue_id')
    print(f"Trying to stop helping queue id: {queue_id}")

    if not queue_id:
        return Response({"error": "Missing queue_id"}, status=400)

    try:
        user = AuthUser.objects.get(id=request.user.id)
        tutor = Tutors.objects.get(auth_user=user)
        queue_entry = StudentQueue.objects.get(id=queue_id)
        duty_entry = TutorDuty.objects.get(tutor=tutor)

        # Update the queue entry to assign the tutor
        queue_entry.tutor = None
        queue_entry.save()

        # Update the tutor duty entry to mark as helping
        duty_entry.helping = False
        duty_entry.save()

        return Response({"message": "Tutor is now helping the student."}, status=200)
    
    except Tutors.DoesNotExist:
        print("11")
        return Response({"error": "Tutor non existent."}, status=400)
    except AuthUser.DoesNotExist:
        print("12")
        return Response({"error": "User not found."}, status=404)
    except StudentQueue.DoesNotExist:
        print("123")
        return Response({"error": "Queue entry not found"}, status=404)
    except TutorDuty.DoesNotExist:
        print("1123")
        return Response({"error": "Tutor duty entry not found"}, status=404)