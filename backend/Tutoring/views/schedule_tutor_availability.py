from datetime import datetime
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..models import User, Tutors, Tutorapptavailability, Locations
from rest_framework import status
from django.contrib.auth.decorators import login_required
from .role import is_supervisor, is_tutor, is_student
from drf_yasg.utils import swagger_auto_schema

DAY_MAPPING_REVERSE = {
    0: "Sun",
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thur",
    5: "Fri",
    6: "Sat",
}

DAY_MAPPING = {
    "Sun": 0,
    "Mon": 1,
    "Tue": 2,
    "Wed": 3,
    "Thur": 4,
    "Fri": 5,
    "Sat": 6,
}

def parse_time(time_string):
    try:
        # Remove the 'Z' and convert to datetime
        time_string = time_string.replace('“', '"').replace('”', '"')  # Replace curly quotes if any
        time_string = time_string.rstrip('Z')  # Remove the 'Z' at the end

        # If the string includes milliseconds, strip them out, or just use the time without milliseconds
        time_obj = datetime.strptime(time_string, "%H:%M:%S.%f" if '.' in time_string else "%H:%M:%S").time()
        return time_obj
    except Exception as e:
        print(f"Error parsing time: {e}")
        return None

@swagger_auto_schema(method='get', tags=["Tutor Schedule Availability"])
@swagger_auto_schema(method='put', tags=["Tutor Schedule Availability"])
@api_view(['GET', 'PUT'])
@login_required
@permission_classes([IsAuthenticated])
def get_tutor_availability(request):
    """Fetches the current availabilities of current logged in tutor and updates as tutor desires on the calendar"""
    if not is_tutor(request.user):
        return Response({"error": "Permission denied: You are not a tutor."}, status=403)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user = User.objects.get(id=request.user.id)
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
        
    user_role = request.session.get('user_role', 'Tutor')
    print(request.user.id)
    tutor = Tutors.objects.get(auth_user=request.user.id)
    print(tutor)
    if request.method == 'PUT':
        new_schedule = request.data
        print("New Schedule", new_schedule)
        for schedule in new_schedule:
            print("Schedule:",schedule)
            print(DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None))
            try:
                # Try to convert schedule["id"] to an integer
                schedule_id = int(schedule["id"])
                print("in if")  # Successfully parsed as int
                # Proceed with checking if the Tutorapptavailability exists
                if Tutorapptavailability.objects.filter(avid=schedule_id).exists():
                    time = Tutorapptavailability.objects.filter(
                        avid=schedule_id, 
                        tutorid=tutor.uid, 
                        datofweek=DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None),
                        starttime=parse_time(schedule["startTime"]), 
                        endtime=parse_time(schedule["endTime"]),
                        location = Locations.objects.filter(name=schedule["location"]).first()
                    )
                    if time:
                        continue
                    elif(DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0]) is None):
                            continue
                    existing_time_object = Tutorapptavailability.objects.get(avid=schedule_id)
                    existing_time_object.tutorid=tutor
                    existing_time_object.datofweek=DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None)
                    existing_time_object.starttime=parse_time(schedule["startTime"])
                    existing_time_object.endtime=parse_time(schedule["endTime"])
                    existing_time_object.location=Locations.objects.filter(name=schedule["location"]).first()
                    existing_time_object.save()
                    print("added")
            except ValueError:
                # If it's not parsable to int, it will go here
                print("in else")
                print(DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None))
                print(schedule)
                print(schedule["location"])
                new_time = Tutorapptavailability(
                    tutorid=tutor, 
                    datofweek=DAY_MAPPING_REVERSE.get(schedule["daysOfWeek"][0], None),
                    starttime=parse_time(schedule["startTime"]), 
                    endtime=parse_time(schedule["endTime"]),
                    location=Locations.objects.filter(name=schedule["location"]).first()
                )
                print(new_time.location)
                new_time.save()
                print("added")
        return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin}, status=status.HTTP_200_OK)

    tutor_availabilities = tutor.tutorapptavailability_set.all()
    availabilities = []
    print(availabilities)
    for availability in tutor_availabilities:
        day_of_week = DAY_MAPPING.get(availability.datofweek, None)
        start_time = availability.starttime.strftime('%H:%M:%S')
        end_time = availability.endtime.strftime('%H:%M:%S')
        
        availabilities.append({
                "id": availability.avid,
                "daysOfWeek": [day_of_week],
                "startTime": start_time,
                "endTime": end_time,
                "startRecur": "2025-01-06",
                "endRecur": "2025-04-30",
                "location": availability.location.name,
            })
        print(availabilities)
        locations_list = [
            {
                f"{location.name}"
            }
            for location in Locations.objects.filter(active=True)
        ]
        print(locations_list)
    default_location = Locations.objects.filter(active=True).exclude(name="Zoom").first().name
    if tutor.default_location != None:
        default_location = tutor.default_location.name
    return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin, "availibilities": availabilities, "default_location": default_location, "locations": locations_list, "zoom_link": tutor.zoom_link}, status=status.HTTP_200_OK)

@swagger_auto_schema(method='delete', tags=["Tutor Schedule Availability"])
@api_view(['DELETE'])
@login_required
@permission_classes([IsAuthenticated])
def delete_tutor_availability(request, avid):
    """Deletes an availability from the database of a current logged in tutor"""
    if not is_tutor(request.user):
        return Response({"error": "Permission denied: You are not a tutor"}, status=403)
    print(avid)
    apt_availability = Tutorapptavailability.objects.filter(avid=avid).exists()
    if(apt_availability):
        availability = Tutorapptavailability.objects.get(avid=avid)
        availability.delete()
    else:
            return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin}, status=status.HTTP_200_OK)
    is_student_tutor = False
    session = False
    is_tutor_admin = False
    is_admin = False
    user = User.objects.get(id=request.user.id)
    if is_supervisor(user) and is_tutor(user):
        is_tutor_admin = True
    if is_tutor(user) and is_student(user):
        is_student_tutor = True
        
    user_role = request.session.get('user_role', 'Tutor')
    return Response({"user_firstName": user.first_name, "is_student_tutor": is_student_tutor, "session": session, "user_role":user_role, "is_admin": is_admin, "is_tutor_admin":is_tutor_admin}, status=status.HTTP_200_OK)
