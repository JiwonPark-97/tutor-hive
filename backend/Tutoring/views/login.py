from asyncio import events
from datetime import datetime, timedelta
from django.forms import ValidationError
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import PermissionDenied
from ..models import AuthGroup, AuthUser, AuthUserGroups, User, Appointments, Students, Tutors, Admins, Courses, Feedback, Tutorcourses, Tutoravailability, Studentcourses, Tutorapptavailability
from django.contrib.auth import authenticate, login
from django.shortcuts import redirect
from rest_framework import status
from django.contrib.auth import logout
from django.contrib.auth.decorators import login_required
from rest_framework.permissions import AllowAny
from django.db.models import Count
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json
from .role import is_supervisor, is_tutor, is_student

# @api_view(['POST'])
# def login_form(request):
#     next_url = request.data.get("next", "/appointments/")
#     username = request.data.get("username", "")
#     password = request.data.get("password", "")
    
#     user = authenticate(username=username, password=password)
#     if user is None:
#         return Response({"error": "Username and password do not match"}, status=status.HTTP_400_BAD_REQUEST)
    
#     login(request, user)
#     print(f"User {request.user.username} logged in successfully")
#     if not request.session.get('user_role'):
#         if(is_supervisor(user)):
#             request.session['user_role'] = 'Admin'
#             print("user is admin")
#         else:
#             request.session['user_role'] = 'Student'  # Default role if not set
#     return redirect(next_url) if next_url else Response({"message": "Logged in successfully", "role": request.session.get('user_role')}, status=status.HTTP_200_OK)
