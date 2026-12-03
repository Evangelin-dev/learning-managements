from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from contact.models import ContactMessage
from contact.serializers import ContactMessageSerializer
from users.permissions import IsAdminUserRole


class ContactCreateView(generics.CreateAPIView):
    """Public endpoint to submit a contact message."""

    permission_classes = [AllowAny]
    serializer_class = ContactMessageSerializer
    queryset = ContactMessage.objects.all()


class ContactListView(generics.ListAPIView):
    """Admin endpoint to list all contact messages."""

    permission_classes = [IsAdminUserRole]
    serializer_class = ContactMessageSerializer
    queryset = ContactMessage.objects.all()


class ContactStatusUpdateView(APIView):
    """Admin endpoint to update a contact message status."""

    permission_classes = [IsAdminUserRole]

    def patch(self, request, pk: int):
        obj = generics.get_object_or_404(ContactMessage, pk=pk)
        next_status = str(request.data.get("status", "")).strip()
        if next_status not in {
            ContactMessage.Status.NEW,
            ContactMessage.Status.IN_PROGRESS,
            ContactMessage.Status.RESOLVED,
        }:
            return Response({"detail": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST)
        obj.status = next_status
        obj.save(update_fields=["status"])
        return Response(ContactMessageSerializer(obj).data, status=status.HTTP_200_OK)


class ContactDeleteView(generics.DestroyAPIView):
    """Admin endpoint to delete a contact message."""

    permission_classes = [IsAdminUserRole]
    queryset = ContactMessage.objects.all()
