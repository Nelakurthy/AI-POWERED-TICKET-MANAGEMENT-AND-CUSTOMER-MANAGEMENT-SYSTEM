
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    model = User

    list_display = (
        "id",
        "username",
        "email",
        "phone_number",
        "role",
        "is_staff",
        "is_active",
    )

    list_filter = (
        "role",
        "is_staff",
        "is_active",
    )

    search_fields = (
        "username",
        "email",
        "phone_number",
    )

    ordering = ("id",)

    fieldsets = UserAdmin.fieldsets + (
        (
            "SmartDesk Information",
            {
                "fields": (
                    "phone_number",
                    "role",
                )
            }
        ),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        (
            "SmartDesk Information",
            {
                "fields": (
                    "email",
                    "phone_number",
                    "role",
                )
            }
        ),
    )
