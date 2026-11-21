
from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):

    recipient_username = serializers.CharField(
        source="recipient.username",
        read_only=True
    )

    ticket_number = serializers.CharField(
        source="ticket.ticket_number",
        read_only=True
    )

    class Meta:
        model = Notification
        fields = [
            "id",
            "recipient",
            "recipient_username",
            "ticket",
            "ticket_number",
            "notification_type",
            "message",
            "is_read",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "recipient",
            "recipient_username",
            "ticket",
            "ticket_number",
            "notification_type",
            "message",
            "created_at",
        ]
