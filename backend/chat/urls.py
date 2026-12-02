from django.urls import path

from chat.views import ChatMessageListView, ChatThreadListView

app_name = "chat"

urlpatterns = [
    path("threads/", ChatThreadListView.as_view(), name="threads"),
    path("messages/", ChatMessageListView.as_view(), name="messages"),
]
