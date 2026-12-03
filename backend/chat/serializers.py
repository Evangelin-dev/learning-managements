from rest_framework import serializers

from chat.models import ChatMessage


class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.full_name", read_only=True)
    sender_initials = serializers.CharField(source="sender.initials", read_only=True)

    class Meta:
        model = ChatMessage
        fields = [
            "id",
            "student",
            "sender",
            "sender_name",
            "sender_initials",
            "message",
            "is_admin",
            "is_read",
            "read_at",
            "created_at",
        ]
