
from rest_framework import serializers

from accounts.models import User
from .models import (
    Ticket,
    TicketMessage,
    TicketFeedback,
    TicketStatusHistory,
)


class TicketSerializer(serializers.ModelSerializer):

    customer_username = serializers.CharField(
        source="customer.username",
        read_only=True
    )

    customer_email = serializers.EmailField(
        source="customer.email",
        read_only=True
    )

    assigned_agent_username = serializers.CharField(
        source="assigned_agent.username",
        read_only=True
    )

    assigned_agent = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Role.AGENT),
        required=False,
        allow_null=True
    )

    class Meta:
        model = Ticket

        fields = [
            "id",
            "ticket_number",
            "customer",
            "customer_username",
            "customer_email",
            "assigned_agent",
            "assigned_agent_username",
            "subject",
            "description",
            "category",
            "priority",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "ticket_number",
            "customer",
            "customer_username",
            "customer_email",
            "assigned_agent_username",
            "created_at",
            "updated_at",
        ]


class TicketMessageSerializer(serializers.ModelSerializer):

    sender_username = serializers.CharField(
        source="sender.username",
        read_only=True
    )

    sender_role = serializers.CharField(
        source="sender.role",
        read_only=True
    )

    ticket_number = serializers.CharField(
        source="ticket.ticket_number",
        read_only=True
    )

    class Meta:
        model = TicketMessage

        fields = [
            "id",
            "ticket",
            "ticket_number",
            "sender",
            "sender_username",
            "sender_role",
            "message",
            "is_internal",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "ticket",
            "ticket_number",
            "sender",
            "sender_username",
            "sender_role",
            "created_at",
        ]

    def validate_is_internal(self, value):
        request = self.context.get("request")

        if value and (
            not request
            or not request.user.is_authenticated
            or request.user.role not in [
                User.Role.ADMIN,
                User.Role.AGENT,
            ]
        ):
            raise serializers.ValidationError(
                "Only administrators and agents can create internal notes."
            )

        return value

    def validate_message(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Message cannot be empty."
            )

        return value


class TicketFeedbackSerializer(serializers.ModelSerializer):

    ticket_number = serializers.CharField(
        source="ticket.ticket_number",
        read_only=True
    )

    customer_username = serializers.CharField(
        source="customer.username",
        read_only=True
    )

    class Meta:
        model = TicketFeedback

        fields = [
            "id",
            "ticket",
            "ticket_number",
            "customer",
            "customer_username",
            "rating",
            "comment",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "ticket",
            "ticket_number",
            "customer",
            "customer_username",
            "created_at",
            "updated_at",
        ]

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                "Rating must be between 1 and 5."
            )

        return value


class TicketStatusHistorySerializer(serializers.ModelSerializer):

    ticket_number = serializers.CharField(
        source="ticket.ticket_number",
        read_only=True
    )

    changed_by_username = serializers.CharField(
        source="changed_by.username",
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = TicketStatusHistory

        fields = [
            "id",
            "ticket",
            "ticket_number",
            "previous_status",
            "new_status",
            "changed_by",
            "changed_by_username",
            "changed_at",
        ]

        read_only_fields = fields
