
from django.db.models import Q

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from .models import KnowledgeArticle
from .serializers import KnowledgeArticleSerializer


class KnowledgeArticleListView(generics.ListAPIView):
    serializer_class = KnowledgeArticleSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == "ADMIN":
            queryset = KnowledgeArticle.objects.all()
        else:
            queryset = KnowledgeArticle.objects.filter(
                is_published=True
            )

        search = self.request.query_params.get("search")

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(content__icontains=search)
            )

        category = self.request.query_params.get("category")

        if category:
            queryset = queryset.filter(category=category)

        return queryset


class KnowledgeArticleCreateView(generics.CreateAPIView):
    queryset = KnowledgeArticle.objects.all()
    serializer_class = KnowledgeArticleSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        if request.user.role != "ADMIN":
            raise PermissionDenied(
                "Only administrators can create articles."
            )

        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class KnowledgeArticleDetailView(generics.RetrieveAPIView):
    serializer_class = KnowledgeArticleSerializer
    lookup_field = "id"
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == "ADMIN":
            return KnowledgeArticle.objects.all()

        return KnowledgeArticle.objects.filter(
            is_published=True
        )


class KnowledgeArticleUpdateView(generics.UpdateAPIView):
    queryset = KnowledgeArticle.objects.all()
    serializer_class = KnowledgeArticleSerializer
    lookup_field = "id"
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == "ADMIN":
            return KnowledgeArticle.objects.all()

        return KnowledgeArticle.objects.none()


class KnowledgeArticleDeleteView(generics.DestroyAPIView):
    queryset = KnowledgeArticle.objects.all()
    lookup_field = "id"
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == "ADMIN":
            return KnowledgeArticle.objects.all()

        return KnowledgeArticle.objects.none()
