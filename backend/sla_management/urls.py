
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    SLARuleViewSet,
    TicketSLAViewSet,
    SLAEscalationViewSet,
)

router = DefaultRouter()

router.register(
    r"rules",
    SLARuleViewSet,
    basename="sla-rule"
)

router.register(
    r"tickets",
    TicketSLAViewSet,
    basename="ticket-sla"
)

router.register(
    r"escalations",
    SLAEscalationViewSet,
    basename="sla-escalation"
)

urlpatterns = [
    path("", include(router.urls)),
]
