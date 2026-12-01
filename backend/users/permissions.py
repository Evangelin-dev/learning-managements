from rest_framework.permissions import BasePermission

from users.models import User


class IsAdminUserRole(BasePermission):
    """Allow access to platform admins and Django staff/superusers."""

    def has_permission(self, request, view) -> bool:
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return bool(user.is_staff or user.is_superuser or user.role == User.Role.ADMIN)
