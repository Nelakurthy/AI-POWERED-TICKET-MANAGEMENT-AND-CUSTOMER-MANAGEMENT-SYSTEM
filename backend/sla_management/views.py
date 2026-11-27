
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from .models import SLARule, TicketSLA, SLAEscalation

from .serializers import (
    SLARuleSerializer,
    TicketSLASerializer,
    SLAEscalationSerializer,
)


def is_admin(user):
    return user.is_authenticated and user.role == "ADMIN"


class SLARuleViewSet(viewsets.ModelViewSet):

    queryset = SLARule.objects.all()
    serializer_class = SLARuleSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        if not is_admin(self.request.user):
            raise PermissionDenied(
                "Only administrators can manage SLA rules."
            )

        return SLARule.objects.all()

    def perform_create(self, serializer):

        if not is_admin(self.request.user):
            raise PermissionDenied(
                "Only administrators can create SLA rules."
            )

        serializer.save()

    def perform_update(self, serializer):

        if not is_admin(self.request.user):
            raise PermissionDenied(
                "Only administrators can update SLA rules."
            )

        serializer.save()

    def perform_destroy(self, instance):

        if not is_admin(self.request.user):
            raise PermissionDenied(
                "Only administrators can delete SLA rules."
            )

        instance.delete()


class TicketSLAViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = TicketSLASerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user

        queryset = TicketSLA.objects.select_related(
            "ticket",
            "ticket__customer",
            "ticket__assigned_agent",
            "sla_rule",
        )

        if user.role == "ADMIN":
            return queryset

        if user.role == "AGENT":
            return queryset.filter(
                ticket__assigned_agent=user
            )

        if user.role == "CUSTOMER":
            return queryset.filter(
                ticket__customer=user
            )

        return queryset.none()


class SLAEscalationViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = SLAEscalationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user

        queryset = SLAEscalation.objects.select_related(
            "ticket_sla",
            "ticket_sla__ticket",
        )

        if user.role == "ADMIN":
            return queryset

        if user.role == "AGENT":
            return queryset.filter(
                ticket_sla__ticket__assigned_agent=user
            )

        if user.role == "CUSTOMER":
            return queryset.none()

        return queryset.none()
