from django.urls import path

from .views import (
    ContactMessageCreateView,
    ContactMessageListView,
    ContactMessageStatusUpdateView,
    ContactMessageDeleteView,
)

urlpatterns = [
    path("", ContactMessageCreateView.as_view(), name="contact-create"),

    path("list/", ContactMessageListView.as_view(), name="contact-list"),

    path(
        "<int:pk>/status/",
        ContactMessageStatusUpdateView.as_view(),
        name="contact-status-update"
    ),

    path(
        "<int:pk>/",
        ContactMessageDeleteView.as_view(),
        name="contact-delete"
    ),
]