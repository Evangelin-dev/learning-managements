import json
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

from chat.models import ChatMessage
from users.authentication import ActiveUserJWTAuthentication
from users.models import User


@database_sync_to_async
def _authenticate_token(raw_token: str) -> User | None:
    if not raw_token:
        return None
    auth = ActiveUserJWTAuthentication()
    try:
        validated = auth.get_validated_token(raw_token)
        return auth.get_user(validated)
    except (InvalidToken, TokenError, Exception):
        return None


@database_sync_to_async
def _save_message(student_id: int, sender: User, message: str, is_admin: bool) -> dict:
    msg = ChatMessage.objects.create(
        student_id=student_id,
        sender=sender,
        message=message,
        is_admin=is_admin,
    )
    return {
        "type": "message",
        "id": msg.id,
        "student": msg.student_id,
        "sender": msg.sender_id,
        "sender_name": sender.full_name,
        "sender_initials": sender.initials,
        "message": msg.message,
        "is_admin": msg.is_admin,
        "is_read": msg.is_read,
        "read_at": None,
        "created_at": msg.created_at.isoformat(),
    }


@database_sync_to_async
def _mark_room_read(student_id: int, reader_is_admin: bool) -> str:
    now = timezone.now()
    ChatMessage.objects.filter(
        student_id=student_id,
        is_admin=not reader_is_admin,
        is_read=False,
    ).update(is_read=True, read_at=now)
    return now.isoformat()


class ChatConsumer(AsyncWebsocketConsumer):
    """Real-time WebSocket consumer for student <-> admin chat."""

    async def connect(self):
        self.student_id = int(self.scope["url_route"]["kwargs"]["student_id"])
        query = parse_qs(self.scope.get("query_string", b"").decode())
        token = (query.get("token") or [""])[0]

        user = await _authenticate_token(token)
        if not user:
            await self.close(code=4001)
            return

        is_admin = bool(user.is_staff or user.is_superuser or user.role == User.Role.ADMIN)
        if not is_admin and user.id != self.student_id:
            await self.close(code=4003)
            return

        self.user = user
        self.is_admin = is_admin
        self.room_group_name = f"chat_{self.student_id}"

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "room_group_name"):
            await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data=None, bytes_data=None):
        if not text_data:
            return
        try:
            payload = json.loads(text_data)
        except json.JSONDecodeError:
            return

        if payload.get("type") == "mark_read":
            read_at = await _mark_room_read(self.student_id, self.is_admin)
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    "type": "chat.read",
                    "data": {
                        "type": "read_receipt",
                        "reader_is_admin": self.is_admin,
                        "read_at": read_at,
                    },
                },
            )
            return

        message = str(payload.get("message", "")).strip()
        if not message or len(message) > 2000:
            return

        saved = await _save_message(self.student_id, self.user, message, self.is_admin)
        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "chat.message", "data": saved},
        )
        if not self.is_admin:
            await self.channel_layer.group_send(
                "admin_chat_notify",
                {"type": "chat.notify", "data": saved},
            )

    async def chat_message(self, event):
        await self.send(text_data=json.dumps(event["data"]))

    async def chat_read(self, event):
        await self.send(text_data=json.dumps(event["data"]))


class AdminChatNotifyConsumer(AsyncWebsocketConsumer):
    """Real-time notification stream for admins when any student sends a message."""

    async def connect(self):
        query = parse_qs(self.scope.get("query_string", b"").decode())
        token = (query.get("token") or [""])[0]
        user = await _authenticate_token(token)
        if not user:
            await self.close(code=4001)
            return

        is_admin = bool(user.is_staff or user.is_superuser or user.role == User.Role.ADMIN)
        if not is_admin:
            await self.close(code=4003)
            return

        self.group_name = "admin_chat_notify"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def chat_notify(self, event):
        await self.send(text_data=json.dumps(event["data"]))
