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
# def logout_form(request):
#     if 'user_role' in request.session:
#         del request.session['user_role']
#     logout(request)
#     return Response({"message": "Logged out successfully"}, status=status.HTTP_200_OK)