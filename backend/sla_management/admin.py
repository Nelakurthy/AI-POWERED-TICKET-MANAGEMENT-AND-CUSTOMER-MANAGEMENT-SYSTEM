
from django.contrib import admin

from .models import SLARule, TicketSLA, SLAEscalation


@admin.register(SLARule)
class SLARuleAdmin(admin.ModelAdmin):

    list_display = (
        "priority",
        "first_response_minutes",
        "resolution_minutes",
        "is_active",
    )

    list_filter = ("priority", "is_active")

    search_fields = ("priority",)


@admin.register(TicketSLA)
class TicketSLAAdmin(admin.ModelAdmin):

    list_display = (
        "ticket",
        "priority",
        "first_response_due_at",
        "resolution_due_at",
        "first_response_breached",
        "resolution_breached",
    )

    list_filter = (
        "priority",
        "first_response_breached",
        "resolution_breached",
    )

    search_fields = ("ticket__ticket_number",)

    readonly_fields = (
        "started_at",
        "first_response_due_at",
        "resolution_due_at",
        "first_response_at",
        "resolved_at",
    )


@admin.register(SLAEscalation)
class SLAEscalationAdmin(admin.ModelAdmin):

    list_display = (
        "ticket_sla",
        "breach_type",
        "escalated_at",
    )

    list_filter = ("breach_type",)

    search_fields = ("ticket_sla__ticket__ticket_number",)

    readonly_fields = ("escalated_at",)
