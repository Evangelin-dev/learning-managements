from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from chat.models import ChatMessage
from chat.serializers import ChatMessageSerializer
from users.models import User


def _is_admin(user: User) -> bool:
    return bool(user.is_staff or user.is_superuser or user.role == User.Role.ADMIN)


class ChatThreadListView(APIView):
    """Admin: list all students with their latest chat message."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not _is_admin(request.user):
            return Response(
                [
                    {
                        "student_id": request.user.id,
                        "student_name": request.user.full_name,
                        "student_email": request.user.email,
                        "student_initials": request.user.initials,
                    }
                ],
                status=status.HTTP_200_OK,
            )

        students = User.objects.filter(role=User.Role.STUDENT, is_active=True).order_by("-date_joined")
        result = []
        for s in students:
            last_msg = ChatMessage.objects.filter(student=s).order_by("-created_at").first()
            result.append(
                {
                    "student_id": s.id,
                    "student_name": s.full_name,
                    "student_email": s.email,
                    "student_initials": s.initials,
                    "last_message": last_msg.message if last_msg else "",
                    "last_at": last_msg.created_at.isoformat() if last_msg else None,
                }
            )
        return Response(result, status=status.HTTP_200_OK)


class ChatMessageListView(APIView):
    """Fetch chat history for a student room."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if _is_admin(request.user):
            student_id = request.query_params.get("student_id")
            if not student_id:
                return Response([], status=status.HTTP_200_OK)
            ChatMessage.objects.filter(
                student_id=student_id,
                is_admin=False,
                is_read=False,
            ).update(is_read=True, read_at=timezone.now())
            messages = ChatMessage.objects.filter(student_id=student_id).select_related("sender")
        else:
            ChatMessage.objects.filter(
                student=request.user,
                is_admin=True,
                is_read=False,
            ).update(is_read=True, read_at=timezone.now())
            messages = ChatMessage.objects.filter(student=request.user).select_related("sender")

        return Response(ChatMessageSerializer(messages, many=True).data, status=status.HTTP_200_OK)
