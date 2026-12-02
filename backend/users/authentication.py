from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication

from users.models import User


class ActiveUserJWTAuthentication(JWTAuthentication):
    """Reject JWTs for blocked/inactive users on every API request."""

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if not user.is_active or user.status == User.Status.INACTIVE:
            raise AuthenticationFailed("Your account has been blocked by admin.")
        return user
