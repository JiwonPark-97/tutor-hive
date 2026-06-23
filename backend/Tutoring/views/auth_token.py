from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_yasg.utils import swagger_auto_schema


class CustomTokenObtainPairView(TokenObtainPairView):
    @swagger_auto_schema(
        operation_description="Obtain JWT access and refresh tokens using username and password.",
        tags=["Token"],
        responses={200: "Token obtained successfully", 401: "Unauthorized"},
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class CustomTokenRefreshView(TokenRefreshView):
    @swagger_auto_schema(
        operation_description="Refresh JWT access token using refresh token.",
        tags=["Token"],
        responses={200: "Token refreshed successfully", 401: "Unauthorized"},
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)
