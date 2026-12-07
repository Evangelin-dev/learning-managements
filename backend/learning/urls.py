from django.urls import path

from learning.views import (
    AdminAccessKeyListCreateView,
    AdminOrderDetailView,
    AdminOrderListView,
    AdminSupportTicketDetailView,
    AdminSupportTicketListView,
    DashboardOverviewView,
    EnrollmentListView,
    PaymentHistoryListView,
    RedeemAccessKeyView,
    SupportTicketListCreateView,
)

app_name = "learning"

urlpatterns = [
    path("overview/", DashboardOverviewView.as_view(), name="overview"),
    path("enrollments/", EnrollmentListView.as_view(), name="enrollments"),
    path("payments/", PaymentHistoryListView.as_view(), name="payments"),
    path("support/", SupportTicketListCreateView.as_view(), name="support"),
    path("redeem-key/", RedeemAccessKeyView.as_view(), name="redeem-key"),
    path("admin/keys/", AdminAccessKeyListCreateView.as_view(), name="admin-keys"),
    path("admin/orders/", AdminOrderListView.as_view(), name="admin-orders"),
    path("admin/orders/<str:order_id>/", AdminOrderDetailView.as_view(), name="admin-order-detail"),
    path("admin/support/", AdminSupportTicketListView.as_view(), name="admin-support"),
    path("admin/support/<int:pk>/", AdminSupportTicketDetailView.as_view(), name="admin-support-detail"),
]
