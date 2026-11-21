
from django.conf import settings
from django.db import models


class Agent(models.Model):

    class Department(models.TextChoices):
        TECHNICAL = "TECHNICAL", "Technical"
        BILLING = "BILLING", "Billing"
        ACCOUNTS = "ACCOUNTS", "Accounts"
        GENERAL = "GENERAL", "General"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="agent_profile"
    )

    department = models.CharField(
        max_length=20,
        choices=Department.choices,
        default=Department.GENERAL
    )

    skills = models.TextField(blank=True)

    is_available = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "agents"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} - Agent"
