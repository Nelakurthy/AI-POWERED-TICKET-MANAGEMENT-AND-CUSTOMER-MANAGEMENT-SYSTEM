
from django.contrib import admin

from .models import Customer


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "get_username",
        "get_email",
        "company_name",
        "city",
        "state",
        "country",
        "created_at",
    )

    list_filter = (
        "city",
        "state",
        "country",
        "created_at",
    )

    search_fields = (
        "user__username",
        "user__email"
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    ordering = ("-created_at",)

    def get_username(self, obj):
        return obj.user.username

    get_username.short_description = "Username"

    def get_email(self, obj):
        return obj.user.email

    get_email.short_description = "Email"
