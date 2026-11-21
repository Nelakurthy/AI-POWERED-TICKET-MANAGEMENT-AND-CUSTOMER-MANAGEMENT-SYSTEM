
from django.conf import settings
from django.db import models, transaction
from django.core.validators import MinValueValidator, MaxValueValidator


class TicketCounter(models.Model):
    """
    Maintains an independent ticket-number sequence for each category.
    """

    category = models.CharField(max_length=4, unique=True)
    last_number = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "ticket_counters"

    def __str__(self):
        return f"{self.category} - {self.last_number}"


class Ticket(models.Model):

    class Category(models.TextChoices):
        TECHNICAL = "TECH", "Technical"
        BILLING = "BILL", "Billing"
        ACCOUNTS = "ACC", "Accounts"
        GENERAL = "GEN", "General"

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        URGENT = "URGENT", "Urgent"

    class Status(models.TextChoices):
        OPEN = "OPEN", "Open"
        ASSIGNED = "ASSIGNED", "Assigned"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        RESOLVED = "RESOLVED", "Resolved"
        CLOSED = "CLOSED", "Closed"

    ticket_number = models.CharField(
        max_length=20,
        unique=True,
        editable=False
    )

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_tickets"
    )

    assigned_agent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_tickets",
        limit_choices_to={"role": "AGENT"}
    )

    subject = models.CharField(max_length=200)
    description = models.TextField()

    category = models.CharField(
        max_length=4,
        choices=Category.choices,
        default=Category.GENERAL
    )

    priority = models.CharField(
        max_length=10,
        choices=Priority.choices,
        default=Priority.MEDIUM
    )

    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.OPEN
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "tickets"
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if self.ticket_number:
            return super().save(*args, **kwargs)

        with transaction.atomic():
            counter, created = TicketCounter.objects.get_or_create(
                category=self.category,
                defaults={"last_number": 0}
            )

            counter = TicketCounter.objects.select_for_update().get(
                pk=counter.pk
            )

            existing_numbers = Ticket.objects.filter(
                category=self.category
            ).values_list("ticket_number", flat=True)

            highest_existing_number = 0

            for existing_number in existing_numbers:
                prefix, separator, number = existing_number.partition("-")

                if prefix == self.category and separator and number.isdigit():
                    highest_existing_number = max(
                        highest_existing_number,
                        int(number)
                    )

            next_number = max(
                counter.last_number,
                highest_existing_number
            ) + 1

            self.ticket_number = f"{self.category}-{next_number:04d}"

            counter.last_number = next_number
            counter.save(update_fields=["last_number"])

            super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.ticket_number} - {self.subject}"


class TicketMessage(models.Model):

    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name="messages"
    )

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ticket_messages"
    )

    message = models.TextField()

    is_internal = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ticket_messages"
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.ticket.ticket_number} - {self.sender.username}"


class TicketFeedback(models.Model):
    """
    Stores customer feedback for a resolved or closed ticket.
    One feedback record is allowed per ticket.
    """

    ticket = models.OneToOneField(
        Ticket,
        on_delete=models.CASCADE,
        related_name="feedback"
    )

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ticket_feedback"
    )

    rating = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5)
        ]
    )

    comment = models.TextField(
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ticket_feedback"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.ticket.ticket_number} - {self.rating}/5"


class TicketStatusHistory(models.Model):
    """
    Records every status change made to a ticket.
    """

    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name="status_history"
    )

    previous_status = models.CharField(
        max_length=15,
        choices=Ticket.Status.choices,
        blank=True,
        null=True
    )

    new_status = models.CharField(
        max_length=15,
        choices=Ticket.Status.choices
    )

    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="ticket_status_changes"
    )

    changed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ticket_status_history"
        ordering = ["changed_at"]

    def __str__(self):
        return (
            f"{self.ticket.ticket_number}: "
            f"{self.previous_status} -> {self.new_status}"
        )
