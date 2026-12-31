import secrets
from datetime import timedelta

from django.contrib.auth.hashers import make_password
from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from users.emails import (
    send_login_otp_email,
    send_password_reset_otp_email,
    send_signup_otp_email,
)
from users.models import EmailOTP, User
from users.permissions import IsAdminUserRole
from users.serializers import (
    AdminUserUpdateSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    RequestSignupOTPSerializer,
    UserSerializer,
    VerifySignupOTPSerializer,
)


def _issue_tokens_for_user(user: User) -> dict[str, str]:
    import uuid

    sid = uuid.uuid4().hex
    user.active_session_id = sid
    user.save(update_fields=["active_session_id"])
    refresh = RefreshToken.for_user(user)
    refresh["sid"] = sid
    refresh.access_token["sid"] = sid
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


class RegisterView(APIView):
    """Register a new student account and return JWT tokens."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": _issue_tokens_for_user(user),
            },
            status=status.HTTP_201_CREATED,
        )


class RequestPasswordResetOTPView(APIView):
    """Send a 6-digit OTP to an existing user's email for password reset."""

    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        if not email:
            return Response({"detail": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response(
                {"detail": "No account found with this email."},
                status=status.HTTP_404_NOT_FOUND,
            )

        otp_code = f"{secrets.randbelow(1_000_000):06d}"
        EmailOTP.objects.filter(
            email=user.email,
            purpose=EmailOTP.Purpose.PASSWORD_RESET,
            is_used=False,
        ).update(is_used=True)
        EmailOTP.objects.create(
            email=user.email,
            code=otp_code,
            full_name=user.full_name,
            phone=user.phone,
            password_hash="",
            purpose=EmailOTP.Purpose.PASSWORD_RESET,
            expires_at=timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES),
        )

        try:
            send_password_reset_otp_email(
                to_email=user.email,
                full_name=user.full_name,
                otp_code=otp_code,
                expires_minutes=OTP_EXPIRY_MINUTES,
            )
        except Exception:
            return Response(
                {"detail": "Could not send reset email. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "detail": "Password reset OTP sent to your email.",
                "email": user.email,
                "expires_in_minutes": OTP_EXPIRY_MINUTES,
            },
            status=status.HTTP_200_OK,
        )


class ConfirmPasswordResetOTPView(APIView):
    """Verify the 6-digit OTP and update the user's password."""

    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        otp = str(request.data.get("otp", "")).strip()
        new_password = str(request.data.get("new_password", ""))

        if not email or not otp or not new_password:
            return Response(
                {"detail": "Email, OTP, and new password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(new_password) < 8:
            return Response(
                {"detail": "Password must be at least 8 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        record = (
            EmailOTP.objects.filter(
                email=user.email,
                purpose=EmailOTP.Purpose.PASSWORD_RESET,
                is_used=False,
            )
            .order_by("-created_at")
            .first()
        )
        if not record:
            return Response(
                {"detail": "No active OTP found. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if timezone.now() > record.expires_at:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "OTP has expired. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if record.attempts >= MAX_OTP_ATTEMPTS:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "Too many failed OTP attempts. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if record.code != otp:
            record.attempts += 1
            record.save(update_fields=["attempts"])
            remaining = MAX_OTP_ATTEMPTS - record.attempts
            return Response(
                {"detail": f"Invalid OTP. {remaining} attempt(s) remaining."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record.is_used = True
        record.save(update_fields=["is_used"])
        user.set_password(new_password)
        user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."}, status=status.HTTP_200_OK)


class RequestLoginOTPView(APIView):
    """Send a 6-digit login OTP to an existing active user."""

    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        if not email:
            return Response({"detail": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response(
                {"detail": "No account found with this email."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if not user.is_active or user.status == User.Status.INACTIVE:
            return Response(
                {"detail": "This account is inactive."},
                status=status.HTTP_403_FORBIDDEN,
            )

        otp_code = f"{secrets.randbelow(1_000_000):06d}"
        EmailOTP.objects.filter(
            email=user.email,
            purpose=EmailOTP.Purpose.LOGIN,
            is_used=False,
        ).update(is_used=True)
        record = EmailOTP.objects.create(
            email=user.email,
            code=otp_code,
            full_name=user.full_name,
            phone=user.phone,
            password_hash="",
            purpose=EmailOTP.Purpose.LOGIN,
            expires_at=timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES),
        )

        try:
            send_login_otp_email(
                to_email=user.email,
                full_name=user.full_name,
                otp_code=otp_code,
                expires_minutes=OTP_EXPIRY_MINUTES,
            )
        except Exception:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "Could not send login OTP. Please try again."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(
            {
                "detail": "Login OTP sent to your email.",
                "email": user.email,
                "expires_in_minutes": OTP_EXPIRY_MINUTES,
            },
            status=status.HTTP_200_OK,
        )


class VerifyLoginOTPView(APIView):
    """Verify a login OTP and return JWT tokens."""

    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        otp = str(request.data.get("otp", "")).strip()
        if not email or not otp:
            return Response(
                {"detail": "Email and OTP are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(otp) != 6 or not otp.isdigit():
            return Response(
                {"detail": "OTP must be a 6-digit number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        if not user.is_active or user.status == User.Status.INACTIVE:
            return Response(
                {"detail": "This account is inactive."},
                status=status.HTTP_403_FORBIDDEN,
            )

        record = (
            EmailOTP.objects.filter(
                email=user.email,
                purpose=EmailOTP.Purpose.LOGIN,
                is_used=False,
            )
            .order_by("-created_at")
            .first()
        )
        if not record:
            return Response(
                {"detail": "No active login OTP found. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if timezone.now() > record.expires_at:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "OTP has expired. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if record.attempts >= MAX_OTP_ATTEMPTS:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "Too many failed OTP attempts. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if record.code != otp:
            record.attempts += 1
            record.save(update_fields=["attempts"])
            remaining = MAX_OTP_ATTEMPTS - record.attempts
            if remaining <= 0:
                record.is_used = True
                record.save(update_fields=["is_used"])
                return Response(
                    {"detail": "Too many failed OTP attempts. Please request a new OTP."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            return Response(
                {"detail": f"Invalid OTP. {remaining} attempt(s) remaining."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record.is_used = True
        record.save(update_fields=["is_used"])
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": _issue_tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )


class LoginView(APIView):
    """Authenticate by email and password and return JWT tokens (legacy endpoint)."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": _issue_tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )


class AdminLoginView(APIView):
    """Authenticate an admin by email and password."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        if user.role != User.Role.ADMIN:
            return Response(
                {"detail": "Admin account required."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": _issue_tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    """Retrieve or update the currently authenticated user's profile."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)


class AdminUserListView(generics.ListAPIView):
    """List users for admin management with optional status, role, and search filters."""

    permission_classes = [IsAdminUserRole]
    serializer_class = UserSerializer

    def get_queryset(self):
        queryset = User.objects.all()
        status_filter = self.request.query_params.get("status", "").strip()
        role_filter = self.request.query_params.get("role", "").strip()
        search = self.request.query_params.get("q", "").strip()

        if status_filter in {User.Status.ACTIVE, User.Status.INACTIVE}:
            queryset = queryset.filter(status=status_filter)
        if role_filter in {User.Role.STUDENT, User.Role.ADMIN}:
            queryset = queryset.filter(role=role_filter)
        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search) | Q(email__icontains=search)
            )
        return queryset


class AdminUserDetailView(generics.RetrieveUpdateAPIView):
    """Retrieve or update a single user by ID (admin only)."""

    permission_classes = [IsAdminUserRole]
    queryset = User.objects.all()

    def get_serializer_class(self):
        if self.request.method in {"PUT", "PATCH"}:
            return AdminUserUpdateSerializer
        return UserSerializer


OTP_EXPIRY_MINUTES = 10
MAX_OTP_ATTEMPTS = 5


class RequestSignupOTPView(APIView):
    """Validate signup details, store a hashed pending signup, and email a 6-digit OTP."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RequestSignupOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        otp_code = f"{secrets.randbelow(1_000_000):06d}"
        EmailOTP.objects.filter(
            email=data["email"],
            purpose=EmailOTP.Purpose.SIGNUP,
            is_used=False,
        ).update(is_used=True)
        record = EmailOTP.objects.create(
            email=data["email"],
            code=otp_code,
            full_name=data["full_name"],
            phone=data["phone"],
            password_hash=make_password(data["password"]),
            purpose=EmailOTP.Purpose.SIGNUP,
            expires_at=timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES),
        )

        try:
            send_signup_otp_email(
                to_email=record.email,
                full_name=record.full_name,
                otp_code=otp_code,
                expires_minutes=OTP_EXPIRY_MINUTES,
            )
        except Exception as exc:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {
                    "detail": "Could not send verification email. Please try again.",
                    "error": str(exc),
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(
            {
                "detail": "OTP sent to your email.",
                "email": record.email,
                "expires_in_minutes": OTP_EXPIRY_MINUTES,
            },
            status=status.HTTP_200_OK,
        )


class VerifySignupOTPView(APIView):
    """Verify the 6-digit email OTP, create the student user, and return JWT tokens."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifySignupOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        otp = serializer.validated_data["otp"]

        if User.objects.filter(email__iexact=email).exists():
            return Response(
                {"detail": "A user with this email already exists."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record = (
            EmailOTP.objects.filter(
                email=email,
                purpose=EmailOTP.Purpose.SIGNUP,
                is_used=False,
            )
            .order_by("-created_at")
            .first()
        )
        if not record:
            return Response(
                {"detail": "No pending verification found for this email. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if timezone.now() > record.expires_at:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "OTP has expired. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if record.attempts >= MAX_OTP_ATTEMPTS:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "Too many failed OTP attempts. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if record.code != otp:
            record.attempts += 1
            record.save(update_fields=["attempts"])
            remaining = MAX_OTP_ATTEMPTS - record.attempts
            if remaining <= 0:
                record.is_used = True
                record.save(update_fields=["is_used"])
                return Response(
                    {"detail": "Too many failed OTP attempts. Please request a new OTP."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            return Response(
                {"detail": f"Invalid OTP. {remaining} attempt(s) remaining."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record.is_used = True
        record.save(update_fields=["is_used"])

        user = User.objects.create(
            email=record.email,
            full_name=record.full_name,
            phone=record.phone,
            password=record.password_hash,
            role=User.Role.STUDENT,
            status=User.Status.ACTIVE,
            is_active=True,
        )

        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": _issue_tokens_for_user(user),
            },
            status=status.HTTP_201_CREATED,
        )


class RequestPasswordResetOTPView(APIView):
    """Send a 6-digit OTP to an existing user's email for password reset."""

    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        if not email:
            return Response({"detail": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response(
                {"detail": "No account found with this email."},
                status=status.HTTP_404_NOT_FOUND,
            )

        otp_code = f"{secrets.randbelow(1_000_000):06d}"
        EmailOTP.objects.filter(email=user.email, is_used=False).update(is_used=True)
        EmailOTP.objects.create(
            email=user.email,
            code=otp_code,
            full_name=user.full_name,
            phone=user.phone,
            password_hash="",
            expires_at=timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES),
        )

        try:
            send_password_reset_otp_email(
                to_email=user.email,
                full_name=user.full_name,
                otp_code=otp_code,
                expires_minutes=OTP_EXPIRY_MINUTES,
            )
        except Exception:
            return Response(
                {"detail": "Could not send reset email. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "detail": "Password reset OTP sent to your email.",
                "email": user.email,
                "expires_in_minutes": OTP_EXPIRY_MINUTES,
            },
            status=status.HTTP_200_OK,
        )


class ConfirmPasswordResetOTPView(APIView):
    """Verify the 6-digit OTP and update the user's password."""

    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        otp = str(request.data.get("otp", "")).strip()
        new_password = str(request.data.get("new_password", ""))

        if not email or not otp or not new_password:
            return Response(
                {"detail": "Email, OTP, and new password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(new_password) < 8:
            return Response(
                {"detail": "Password must be at least 8 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        record = (
            EmailOTP.objects.filter(email=user.email, is_used=False)
            .order_by("-created_at")
            .first()
        )
        if not record:
            return Response(
                {"detail": "No active OTP found. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if timezone.now() > record.expires_at:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "OTP has expired. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if record.attempts >= MAX_OTP_ATTEMPTS:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"detail": "Too many failed OTP attempts. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if record.code != otp:
            record.attempts += 1
            record.save(update_fields=["attempts"])
            remaining = MAX_OTP_ATTEMPTS - record.attempts
            return Response(
                {"detail": f"Invalid OTP. {remaining} attempt(s) remaining."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record.is_used = True
        record.save(update_fields=["is_used"])
        user.set_password(new_password)
        user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."}, status=status.HTTP_200_OK)
