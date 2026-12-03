from django.db.models import Avg, Q
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from learning.models import Enrollment, PaymentOrder, SupportTicket
from learning.serializers import (
    AdminPaymentOrderSerializer,
    AdminSupportTicketSerializer,
    EnrollmentSerializer,
    PaymentOrderSerializer,
    SupportTicketSerializer,
)
from users.permissions import IsAdminUserRole


class DashboardOverviewView(APIView):
    """Return summary stats, enrollments, and recent payments for the logged-in student."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        enrollments = Enrollment.objects.filter(user=request.user)
        orders = PaymentOrder.objects.filter(user=request.user)
        open_tickets = SupportTicket.objects.filter(
            user=request.user,
            status__in=[SupportTicket.Status.OPEN, SupportTicket.Status.IN_PROGRESS],
        ).count()
        avg_progress = enrollments.aggregate(avg=Avg("progress"))["avg"] or 0

        return Response(
            {
                "stats": {
                    "enrolled_count": enrollments.count(),
                    "avg_progress": round(avg_progress),
                    "total_payments": orders.count(),
                    "open_tickets": open_tickets,
                },
                "enrollments": EnrollmentSerializer(enrollments, many=True).data,
                "recent_orders": PaymentOrderSerializer(orders[:5], many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class EnrollmentListView(generics.ListAPIView):
    """List all course enrollments for the authenticated user."""

    permission_classes = [IsAuthenticated]
    serializer_class = EnrollmentSerializer

    def get_queryset(self):
        return Enrollment.objects.filter(user=self.request.user)


class PaymentHistoryListView(generics.ListAPIView):
    """List all payment orders for the authenticated user."""

    permission_classes = [IsAuthenticated]
    serializer_class = PaymentOrderSerializer

    def get_queryset(self):
        return PaymentOrder.objects.filter(user=self.request.user)


class SupportTicketListCreateView(generics.ListCreateAPIView):
    """List or create support tickets for the authenticated user."""

    permission_classes = [IsAuthenticated]
    serializer_class = SupportTicketSerializer

    def get_queryset(self):
        return SupportTicket.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class AdminOrderListView(generics.ListAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = AdminPaymentOrderSerializer

    def get_queryset(self):
        qs = PaymentOrder.objects.select_related("user").all()
        status_filter = self.request.query_params.get("status", "").strip()
        q = self.request.query_params.get("q", "").strip()
        if status_filter:
            qs = qs.filter(status=status_filter)
        if q:
            qs = qs.filter(
                Q(order_id__icontains=q)
                | Q(user__full_name__icontains=q)
                | Q(user__email__icontains=q)
                | Q(transaction_id__icontains=q)
            )
        return qs


class AdminOrderDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = AdminPaymentOrderSerializer
    queryset = PaymentOrder.objects.select_related("user").all()
    lookup_field = "order_id"


class AdminSupportTicketListView(generics.ListAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = AdminSupportTicketSerializer

    def get_queryset(self):
        qs = SupportTicket.objects.select_related("user").all()
        status_filter = self.request.query_params.get("status", "").strip()
        q = self.request.query_params.get("q", "").strip()
        if status_filter:
            qs = qs.filter(status=status_filter)
        if q:
            qs = qs.filter(
                Q(subject__icontains=q)
                | Q(message__icontains=q)
                | Q(user__full_name__icontains=q)
                | Q(user__email__icontains=q)
            )
        return qs


class AdminSupportTicketDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = AdminSupportTicketSerializer
    queryset = SupportTicket.objects.select_related("user").all()
