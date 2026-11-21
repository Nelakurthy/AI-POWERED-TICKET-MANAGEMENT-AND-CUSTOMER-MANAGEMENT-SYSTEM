

from rest_framework import serializers

from .models import FAQ


class FAQSerializer(serializers.ModelSerializer):

    created_by_username = serializers.CharField(
        source="created_by.username",
        read_only=True
    )

    class Meta:
        model = FAQ

        fields = [
            "id",
            "question",
            "answer",
            "category",
            "is_published",
            "created_by",
            "created_by_username",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_by",
            "created_by_username",
            "created_at",
            "updated_at",
        ]

        extra_kwargs = {
            "answer": {
                "required": False,
                "allow_blank": True
            },
            "is_published": {
                "required": False
            }
        }

    def validate_question(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Question cannot be empty."
            )

        return value

    def validate_answer(self, value):
        return value.strip()

    def validate(self, attrs):
        request = self.context.get("request")

        if request and request.user.is_authenticated:
            user = request.user

            if user.role == "CUSTOMER":

                if "answer" in self.initial_data:
                    raise serializers.ValidationError({
                        "answer": (
                            "Customers cannot provide FAQ answers."
                        )
                    })

                if "is_published" in self.initial_data:
                    raise serializers.ValidationError({
                        "is_published": (
                            "Customers cannot publish FAQs."
                        )
                    })

            elif user.role != "ADMIN":
                raise serializers.ValidationError(
                    "You are not allowed to manage FAQs."
                )

        final_answer = attrs.get(
            "answer",
            getattr(self.instance, "answer", "")
        )

        final_published = attrs.get(
            "is_published",
            getattr(self.instance, "is_published", False)
        )

        if final_published and not final_answer.strip():
            raise serializers.ValidationError({
                "answer": (
                    "An answer is required before publishing."
                )
            })

        return attrs
