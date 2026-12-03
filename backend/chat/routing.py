from django.urls import re_path

from chat.consumers import AdminChatNotifyConsumer, ChatConsumer

websocket_urlpatterns = [
    re_path(r"ws/chat/admin/$", AdminChatNotifyConsumer.as_asgi()),
    re_path(r"ws/chat/(?P<student_id>\d+)/$", ChatConsumer.as_asgi()),
]
