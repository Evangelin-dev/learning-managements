from django.contrib import admin

from learning.models import Enrollment, PaymentOrder, SupportTicket


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ("user", "course_id", "progress", "access_status", "expires_at", "enrolled_at")
    list_filter = ("access_status",)
    search_fields = ("user__email", "course_id", "course_title")


@admin.register(PaymentOrder)
class PaymentOrderAdmin(admin.ModelAdmin):
    list_display = ("order_id", "user", "course_id", "amount", "status", "method", "created_at")
    list_filter = ("status", "method")
    search_fields = ("order_id", "user__email", "transaction_id")


@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display = ("subject", "user", "category", "status", "created_at")
    list_filter = ("status", "category")
    search_fields = ("subject", "user__email")
