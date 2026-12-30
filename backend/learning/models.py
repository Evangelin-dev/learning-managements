from django.conf import settings
from django.db import models
from django.utils import timezone
from datetime import timedelta


class EnrollmentQuerySet(models.QuerySet):
    def active(self):
        now = timezone.now()
        self.filter(
            access_status="active",
            expires_at__isnull=False,
            expires_at__lte=now,
        ).update(
            access_status="expired",
            expires_label="Expired",
        )
        return self.filter(
            access_status="active",
            expires_at__isnull=False,
            expires_at__gt=now,
        )

class Enrollment(models.Model):
    """Course enrollment and learning progress for a student."""

    class AccessStatus(models.TextChoices):
        ACTIVE = "active", "Active"
        REVOKED = "revoked", "Revoked"
        EXPIRED = "expired", "Expired"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )
    course_id = models.CharField(max_length=100)
    course_title = models.CharField(max_length=255)
    progress = models.PositiveSmallIntegerField(default=0)
    completed_lessons = models.PositiveIntegerField(default=0)
    total_lessons = models.PositiveIntegerField(default=48)
    access_status = models.CharField(
        max_length=20,
        choices=AccessStatus.choices,
        default=AccessStatus.ACTIVE,
    )
    expires_label = models.CharField(max_length=50, default="1 Year")
    expires_at = models.DateTimeField(null=True, blank=True)
    disclaimer_accepted = models.BooleanField(default=False)
    disclaimer_accepted_at = models.DateTimeField(null=True, blank=True)
    disclaimer_version = models.CharField(max_length=20, blank=True, default="")
    enrolled_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    objects = EnrollmentQuerySet.as_manager()

    def save(self, *args, **kwargs):
        if self.access_status == self.AccessStatus.ACTIVE:
            if not self.expires_at:
                self.expires_at = timezone.now() + timedelta(days=365)
            self.expires_label = "1 Year"
            if kwargs.get("update_fields"):
                kwargs["update_fields"] = set(kwargs["update_fields"]) | {"expires_at", "expires_label"}
        elif self.access_status == self.AccessStatus.EXPIRED:
            self.expires_label = "Expired"
        super().save(*args, **kwargs)

    class Meta:
        unique_together = ("user", "course_id")
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"{self.user.email} -> {self.course_id} ({self.progress}%)"


class PaymentOrder(models.Model):
    """Student course purchase / payment history record."""

    class Status(models.TextChoices):
        PAID = "paid", "Paid"
        PENDING = "pending", "Pending"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"
        CANCELLED = "cancelled", "Cancelled"

    order_id = models.CharField(max_length=40, unique=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="orders",
    )
    course_id = models.CharField(max_length=100)
    course_title = models.CharField(max_length=255)
    amount = models.PositiveIntegerField()
    discount = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PAID,
    )
    method = models.CharField(max_length=30, default="UPI")
    transaction_id = models.CharField(max_length=60, blank=True, default="")
    disclaimer_accepted = models.BooleanField(default=False)
    disclaimer_accepted_at = models.DateTimeField(null=True, blank=True)
    disclaimer_version = models.CharField(max_length=20, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.order_id} ({self.user.email})"


class SupportTicket(models.Model):
    """Student support request."""

    class Category(models.TextChoices):
        GENERAL = "general", "General"
        COURSE = "course", "Course Access"
        PAYMENT = "payment", "Payment & Billing"
        TECHNICAL = "technical", "Technical Issue"

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        IN_PROGRESS = "in_progress", "In Progress"
        RESOLVED = "resolved", "Resolved"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="support_tickets",
    )
    subject = models.CharField(max_length=200)
    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.GENERAL,
    )
    message = models.TextField()
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.OPEN,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.subject} ({self.status})"


class AccessKey(models.Model):
    """One-time course access key generated by admin before Razorpay is connected."""

    code = models.CharField(max_length=32, unique=True, db_index=True)
    course_id = models.CharField(max_length=100)
    course_title = models.CharField(max_length=255)
    is_used = models.BooleanField(default=False)
    used_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="redeemed_keys",
    )
    used_at = models.DateTimeField(null=True, blank=True)
    disclaimer_accepted = models.BooleanField(default=False)
    disclaimer_accepted_at = models.DateTimeField(null=True, blank=True)
    disclaimer_version = models.CharField(max_length=20, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.code} ({self.course_id}) - {'used' if self.is_used else 'active'}"
