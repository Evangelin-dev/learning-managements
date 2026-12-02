from rest_framework import serializers
from .models import ContactMessage


# Public contact form serializer
class ContactMessageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ContactMessage
        fields = [
            'id',
            'topic',
            'name',
            'email',
            'phone',
            'message',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Name is required.")
        return value.strip()

    def validate_message(self, value):
        if not value.strip():
            raise serializers.ValidationError("Message is required.")
        return value.strip()


# Admin contacts list serializer
class ContactMessageAdminSerializer(serializers.ModelSerializer):

    class Meta:
        model = ContactMessage
        fields = '__all__'
        read_only_fields = [
            'id',
            'name',
            'email',
            'phone',
            'topic',
            'message',
            'created_at',
            'updated_at',
        ]


# Admin status update serializer
class ContactMessageStatusSerializer(serializers.ModelSerializer):

    class Meta:
        model = ContactMessage
        fields = ['status']