
import logging

from django.conf import settings
from django.contrib.auth import get_user_model

from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token
from google.auth.exceptions import GoogleAuthError

from .serializers import (
    RegisterSerializer,
    UserProfileSerializer,
)


User = get_user_model()

logger = logging.getLogger(__name__)


# ==================================================
# CUSTOMER REGISTRATION
# ==================================================

class RegisterView(generics.CreateAPIView):

    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        logger.info(
            "Customer registered successfully. User ID: %s",
            user.pk
        )

        return Response(
            {
                "message": "Customer registered successfully.",
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_201_CREATED
        )


# ==================================================
# EMAIL AND PASSWORD LOGIN
# ==================================================

class LoginView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        email = ""
        stage = "request validation"

        try:

            email = (
                request.data.get("email") or ""
            ).strip().lower()

            password = request.data.get("password") or ""

            if not email or not password:

                return Response(
                    {
                        "detail": "Email and password are required."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # ------------------------------------------
            # FIND USER
            # ------------------------------------------

            stage = "database user lookup"

            user = User.objects.filter(
                email__iexact=email
            ).first()

            if user is None:

                return Response(
                    {
                        "detail": "Invalid email or password."
                    },
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # ------------------------------------------
            # VERIFY PASSWORD
            # ------------------------------------------

            stage = "password verification"

            if not user.check_password(password):

                return Response(
                    {
                        "detail": "Invalid email or password."
                    },
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # ------------------------------------------
            # CHECK ACTIVE STATUS
            # ------------------------------------------

            stage = "account status verification"

            if not user.is_active:

                return Response(
                    {
                        "detail": "This account is inactive."
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            # ------------------------------------------
            # GENERATE JWT TOKENS
            # ------------------------------------------

            stage = "JWT token generation"

            refresh = RefreshToken.for_user(user)

            access = refresh.access_token

            # ------------------------------------------
            # SERIALIZE USER PROFILE
            # ------------------------------------------

            stage = "user profile serialization"

            user_data = UserProfileSerializer(user).data

            logger.info(
                "Login successful. User ID: %s, Role: %s",
                user.pk,
                user.role
            )

            return Response(
                {
                    "message": "Login successful.",
                    "user": user_data,
                    "tokens": {
                        "refresh": str(refresh),
                        "access": str(access),
                    },
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            logger.exception(
                "LOGIN ERROR | Stage: %s | Email: %s",
                stage,
                email
            )

            return Response(
                {
                    "detail": (
                        "Internal login error. "
                        "Check server logs."
                    ),
                    "stage": stage
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ==================================================
# GOOGLE OAUTH LOGIN
# ==================================================

class GoogleLoginView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        credential = request.data.get("credential")

        if not credential:

            return Response(
                {
                    "detail": "Google credential is required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # ------------------------------------------
        # GOOGLE CLIENT ID
        # ------------------------------------------

        client_id = getattr(
            settings,
            "GOOGLE_CLIENT_ID",
            None
        )

        if not client_id:

            logger.error(
                "GOOGLE_CLIENT_ID is missing."
            )

            return Response(
                {
                    "detail": (
                        "Google OAuth is not configured on the server."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # ------------------------------------------
        # VERIFY GOOGLE CREDENTIAL
        # ------------------------------------------

        try:

            google_user = id_token.verify_oauth2_token(
                credential,
                GoogleRequest(),
                audience=client_id
            )

        except (ValueError, GoogleAuthError) as exc:

            logger.warning(
                "Google token verification failed: %s: %s",
                type(exc).__name__,
                exc
            )

            return Response(
                {
                    "detail": (
                        "Invalid or expired Google credential."
                    )
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        except Exception:

            logger.exception(
                "Unexpected error during Google token verification."
            )

            return Response(
                {
                    "detail": (
                        "Google authentication could not be completed."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # ------------------------------------------
        # GET VERIFIED EMAIL
        # ------------------------------------------

        email = (
            google_user.get("email") or ""
        ).strip().lower()

        email_verified = google_user.get(
            "email_verified",
            False
        )

        if not email or email_verified is not True:

            logger.warning(
                "Google account returned an unverified email."
            )

            return Response(
                {
                    "detail": (
                        "A verified Google email address is required."
                    )
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        # ------------------------------------------
        # FIND OR CREATE CUSTOMER
        # ------------------------------------------

        try:

            user = User.objects.filter(
                email__iexact=email
            ).first()

            if user is None:

                user = User.objects.create_user(
                    username=email,
                    email=email,
                    password=None,
                    role=User.Role.CUSTOMER
                )

                message = (
                    "Google account registered successfully."
                )

            else:

                message = "Google login successful."

            if not user.is_active:

                return Response(
                    {
                        "detail": "This account is inactive."
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            # --------------------------------------
            # GENERATE TOKENS
            # --------------------------------------

            refresh = RefreshToken.for_user(user)

            user_data = UserProfileSerializer(user).data

            logger.info(
                "Google login successful. User ID: %s",
                user.pk
            )

            return Response(
                {
                    "message": message,
                    "user": user_data,
                    "tokens": {
                        "refresh": str(refresh),
                        "access": str(refresh.access_token),
                    },
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            logger.exception(
                "Google login database or token generation error."
            )

            return Response(
                {
                    "detail": (
                        "Google login could not be completed."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ==================================================
# LOGOUT
# ==================================================

class LogoutView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        refresh_token = request.data.get("refresh")

        if not refresh_token:

            return Response(
                {
                    "detail": "Refresh token is required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            token = RefreshToken(refresh_token)

            if str(token["user_id"]) != str(request.user.pk):

                return Response(
                    {
                        "detail": "Token does not belong to this user."
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            token.blacklist()

            return Response(
                {
                    "message": "Logout successful."
                },
                status=status.HTTP_200_OK
            )

        except TokenError:

            return Response(
                {
                    "detail": "Invalid or expired refresh token."
                },
                status=status.HTTP_400_BAD_REQUEST
            )


# ==================================================
# CURRENT USER PROFILE
# ==================================================

class CurrentUserView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        serializer = UserProfileSerializer(
            request.user
        )

        return Response(
            {
                "user": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def patch(self, request):

        serializer = UserProfileSerializer(
            request.user,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {
                "message": "Profile updated successfully.",
                "user": serializer.data
            },
            status=status.HTTP_200_OK
        )
