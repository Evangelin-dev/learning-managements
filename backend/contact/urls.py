from django.urls import path

from contact.views import (
    ContactCreateView,
    ContactDeleteView,
    ContactListView,
    ContactStatusUpdateView,
)

app_name = "contact"

urlpatterns = [
    path("", ContactCreateView.as_view(), name="create"),
    path("list/", ContactListView.as_view(), name="list"),
    path("<int:pk>/status/", ContactStatusUpdateView.as_view(), name="status"),
    path("<int:pk>/", ContactDeleteView.as_view(), name="delete"),
]
