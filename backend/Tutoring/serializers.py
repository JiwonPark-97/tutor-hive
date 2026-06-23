from rest_framework import serializers
from .models import Tutors, Students, Courses, Appointments, Tutoravailability, Tutorcourses, Feedback

class TutorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tutors
        fields = '__all__'
        
class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Students
        fields = '__all__'

class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Courses
        fields = '__all__'
        
class AppointmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Appointments
        fields = '__all__'
        
class TASerializer(serializers.ModelSerializer):
    class Meta:
        model = Tutoravailability
        fields = '__all__'
        
class TutorCourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tutorcourses
        fields = '__all__'
        
class FeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = Feedback
        fields = '__all__'