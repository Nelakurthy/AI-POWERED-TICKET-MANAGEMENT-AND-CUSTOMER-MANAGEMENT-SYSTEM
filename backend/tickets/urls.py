
from django.urls import path

from .views import (
    TicketCreateView,
    TicketListView,
    TicketDetailView,
    AdminTicketUpdateView,
    AgentTicketUpdateView,
    CustomerTicketCloseView,
    TicketStatusHistoryListView,
    TicketMessageListCreateView,
    TicketFeedbackView,
)


urlpatterns = [

    # CUSTOMER: CREATE TICKET
    path(
        "create/",
        TicketCreateView.as_view(),
        name="ticket-create"
    ),

    # CUSTOMER / AGENT / ADMIN: LIST TICKETS
    path(
        "list/",
        TicketListView.as_view(),
        name="ticket-list"
    ),

    # CUSTOMER / AGENT / ADMIN: VIEW TICKET DETAILS
    path(
        "detail/<str:ticket_number>/",
        TicketDetailView.as_view(),
        name="ticket-detail"
    ),

    # ADMIN: ASSIGN AND UPDATE TICKET
    path(
        "admin/<str:ticket_number>/update/",
        AdminTicketUpdateView.as_view(),
        name="admin-ticket-update"
    ),

    # AGENT: UPDATE ASSIGNED TICKET STATUS
    path(
        "agent/<str:ticket_number>/update/",
        AgentTicketUpdateView.as_view(),
        name="agent-ticket-update"
    ),

    # CUSTOMER: CLOSE RESOLVED TICKET
    path(
        "<str:ticket_number>/close/",
        CustomerTicketCloseView.as_view(),
        name="customer-ticket-close"
    ),

    # CUSTOMER / AGENT / ADMIN: VIEW STATUS HISTORY
    path(
        "<str:ticket_number>/status-history/",
        TicketStatusHistoryListView.as_view(),
        name="ticket-status-history"
    ),

    # CUSTOMER / ADMIN / ASSIGNED AGENT: FEEDBACK
    path(
        "<str:ticket_number>/feedback/",
        TicketFeedbackView.as_view(),
        name="ticket-feedback"
    ),

    # CUSTOMER / ADMIN / ASSIGNED AGENT: MESSAGES
    path(
        "<str:ticket_number>/messages/",
        TicketMessageListCreateView.as_view(),
        name="ticket-messages"
    ),

]
