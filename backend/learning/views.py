import secrets
from datetime import timedelta
from django.db.models import Avg, Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from courses.models import Course
from learning.models import AccessKey, Enrollment, PaymentOrder, SupportTicket
from learning.serializers import (
    AccessKeySerializer,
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
        from courses.models import Course

        existing_slugs = set(Course.objects.values_list("slug", flat=True))
        existing_ids = {str(pk) for pk in Course.objects.values_list("id", flat=True)}
        valid_keys = existing_slugs | existing_ids
        enrollments = Enrollment.objects.active().filter(
            user=request.user,
            course_id__in=valid_keys,
        )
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
        from courses.models import Course

        Enrollment.objects.active()
        existing_slugs = set(Course.objects.values_list("slug", flat=True))
        existing_ids = {str(pk) for pk in Course.objects.values_list("id", flat=True)}
        valid_keys = existing_slugs | existing_ids
        return Enrollment.objects.filter(
            user=self.request.user,
            course_id__in=valid_keys,
            access_status=Enrollment.AccessStatus.ACTIVE,
            expires_at__gt=timezone.now(),
        )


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


class AdminAccessKeyListCreateView(APIView):
    """Admin: list generated access keys or generate a new one-time key for a course."""

    permission_classes = [IsAdminUserRole]

    def get(self, request):
        keys = AccessKey.objects.select_related("used_by").all()[:50]
        return Response(AccessKeySerializer(keys, many=True).data, status=status.HTTP_200_OK)

    def post(self, request):
        course_id = str(request.data.get("course_id", "")).strip()
        if not course_id:
            return Response({"detail": "course_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        course = Course.objects.filter(slug=course_id).first()
        course_title = course.title if course else course_id
        code = f"VLY-{secrets.token_hex(4).upper()}-{secrets.token_hex(4).upper()}"
        key = AccessKey.objects.create(
            code=code,
            course_id=course_id,
            course_title=course_title,
        )
        return Response(AccessKeySerializer(key).data, status=status.HTTP_201_CREATED)


class RedeemAccessKeyView(APIView):
    """Student: redeem a one-time access key to unlock a course."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.data.get("disclaimer_accepted") is not True:
            return Response(
                {"detail": "You must accept the course disclaimer before unlocking."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        raw_code = str(request.data.get("code", "")).strip().upper()
        if not raw_code:
            return Response({"detail": "Access key is required."}, status=status.HTTP_400_BAD_REQUEST)

        key = AccessKey.objects.filter(code=raw_code).first()
        if not key:
            return Response({"detail": "Invalid access key."}, status=status.HTTP_400_BAD_REQUEST)
        if key.is_used:
            return Response({"detail": "This access key has already been used."}, status=status.HTTP_400_BAD_REQUEST)

        course = Course.objects.filter(slug=key.course_id).first()
        total_lessons = course.lessons.filter(is_published=True).count() if course else 0
        amount = (course.discount_price or course.price) if course else 0

        key.is_used = True
        key.used_by = request.user
        key.used_at = timezone.now()
        disclaimer_accepted_at = timezone.now()
        disclaimer_version = str(request.data.get("disclaimer_version", "1.0")).strip() or "1.0"
        key.disclaimer_accepted = True
        key.disclaimer_accepted_at = disclaimer_accepted_at
        key.disclaimer_version = disclaimer_version
        key.save(update_fields=[
            "is_used",
            "used_by",
            "used_at",
            "disclaimer_accepted",
            "disclaimer_accepted_at",
            "disclaimer_version",
        ])

        enrollment, _ = Enrollment.objects.get_or_create(
            user=request.user,
            course_id=key.course_id,
            defaults={
                "course_title": key.course_title,
                "total_lessons": total_lessons,
                "access_status": Enrollment.AccessStatus.ACTIVE,
                "expires_at": timezone.now() + timedelta(days=365),
                "expires_label": "1 Year",
                "disclaimer_accepted": True,
                "disclaimer_accepted_at": disclaimer_accepted_at,
                "disclaimer_version": disclaimer_version,
            },
        )
        enrollment.course_title = key.course_title
        enrollment.total_lessons = total_lessons
        enrollment.access_status = Enrollment.AccessStatus.ACTIVE
        enrollment.expires_at = timezone.now() + timedelta(days=365)
        enrollment.expires_label = "1 Year"
        enrollment.disclaimer_accepted = True
        enrollment.disclaimer_accepted_at = disclaimer_accepted_at
        enrollment.disclaimer_version = disclaimer_version
        enrollment.save(
            update_fields=[
                "course_title",
                "total_lessons",
                "access_status",
                "expires_at",
                "expires_label",
                "disclaimer_accepted",
                "disclaimer_accepted_at",
                "disclaimer_version",
                "updated_at",
            ]
        )

        PaymentOrder.objects.create(
            order_id=f"KEY-{secrets.token_hex(3).upper()}",
            user=request.user,
            course_id=key.course_id,
            course_title=key.course_title,
            amount=amount,
            status=PaymentOrder.Status.PAID,
            method="Access Key",
            transaction_id=key.code,
            disclaimer_accepted=True,
            disclaimer_accepted_at=disclaimer_accepted_at,
            disclaimer_version=disclaimer_version,
        )

        return Response(
            {
                "detail": "Course unlocked!",
                "course_id": key.course_id,
                "course_title": key.course_title,
            },
            status=status.HTTP_200_OK,
        )
