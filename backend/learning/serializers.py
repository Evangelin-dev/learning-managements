from rest_framework import serializers

from courses.models import Course
from learning.models import AccessKey, Enrollment, PaymentOrder, SupportTicket


class EnrollmentSerializer(serializers.ModelSerializer):
    course_thumbnail = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = [
            "id",
            "course_id",
            "course_title",
            "course_thumbnail",
            "progress",
            "completed_lessons",
            "total_lessons",
            "access_status",
            "expires_label",
            "expires_at",
            "disclaimer_accepted",
            "disclaimer_accepted_at",
            "disclaimer_version",
            "enrolled_at",
            "updated_at",
        ]

    def get_course_thumbnail(self, obj: Enrollment) -> str | None:
        from courses.serializers import CourseSerializer

        course = Course.objects.filter(slug=obj.course_id).first()
        if not course and str(obj.course_id).isdigit():
            course = Course.objects.filter(pk=int(obj.course_id)).first()
        if not course:
            return None
        return CourseSerializer(context=self.context).get_thumbnail_url(course) or None


class PaymentOrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentOrder
        fields = [
            "id",
            "order_id",
            "course_id",
            "course_title",
            "amount",
            "discount",
            "status",
            "method",
            "transaction_id",
            "disclaimer_accepted",
            "disclaimer_accepted_at",
            "disclaimer_version",
            "created_at",
        ]


class SupportTicketSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = [
            "id",
            "subject",
            "category",
            "message",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "status", "created_at", "updated_at"]

    def validate_subject(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Subject must be at least 3 characters.")
        return cleaned

    def validate_message(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise serializers.ValidationError("Please describe your issue (at least 10 characters).")
        return cleaned


class AdminPaymentOrderSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)
    user_email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = PaymentOrder
        fields = [
            "id",
            "order_id",
            "user",
            "user_name",
            "user_email",
            "course_id",
            "course_title",
            "amount",
            "discount",
            "status",
            "method",
            "transaction_id",
            "disclaimer_accepted",
            "disclaimer_accepted_at",
            "disclaimer_version",
            "created_at",
        ]
        read_only_fields = ["id", "order_id", "user", "user_name", "user_email", "created_at"]


class AdminSupportTicketSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)
    user_email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = SupportTicket
        fields = [
            "id",
            "user",
            "user_name",
            "user_email",
            "subject",
            "category",
            "message",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "user_name",
            "user_email",
            "subject",
            "category",
            "message",
            "created_at",
            "updated_at",
        ]


class AccessKeySerializer(serializers.ModelSerializer):
    used_by_email = serializers.CharField(source="used_by.email", read_only=True, default="")
    used_by_name = serializers.CharField(source="used_by.full_name", read_only=True, default="")

    class Meta:
        model = AccessKey
        fields = [
            "id",
            "code",
            "course_id",
            "course_title",
            "is_used",
            "used_by_email",
            "used_by_name",
            "used_at",
            "disclaimer_accepted",
            "disclaimer_accepted_at",
            "disclaimer_version",
            "created_at",
        ]
