
from django.conf import settings
from django.db import models


class Notification(models.Model):

    class NotificationType(models.TextChoices):
        TICKET_CREATED = "TICKET_CREATED", "Ticket Created"
        TICKET_ASSIGNED = "TICKET_ASSIGNED", "Ticket Assigned"
        NEW_REPLY = "NEW_REPLY", "New Reply"
        STATUS_CHANGED = "STATUS_CHANGED", "Status Changed"
        TICKET_RESOLVED = "TICKET_RESOLVED", "Ticket Resolved"
        TICKET_CLOSED = "TICKET_CLOSED", "Ticket Closed"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    ticket = models.ForeignKey(
        "tickets.Ticket",
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    notification_type = models.CharField(
        max_length=30,
        choices=NotificationType.choices
    )

    message = models.TextField()

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "notifications"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.recipient.username} - {self.notification_type}"
