from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from ..models import AuthUser
from rest_framework import status
from rest_framework.permissions import AllowAny
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from drf_yasg.utils import swagger_auto_schema

def send_appointment_cancellation_email(appointment):
    print("Sending cancel email")
    student = appointment.studentid
    tutor= appointment.tutorid
    subject = "Appointment Cancelled"
    body = f"""
<html>
<body>
    <p>Dear {student.firstname} {student.lastname},</p>
    <p>Your appointment with the tutor {tutor.firstname} {tutor.lastname} scheduled for {appointment.apdate} at {appointment.starttime} has been cancelled.</p>
    <br>
    <p>Best regards,<br>TutorHive</p>
</body>
</html>
"""
    send_confirmation_email(student.auth_user.email, subject, body)

    body = f"""
<html>
<body>
    <p>Dear {tutor.firstname} {tutor.lastname},</p>
    <p>Your appointment scheduled with the student {student.firstname} {student.lastname} for {appointment.apdate} at {appointment.starttime} have been cancelled.</p>
    <br>
    <p>Best regards,<br>TutorHive</p>
</body>
</html>
"""
    send_confirmation_email(tutor.auth_user.email, subject, body)

def send_confirmation_email(receiver_email, subject, body):
    sender_email = os.getenv("EMAIL_HOST_USER")
    password = os.getenv("EMAIL_HOST_PASSWORD")
    smtp_host = os.getenv("EMAIL_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("EMAIL_PORT", "587"))

    if not sender_email or not password:
        print("Email is not configured. Skipping confirmation email.")
        return

    # Create the email
    message = MIMEMultipart()
    message["From"] = sender_email
    message["To"] = receiver_email
    message["Subject"] = subject
    message.attach(MIMEText(body, "html"))

    # Send the email
    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()  # Upgrade connection to secure
            server.login(sender_email, password)  # Log in to your email account
            server.send_message(message)  # Send the email
            print("Email sent successfully!")
    except Exception as e:
        print(f"Error: {e}")


@swagger_auto_schema(method="post", tags=["Email Confirmation"])
@api_view(["POST"])
@permission_classes([AllowAny])
def confirm_email(request, username):
    """
    Confirms the user with the given username, allowing them permission
    to login to the system.
    """
    print("Username: " + username)
    try:
        auth_user = AuthUser.objects.get(username=username)
        auth_user.is_active = 1  # Set is_active to True (1 would be incorrect here)
        auth_user.save()  # Don't forget to save the changes
        return Response(status=status.HTTP_201_CREATED)
    except:
        # Handle the case where the user does not exist
        print("Error updating.")
        return Response(status=status.HTTP_200_OK)
