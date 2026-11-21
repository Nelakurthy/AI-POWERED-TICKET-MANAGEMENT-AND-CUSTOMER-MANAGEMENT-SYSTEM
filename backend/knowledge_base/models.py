
from django.conf import settings
from django.db import models


class KnowledgeArticle(models.Model):

    class Category(models.TextChoices):
        TECHNICAL = "TECH", "Technical"
        BILLING = "BILL", "Billing"
        ACCOUNTS = "ACC", "Accounts"
        GENERAL = "GEN", "General"

    title = models.CharField(max_length=255)

    content = models.TextField()

    category = models.CharField(
        max_length=4,
        choices=Category.choices,
        default=Category.GENERAL
    )

    is_published = models.BooleanField(default=False)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="knowledge_articles"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "knowledge_articles"
        ordering = ["-created_at"]

    def __str__(self):
        return self.title
