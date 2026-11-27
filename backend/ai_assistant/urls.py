
from django.urls import path

from .views import (
    AIConversationListCreateView,
    AIConversationDetailView,
    AIChatView,
)


urlpatterns = [
    path(
        "conversations/",
        AIConversationListCreateView.as_view(),
        name="ai-conversation-list-create"
    ),

    path(
        "conversations/<int:id>/",
        AIConversationDetailView.as_view(),
        name="ai-conversation-detail"
    ),

    path(
        "conversations/<int:conversation_id>/chat/",
        AIChatView.as_view(),
        name="ai-chat"
    ),
]
