
from datetime import timedelta

from django.utils import timezone
from django.db import transaction

from .models import SLARule, TicketSLA, SLAEscalation


DEFAULT_SLA_RULES = {
    "URGENT": {
        "first_response_minutes": 15,
        "resolution_minutes": 240,
    },
    "HIGH": {
        "first_response_minutes": 60,
        "resolution_minutes": 480,
    },
    "MEDIUM": {
        "first_response_minutes": 240,
        "resolution_minutes": 1440,
    },
    "LOW": {
        "first_response_minutes": 480,
        "resolution_minutes": 4320,
    },
}


def create_default_sla_rules():
    for priority, values in DEFAULT_SLA_RULES.items():
        SLARule.objects.get_or_create(
            priority=priority,
            defaults={
                **values,
                "is_active": True,
            }
        )


def get_sla_rule(priority):
    create_default_sla_rules()

    try:
        return SLARule.objects.get(
            priority=priority,
            is_active=True
        )
    except SLARule.DoesNotExist:
        raise ValueError(
            f"No active SLA rule found for {priority}"
        )


@transaction.atomic
def create_ticket_sla(ticket, priority=None):
    """
    Create an SLA record for a ticket.
    An explicit priority can be supplied when recalculating.
    """

    existing_sla = TicketSLA.objects.filter(
        ticket=ticket
    ).first()

    if existing_sla:
        return existing_sla

    selected_priority = priority or ticket.priority
    rule = get_sla_rule(selected_priority)

    start_time = ticket.created_at or timezone.now()

    return TicketSLA.objects.create(
        ticket=ticket,
        sla_rule=rule,
        priority=selected_priority,
        started_at=start_time,
        first_response_due_at=(
            start_time +
            timedelta(minutes=rule.first_response_minutes)
        ),
        resolution_due_at=(
            start_time +
            timedelta(minutes=rule.resolution_minutes)
        ),
    )


@transaction.atomic
def recalculate_ticket_sla(ticket, new_priority):
    """
    Recalculate both SLA deadlines when ticket priority changes.
    """

    sla = TicketSLA.objects.select_for_update().filter(
        ticket=ticket
    ).first()

    if not sla:
        return create_ticket_sla(
            ticket,
            priority=new_priority
        )

    rule = get_sla_rule(new_priority)
    current_time = timezone.now()

    sla.sla_rule = rule
    sla.priority = new_priority
    sla.started_at = current_time

    sla.first_response_due_at = (
        current_time +
        timedelta(minutes=rule.first_response_minutes)
    )

    sla.resolution_due_at = (
        current_time +
        timedelta(minutes=rule.resolution_minutes)
    )

    sla.first_response_at = None
    sla.resolved_at = None

    sla.first_response_breached = False
    sla.resolution_breached = False

    sla.save()

    return sla


@transaction.atomic
def record_first_response(ticket, actor, is_internal=False):
    """
    Record the first public response from the assigned agent
    or an administrator. Internal notes are ignored.
    """

    if is_internal:
        return None

    if actor.role not in ("AGENT", "ADMIN"):
        return None

    if actor.role == "AGENT":
        if ticket.assigned_agent_id != actor.id:
            return None

    sla = TicketSLA.objects.select_for_update().filter(
        ticket=ticket
    ).first()

    if not sla or sla.first_response_at:
        return sla

    sla.first_response_at = timezone.now()

    sla.save(
        update_fields=[
            "first_response_at",
            "updated_at",
        ]
    )

    return sla


@transaction.atomic
def record_ticket_resolution(ticket):
    """
    Record when a ticket first reaches RESOLVED status.
    """

    sla = TicketSLA.objects.select_for_update().filter(
        ticket=ticket
    ).first()

    if not sla or sla.resolved_at:
        return sla

    sla.resolved_at = timezone.now()

    sla.save(
        update_fields=[
            "resolved_at",
            "updated_at",
        ]
    )

    return sla


@transaction.atomic
def check_sla_breaches():
    """
    Detect overdue first-response and resolution deadlines.
    Create an escalation only when a new breach is detected.
    """

    current_time = timezone.now()
    breached_count = 0

    # FIRST RESPONSE SLA BREACHES
    sla_records = TicketSLA.objects.select_related(
        "ticket"
    ).filter(
        first_response_at__isnull=True,
        first_response_due_at__lte=current_time,
        first_response_breached=False,
    )

    for sla in sla_records:

        escalation, created = SLAEscalation.objects.get_or_create(
            ticket_sla=sla,
            breach_type=SLAEscalation.BreachType.FIRST_RESPONSE,
            defaults={
                "description": (
                    "First response SLA deadline exceeded."
                )
            }
        )

        sla.first_response_breached = True

        sla.save(
            update_fields=[
                "first_response_breached",
                "updated_at",
            ]
        )

        if created:
            breached_count += 1

    # RESOLUTION SLA BREACHES
    resolution_records = TicketSLA.objects.select_related(
        "ticket"
    ).filter(
        resolved_at__isnull=True,
        resolution_due_at__lte=current_time,
        resolution_breached=False,
    ).exclude(
        ticket__status="RESOLVED"
    ).exclude(
        ticket__status="CLOSED"
    )

    for sla in resolution_records:

        escalation, created = SLAEscalation.objects.get_or_create(
            ticket_sla=sla,
            breach_type=SLAEscalation.BreachType.RESOLUTION,
            defaults={
                "description": (
                    "Resolution SLA deadline exceeded."
                )
            }
        )

        sla.resolution_breached = True

        sla.save(
            update_fields=[
                "resolution_breached",
                "updated_at",
            ]
        )

        if created:
            breached_count += 1

    return breached_count
