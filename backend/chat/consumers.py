import json
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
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
        "id": msg.id,
        "student": msg.student_id,
        "sender": msg.sender_id,
        "sender_name": sender.full_name,
        "sender_initials": sender.initials,
        "message": msg.message,
        "is_admin": msg.is_admin,
        "created_at": msg.created_at.isoformat(),
    }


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

        message = str(payload.get("message", "")).strip()
        if not message or len(message) > 2000:
            return

        saved = await _save_message(self.student_id, self.user, message, self.is_admin)
        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "chat.message", "data": saved},
        )

    async def chat_message(self, event):
        await self.send(text_data=json.dumps(event["data"]))
