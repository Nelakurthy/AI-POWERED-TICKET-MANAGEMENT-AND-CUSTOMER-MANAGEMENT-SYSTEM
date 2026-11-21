
from django.conf import settings
from django.db import models


class FAQ(models.Model):

    class Category(models.TextChoices):
        TECHNICAL = "TECH", "Technical"
        BILLING = "BILL", "Billing"
        ACCOUNTS = "ACC", "Accounts"
        GENERAL = "GEN", "General"

    question = models.CharField(max_length=255)

    # Customers can submit questions without answers.
    answer = models.TextField(
        blank=True,
        default=""
    )

    category = models.CharField(
        max_length=4,
        choices=Category.choices,
        default=Category.GENERAL
    )

    # New FAQs remain unpublished until an admin approves them.
    is_published = models.BooleanField(default=False)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_faqs"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "faqs"
        ordering = ["-created_at"]

    def __str__(self):
        return self.question
