from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .email_confirmation import send_confirmation_email
from ..models import User, Students, AuthUser, AuthUserGroups
from rest_framework import status
from rest_framework.permissions import AllowAny
from drf_yasg.utils import swagger_auto_schema
import datetime


def substring_comes_after(string, sub1, sub2):
    index1 = string.find(sub1)
    index2 = string.find(sub2, index1) # make sure '.' appears after '@'
    if index1 == -1 or index2 == -1:
        print("False")
        return False
    return index1 < index2


def string_contains_special_character(string):
    return (
        "!" in string
        or "@" in string
        or "#" in string
        or "$" in string
        or "%" in string
        or "^" in string
        or "&" in string
        or "*" in string
        or "(" in string
        or ")" in string
    )


@swagger_auto_schema(method="post", tags=["Sign Up"])
@api_view(["POST"])
@permission_classes([AllowAny])
def signup(request):
    """
    Signs the user up with the corresponding username, password, email, first name, last name,
    and student id. The email and username must both be unique.
    """
    username = request.data.get("username")
    password = request.data.get("password")
    email = request.data.get("email")
    first_name = request.data.get("first_name")
    last_name = request.data.get("last_name")
    student_id = request.data.get("student_id")

    # Validate inputs
    if (
        not username
        or not password
        or not email
        or not first_name
        or not last_name
        or not student_id
    ):
        return Response(
            {"message": "All fields are required."}, status=status.HTTP_200_OK
        )

    if len(username) < 6:
        return Response(
            {"message": "Username must have at least six characters."},
            status=status.HTTP_200_OK,
        )

    if " " in username:
        return Response(
            {"message": "Username cannot contain spaces."}, status=status.HTTP_200_OK
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {"message": "Username is already taken."}, status=status.HTTP_200_OK
        )

    if not student_id.isnumeric():
        return Response(
            {"message": "Student ID must be a number."}, status=status.HTTP_200_OK
        )

    if Students.objects.filter(uid=student_id).exists():
        return Response(
            {"message": "Student ID is already registered."}, status=status.HTTP_200_OK
        )

    if not substring_comes_after(email, "@", "."):
        return Response({"message": "Valid email required."}, status=status.HTTP_200_OK)

    if User.objects.filter(email=email).exists():
        return Response(
            {"message": "Email is already registered."}, status=status.HTTP_200_OK
        )

    if len(password) < 6:
        return Response(
            {"message": "Password must have at least six characters."},
            status=status.HTTP_200_OK,
        )

    if not any(char.islower() for char in password):
        return Response(
            {"message": "Password must contain at least one lowercase character."},
            status=status.HTTP_200_OK,
        )

    if not any(char.isupper() for char in password):
        return Response(
            {"message": "Password must contain at least one uppercase character."},
            status=status.HTTP_200_OK,
        )

    if not any(char.isdigit() for char in password):
        return Response(
            {"message": "Password must contain at least one number."},
            status=status.HTTP_200_OK,
        )

    if not string_contains_special_character(password):
        return Response(
            {"message": "Password must contain at least one special character."},
            status=status.HTTP_200_OK,
        )

    # Create the user
    try:
        addUser(username, password, email, first_name, last_name, student_id)
        confirmation_link = f"http://localhost:3000/confirmemail/{username}"
        body = f"""
<html>
<body>
    <p>Dear {first_name} {last_name},</p>
    <p>Thank you for signing up for TutorHive! Please click the link below to confirm your email address and go to the sign-in page:</p>
    <a href="{confirmation_link}">Confirm Your Email</a>
    <br>
    <p>Best regards,<br>TutorHive</p>
</body>
</html>
"""
        send_confirmation_email(email, "TutorHive Email Confirmation", body)
        return Response(
            {"message": "User created successfully"}, status=status.HTTP_201_CREATED
        )
    except Exception as e:
        print(e)
        return Response({"message": "Error occurred"}, status=status.HTTP_200_OK)

def addUser(username, password, email, first_name, last_name, student_id):
    User.objects.create_user(username=username, password=password, email=email, first_name=first_name, last_name=last_name, is_superuser=False, is_staff=False, is_active=False, date_joined = datetime.datetime.today())
    auth_user = AuthUser.objects.get(username=username)
    Students.objects.create(uid=student_id, firstname=first_name, lastname=last_name, auth_user_id=auth_user.id, active=True)
    AuthUserGroups.objects.create(user_id=auth_user.id, group_id=2)
    print("Successfully added the user")