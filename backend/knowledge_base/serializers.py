
from rest_framework import serializers
from .models import KnowledgeArticle


class KnowledgeArticleSerializer(serializers.ModelSerializer):

    created_by_username = serializers.CharField(
        source="created_by.username",
        read_only=True
    )

    class Meta:
        model = KnowledgeArticle
        fields = [
            "id",
            "title",
            "content",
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

    def validate_title(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Article title cannot be empty."
            )
        return value.strip()

    def validate_content(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Article content cannot be empty."
            )
        return value.strip()

    def validate(self, attrs):
        request = self.context.get("request")

        if request and request.user.role != "ADMIN":
            if "is_published" in attrs:
                raise serializers.ValidationError({
                    "is_published": "Only admins can publish articles."
                })

        final_published = attrs.get(
            "is_published",
            getattr(self.instance, "is_published", False)
        )

        final_content = attrs.get(
            "content",
            getattr(self.instance, "content", "")
        )

        if final_published and not final_content.strip():
            raise serializers.ValidationError({
                "content": "Article content is required before publishing."
            })

        return attrs
