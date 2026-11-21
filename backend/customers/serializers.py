
from rest_framework import serializers

from .models import Customer


class CustomerSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    email = serializers.EmailField(
        source="user.email",
        read_only=True
    )

    phone_number = serializers.CharField(
        source="user.phone_number",
        read_only=True
    )

    class Meta:
        model = Customer
        fields = [
            "id",
            "username",
            "email",
            "phone_number",
            "company_name",
            "address",
            "city",
            "state",
            "postal_code",
            "country",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "username",
            "email",
            "phone_number",
            "created_at",
            "updated_at",
        ]
