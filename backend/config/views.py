from django.db import DatabaseError, connection
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Verify API server readiness and live database connectivity."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return Response(
            {
                "status": "ok",
                "database": "connected",
                "engine": connection.settings_dict.get("ENGINE", ""),
            },
            status=status.HTTP_200_OK,
        )
    except DatabaseError as exc:
        return Response(
            {
                "status": "error",
                "database": "disconnected",
                "detail": str(exc),
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
