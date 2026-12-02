from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from users.models import User


class UserSerializer(serializers.ModelSerializer):
    """Public/profile representation of a user."""

    initials = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "initials",
            "phone",
            "city",
            "role",
            "status",
            "date_joined",
        ]
        read_only_fields = ["id", "email", "role", "status", "date_joined"]


class RegisterSerializer(serializers.ModelSerializer):
    """Validate and create a new student account."""

    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ["email", "full_name", "password", "phone", "city"]

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data: dict) -> User:
        password = validated_data.pop("password")
        return User.objects.create_user(
            password=password,
            role=User.Role.STUDENT,
            status=User.Status.ACTIVE,
            **validated_data,
        )


class LoginSerializer(serializers.Serializer):
    """Authenticate an existing user by email and password."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs: dict) -> dict:
        email = attrs.get("email", "").strip().lower()
        password = attrs.get("password", "")

        user = authenticate(
            request=self.context.get("request"),
            email=email,
            password=password,
        )
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active or user.status == User.Status.INACTIVE:
            raise serializers.ValidationError("This account is inactive.")

        attrs["user"] = user
        return attrs


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Allow an authenticated user to update their own profile fields."""

    class Meta:
        model = User
        fields = ["full_name", "phone", "city"]


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    """Allow admins to update user details, role, and active status."""

    class Meta:
        model = User
        fields = ["full_name", "phone", "city", "role", "status"]

    def update(self, instance: User, validated_data: dict) -> User:
        if "status" in validated_data:
            instance.is_active = validated_data["status"] == User.Status.ACTIVE
        return super().update(instance, validated_data)


class RequestSignupOTPSerializer(serializers.Serializer):
    """Validate signup details before generating and emailing an OTP."""

    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=30)
    password = serializers.CharField(write_only=True, min_length=6)

    def validate_full_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Please enter your full name.")
        return cleaned

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate_phone(self, value: str) -> str:
        cleaned = value.strip()
        digits = "".join(ch for ch in cleaned if ch.isdigit())
        if len(digits) < 7:
            raise serializers.ValidationError("Please enter a valid mobile number.")
        return cleaned

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value


class VerifySignupOTPSerializer(serializers.Serializer):
    """Validate email and 6-digit OTP code."""

    email = serializers.EmailField()
    otp = serializers.CharField(min_length=6, max_length=6)

    def validate_email(self, value: str) -> str:
        return value.strip().lower()

    def validate_otp(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.isdigit() or len(cleaned) != 6:
            raise serializers.ValidationError("OTP must be a 6-digit number.")
        return cleaned
