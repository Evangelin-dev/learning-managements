from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed


class ActiveUserJWTAuthentication(JWTAuthentication):
    """Reject inactive users and tokens whose session ID no longer matches."""

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if not user.is_active or user.status != user.Status.ACTIVE:
            raise AuthenticationFailed("User account is inactive.", code="user_inactive")
        if user.active_session_id and validated_token.get("sid") != user.active_session_id:
            raise AuthenticationFailed(
                "You have been logged out because your account was signed in from another device.",
                code="session_replaced",
            )
        return user
