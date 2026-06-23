"""
URL configuration for TutorHive project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from Tutoring.views import (
    my_appointment, profile, 
    single_appointment, cancel_appointment, view_feedback, role, dashboard, 
    set_role, tutor_courses, fetch_courses, signup, confirm_email, 
    get_tutor_availability, create_appointment, export_appointments_csv, admin_courses, admin_tutors,
    admin_users, add_course, remove_course, get_courses, admin_add_course, users,  
    update_profile, user_data, tutor_details, delete_tutor_availability,
    add_user_role, remove_user_role, get_user_appointments, add_feedback, dropin_courses,
    dropin_queue, join_queue, leave_queue, dropin_locations, join_duty, leave_duty,
    remove_student_from_queue, help_student, stop_helping_student,
    CustomTokenObtainPairView, CustomTokenRefreshView,
    add_user_role, remove_user_role, get_user_appointments, add_feedback, CustomTokenObtainPairView, CustomTokenRefreshView,
    add_location, remove_location, get_locations, chatbot_response, set_status
)
from django.contrib import admin
from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema

schema_view = get_schema_view(
    openapi.Info(
        title="TutorHive",
        default_version='v1',
        description="TutorHive is a collaborative platform designed to streamline tutoring services for students, tutors, and administrators. The application facilitates seamless appointment scheduling and engages the tutoring experience.",
    ),
    public=True,
    permission_classes=(permissions.AllowAny,),
)

urlpatterns = [
    path('swagger/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    
    # Redoc (alternative documentation style)
    path('redoc/', schema_view.with_ui('redoc', cache_timeout=0), name='schema-redoc'),

    # JSON schema
    path('swagger.json', schema_view.without_ui(cache_timeout=0), name='schema-json'),
    
    path('admin/', admin.site.urls),
    # path("", login_form, name='login'),
    path("api/appointments/",my_appointment, name='my_appointments'),
    # path("appointments/new",appointment, name='new_appointments'),
    # path("logout",  logout_form),
    path("api/profile/", profile, name="profile"),
    path("api/profile/update/", update_profile),
    path("api/appointments/<int:aptid>", single_appointment),
    path("api/appointments/<int:aptid>/cancel/", cancel_appointment),
    path("feedback", view_feedback),
    path('api/token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', CustomTokenRefreshView.as_view(), name='token_refresh'),    
    path('api/role/', role),    
    path("api/dashboard/", dashboard),
    path("api/setRole/", set_role),
    path("api/tutorCalendar/", tutor_courses),
    path("api/fetchCourses/", fetch_courses),
    path("api/signup/", signup),
    path("api/confirmemail/<str:username>/", confirm_email),
    path("api/schedule/", get_tutor_availability),
    path("api/schedule/<int:avid>/", delete_tutor_availability),
    path("api/feedback/view/", view_feedback),
    path("api/feedback/", add_feedback),
    path('api/feedback/appts/', get_user_appointments),
    path("api/createAppointment/", create_appointment, name='create_appointment'),
    path("api/addrole/<str:username>/<str:newrole>", add_user_role),
    path("api/removerole/<str:username>/<str:oldrole>", remove_user_role),
    path("api/fetchDropInCourses/", dropin_courses),
    path("api/fetchDropInLocations/", dropin_locations),
    path("api/dropin/",  dropin_queue),
    path("api/joinQueue/", join_queue),
    path("api/leaveQueue/", leave_queue),
    path("api/joinDuty/", join_duty),
    path("api/leaveDuty/", leave_duty),
    path('api/removeStudentFromQueue/', remove_student_from_queue),
    path('api/startHelpingStudent/', help_student),
    path('api/stopHelpingStudent/', stop_helping_student),
    path("api/setstatus/<int:aptid>/<str:new_status>", set_status),
    
    path("api/userData/", user_data),
    path('api/appointments/export/', export_appointments_csv),

    # path("api/admin/dashboard/", views.admin_dashboard),
    # path("api/admin/appointments/", views.admin_appointments),

    path("api/tutors/", admin_tutors),
    path("api/tutors/<int:tutorid>", tutor_details),

    path("api/courses/", get_courses),
    path("api/users/", users), 
    # path("api/users/", users),
    path("api/addcourse/<str:course_name>/", add_course),
    path("api/removecourse/<str:course_name>/", remove_course),
    path("api/removelocation/<str:name>/", remove_location),
    path("api/addlocation/", add_location),
    path("api/locations/", get_locations),

    path("api/addcourse/", admin_add_course),


    # TEMPLATE PATH
    path("api/template/",  admin_users),

    # path("api/tutors/", admin_tutors, name="admin_tutors"),
    
    path("api/chatbot/", chatbot_response, name="chatbot"),
]