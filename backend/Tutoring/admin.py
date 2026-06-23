from django.contrib import admin
from .models import Tutors, Admins, Students, Courses, Appointments, Tutoravailability, Tutorcourses, Feedback, Studentcourses, Tutorapptavailability, AuthUser, Avatars, AuthGroup, AuthUserGroups, Locations, TutorDuty, StudentQueue

# Register your models here.
admin.site.register(Tutors)
admin.site.register(Students)
admin.site.register(Courses)
admin.site.register(Appointments)
admin.site.register(Tutoravailability)
admin.site.register(Tutorcourses)
admin.site.register(Studentcourses)
admin.site.register(Feedback)
admin.site.register(Admins)
admin.site.register(Tutorapptavailability)
admin.site.register(AuthUser)
admin.site.register(Avatars)
admin.site.register(AuthUserGroups)
admin.site.register(Locations)
admin.site.register(StudentQueue)
admin.site.register(TutorDuty)