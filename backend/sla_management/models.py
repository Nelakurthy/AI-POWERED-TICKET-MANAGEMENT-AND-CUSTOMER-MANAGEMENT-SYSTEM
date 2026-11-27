
from django.db import models
from django.core.validators import MinValueValidator


class SLARule(models.Model):

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        URGENT = "URGENT", "Urgent"

    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        unique=True
    )

    first_response_minutes = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    resolution_minutes = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["first_response_minutes"]

    def __str__(self):
        return f"{self.priority} SLA Rule"


class TicketSLA(models.Model):

    ticket = models.OneToOneField(
        "tickets.Ticket",
        on_delete=models.CASCADE,
        related_name="sla_record"
    )

    sla_rule = models.ForeignKey(
        SLARule,
        on_delete=models.PROTECT,
        related_name="ticket_slas"
    )

    priority = models.CharField(max_length=20)

    started_at = models.DateTimeField()

    first_response_due_at = models.DateTimeField()
    resolution_due_at = models.DateTimeField()

    first_response_at = models.DateTimeField(
        null=True,
        blank=True
    )

    resolved_at = models.DateTimeField(
        null=True,
        blank=True
    )

    first_response_breached = models.BooleanField(
        default=False
    )

    resolution_breached = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"SLA - {self.ticket.ticket_number}"

    @property
    def is_first_response_met(self):
        return self.first_response_at is not None

    @property
    def is_resolution_met(self):
        return self.resolved_at is not None


class SLAEscalation(models.Model):

    class BreachType(models.TextChoices):
        FIRST_RESPONSE = "FIRST_RESPONSE", "First Response"
        RESOLUTION = "RESOLUTION", "Resolution"

    ticket_sla = models.ForeignKey(
        TicketSLA,
        on_delete=models.CASCADE,
        related_name="escalations"
    )

    breach_type = models.CharField(
        max_length=30,
        choices=BreachType.choices
    )

    description = models.TextField()

    escalated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-escalated_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["ticket_sla", "breach_type"],
                name="unique_sla_breach_type"
            )
        ]

    def __str__(self):
        return (
            f"{self.ticket_sla.ticket.ticket_number} - "
            f"{self.breach_type}"
        )
