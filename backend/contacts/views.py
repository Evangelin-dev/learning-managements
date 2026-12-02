from rest_framework.generics import (
    CreateAPIView,
    ListAPIView,
    UpdateAPIView,
    DestroyAPIView,
)
from rest_framework.permissions import AllowAny, IsAdminUser

from .models import ContactMessage
from .serializers import (
    ContactMessageSerializer,
    ContactMessageAdminSerializer,
    ContactMessageStatusSerializer,
)


# Public contact form submission
class ContactMessageCreateView(CreateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [AllowAny]


# Admin: Get all contact enquiries
class ContactMessageListView(ListAPIView):
    queryset = ContactMessage.objects.all().order_by("-created_at")
    serializer_class = ContactMessageAdminSerializer
    permission_classes = [IsAdminUser]


# Admin: Update enquiry status
class ContactMessageStatusUpdateView(UpdateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageStatusSerializer
    permission_classes = [IsAdminUser]
    http_method_names = ['patch', 'options']


# Admin: Delete enquiry
class ContactMessageDeleteView(DestroyAPIView):
    queryset = ContactMessage.objects.all()
    permission_classes = [IsAdminUser]