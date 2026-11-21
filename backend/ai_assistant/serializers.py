
from rest_framework import serializers

from .models import AIConversation, AIMessage


class AIMessageSerializer(serializers.ModelSerializer):

    class Meta:
        model = AIMessage
        fields = [
            "id",
            "conversation",
            "role",
            "content",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "conversation",
            "role",
            "content",
            "created_at",
        ]


class AIConversationSerializer(serializers.ModelSerializer):

    messages = AIMessageSerializer(
        many=True,
        read_only=True
    )

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    class Meta:
        model = AIConversation
        fields = [
            "id",
            "user",
            "username",
            "title",
            "messages",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "username",
            "messages",
            "created_at",
            "updated_at",
        ]
