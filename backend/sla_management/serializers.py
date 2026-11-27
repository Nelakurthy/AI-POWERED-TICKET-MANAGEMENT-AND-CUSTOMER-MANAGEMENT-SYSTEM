
from rest_framework import serializers

from .models import SLARule, TicketSLA, SLAEscalation


class SLARuleSerializer(serializers.ModelSerializer):

    class Meta:
        model = SLARule
        fields = "__all__"
        read_only_fields = ("created_at", "updated_at")


class TicketSLASerializer(serializers.ModelSerializer):

    ticket_number = serializers.CharField(
        source="ticket.ticket_number",
        read_only=True
    )

    customer_username = serializers.CharField(
        source="ticket.customer.username",
        read_only=True
    )

    assigned_agent_username = serializers.CharField(
        source="ticket.assigned_agent.username",
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = TicketSLA
        fields = [
            "id",
            "ticket",
            "ticket_number",
            "customer_username",
            "assigned_agent_username",
            "sla_rule",
            "priority",
            "started_at",
            "first_response_due_at",
            "resolution_due_at",
            "first_response_at",
            "resolved_at",
            "first_response_breached",
            "resolution_breached",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


class SLAEscalationSerializer(serializers.ModelSerializer):

    ticket_number = serializers.CharField(
        source="ticket_sla.ticket.ticket_number",
        read_only=True
    )

    class Meta:
        model = SLAEscalation
        fields = [
            "id",
            "ticket_sla",
            "ticket_number",
            "breach_type",
            "description",
            "escalated_at",
        ]

        read_only_fields = fields
