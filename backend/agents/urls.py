
from django.urls import path

from .views import (
    AgentCreateView,
    AgentListView,
    AgentDetailView,
    AgentUpdateView,
    AgentActivateView,
    AgentDeactivateView,
    AgentDeleteView,
    AgentProfileView,
)

urlpatterns = [
    path(
        "create/",
        AgentCreateView.as_view(),
        name="agent-create"
    ),

    path(
        "list/",
        AgentListView.as_view(),
        name="agent-list"
    ),

    path(
        "profile/",
        AgentProfileView.as_view(),
        name="agent-profile"
    ),

    path(
        "<int:pk>/",
        AgentDetailView.as_view(),
        name="agent-detail"
    ),

    path(
        "<int:pk>/update/",
        AgentUpdateView.as_view(),
        name="agent-update"
    ),

    path(
        "<int:pk>/activate/",
        AgentActivateView.as_view(),
        name="agent-activate"
    ),

    path(
        "<int:pk>/deactivate/",
        AgentDeactivateView.as_view(),
        name="agent-deactivate"
    ),

    path(
        "<int:pk>/delete/",
        AgentDeleteView.as_view(),
        name="agent-delete"
    ),
]
