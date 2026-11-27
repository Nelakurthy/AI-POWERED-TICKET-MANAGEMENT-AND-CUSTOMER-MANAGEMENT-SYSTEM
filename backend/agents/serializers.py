
from rest_framework import serializers

from .models import Agent


class AgentSerializer(serializers.ModelSerializer):

    user_id = serializers.IntegerField(
        source="user.id",
        read_only=True
    )

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    email = serializers.EmailField(
        source="user.email",
        read_only=True
    )

    phone_number = serializers.CharField(
        source="user.phone_number",
        read_only=True
    )

    class Meta:
        model = Agent

        fields = [
            "id",
            "user_id",
            "username",
            "email",
            "phone_number",
            "department",
            "skills",
            "is_available",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "user_id",
            "username",
            "email",
            "phone_number",
            "created_at",
            "updated_at",
        ]
