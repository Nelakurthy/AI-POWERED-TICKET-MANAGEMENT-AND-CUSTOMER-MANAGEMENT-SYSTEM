
from django.urls import path

from .views import (
    KnowledgeArticleListView,
    KnowledgeArticleCreateView,
    KnowledgeArticleDetailView,
    KnowledgeArticleUpdateView,
    KnowledgeArticleDeleteView,
)

urlpatterns = [
    path(
        "",
        KnowledgeArticleListView.as_view(),
        name="knowledge-article-list"
    ),

    path(
        "create/",
        KnowledgeArticleCreateView.as_view(),
        name="knowledge-article-create"
    ),

    path(
        "<int:id>/",
        KnowledgeArticleDetailView.as_view(),
        name="knowledge-article-detail"
    ),

    path(
        "<int:id>/update/",
        KnowledgeArticleUpdateView.as_view(),
        name="knowledge-article-update"
    ),

    path(
        "<int:id>/delete/",
        KnowledgeArticleDeleteView.as_view(),
        name="knowledge-article-delete"
    ),
]
