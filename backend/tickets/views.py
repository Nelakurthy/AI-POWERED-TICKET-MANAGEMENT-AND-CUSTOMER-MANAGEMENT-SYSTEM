from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdmin, IsAgent, IsCustomer

from notifications.models import Notification

from sla_management.services import (
    create_ticket_sla,
    recalculate_ticket_sla,
    record_first_response,
    record_ticket_resolution,
)

from .models import (
    Ticket,
    TicketMessage,
    TicketFeedback,
    TicketStatusHistory,
)

from .serializers import (
    TicketSerializer,
    TicketMessageSerializer,
    TicketFeedbackSerializer,
    TicketStatusHistorySerializer,
)


# --------------------------------------------------
# NOTIFICATION HELPER FUNCTIONS
# --------------------------------------------------

def create_notification(recipient, ticket, notification_type, message):
    """
    Create a notification for a specific user.
    """

    if recipient is None:
        return

    Notification.objects.create(
        recipient=recipient,
        ticket=ticket,
        notification_type=notification_type,
        message=message,
    )


def notify_ticket_participants(
    ticket,
    notification_type,
    message,
    exclude_user_ids=None,
):
    """
    Notify the customer and assigned agent.
    """

    excluded_ids = set(exclude_user_ids or [])

    recipients = [ticket.customer]

    if ticket.assigned_agent:
        recipients.append(ticket.assigned_agent)

    notified_ids = set()

    for recipient in recipients:

        if recipient.id in excluded_ids:
            continue

        if recipient.id in notified_ids:
            continue

        create_notification(
            recipient,
            ticket,
            notification_type,
            message,
        )

        notified_ids.add(recipient.id)


# --------------------------------------------------
# STATUS TRANSITION VALIDATION
# --------------------------------------------------

def validate_status_transition(ticket, new_status, user):
    """
    Checks whether a user is allowed to change a ticket
    from its current status to the requested status.
    """

    current_status = ticket.status

    if current_status == new_status:
        return None

    allowed_transitions = {
        (
            Ticket.Status.OPEN,
            Ticket.Status.ASSIGNED,
            User.Role.ADMIN,
        ),
        (
            Ticket.Status.ASSIGNED,
            Ticket.Status.IN_PROGRESS,
            User.Role.AGENT,
        ),
        (
            Ticket.Status.IN_PROGRESS,
            Ticket.Status.RESOLVED,
            User.Role.AGENT,
        ),
        (
            Ticket.Status.RESOLVED,
            Ticket.Status.CLOSED,
            User.Role.ADMIN,
        ),
        (
            Ticket.Status.RESOLVED,
            Ticket.Status.CLOSED,
            User.Role.CUSTOMER,
        ),
        (
            Ticket.Status.RESOLVED,
            Ticket.Status.IN_PROGRESS,
            User.Role.ADMIN,
        ),
        (
            Ticket.Status.CLOSED,
            Ticket.Status.OPEN,
            User.Role.ADMIN,
        ),
    }

    transition = (current_status, new_status, user.role)

    if transition not in allowed_transitions:
        return (
            f"Invalid status transition from {current_status} "
            f"to {new_status} for your role."
        )

    if (
        user.role == User.Role.AGENT
        and ticket.assigned_agent_id != user.id
    ):
        return "Only the assigned agent can update this ticket."

    if (
        user.role == User.Role.CUSTOMER
        and ticket.customer_id != user.id
    ):
        return "You can update only your own ticket."

    return None


# --------------------------------------------------
# STATUS HISTORY RECORDING
# --------------------------------------------------

def record_status_history(ticket, previous_status, user):
    """
    Creates a history record whenever a ticket status changes.
    """

    if previous_status != ticket.status:
        TicketStatusHistory.objects.create(
            ticket=ticket,
            previous_status=previous_status,
            new_status=ticket.status,
            changed_by=user,
        )


# --------------------------------------------------
# STATUS CHANGE NOTIFICATIONS
# --------------------------------------------------

def notify_status_change(ticket, previous_status, user):
    """
    Send notifications when ticket status changes.
    """

    if previous_status == ticket.status:
        return

    if ticket.status == Ticket.Status.RESOLVED:
        notification_type = Notification.NotificationType.TICKET_RESOLVED
        message = (
            f"Ticket {ticket.ticket_number} has been resolved."
        )

    elif ticket.status == Ticket.Status.CLOSED:
        notification_type = Notification.NotificationType.TICKET_CLOSED
        message = (
            f"Ticket {ticket.ticket_number} has been closed."
        )

    else:
        notification_type = Notification.NotificationType.STATUS_CHANGED
        message = (
            f"Ticket {ticket.ticket_number} status changed "
            f"from {previous_status} to {ticket.status}."
        )

    notify_ticket_participants(
        ticket,
        notification_type,
        message,
        exclude_user_ids=[user.id],
    )


# --------------------------------------------------
# CUSTOMER: CREATE TICKET
# --------------------------------------------------

class TicketCreateView(generics.CreateAPIView):
    serializer_class = TicketSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    @transaction.atomic
    def perform_create(self, serializer):

        ticket = serializer.save(customer=self.request.user)

        # Automatically create SLA for the new ticket.
        create_ticket_sla(ticket)

        TicketStatusHistory.objects.create(
            ticket=ticket,
            previous_status=None,
            new_status=ticket.status,
            changed_by=self.request.user,
        )

        # Notify all administrators about the new ticket.
        admins = User.objects.filter(role=User.Role.ADMIN)

        for admin in admins:
            create_notification(
                admin,
                ticket,
                Notification.NotificationType.TICKET_CREATED,
                f"New ticket {ticket.ticket_number} has been created.",
            )


# --------------------------------------------------
# CUSTOMER / AGENT / ADMIN: LIST TICKETS
# --------------------------------------------------

class TicketListView(generics.ListAPIView):
    serializer_class = TicketSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == User.Role.ADMIN:
            return Ticket.objects.select_related(
                "customer", "assigned_agent"
            ).all()

        if user.role == User.Role.CUSTOMER:
            return Ticket.objects.select_related(
                "customer", "assigned_agent"
            ).filter(customer=user)

        if user.role == User.Role.AGENT:
            return Ticket.objects.select_related(
                "customer", "assigned_agent"
            ).filter(assigned_agent=user)

        return Ticket.objects.none()


# --------------------------------------------------
# CUSTOMER / AGENT / ADMIN: VIEW TICKET DETAILS
# --------------------------------------------------

class TicketDetailView(generics.RetrieveAPIView):
    serializer_class = TicketSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "ticket_number"

    def get_queryset(self):
        user = self.request.user

        if user.role == User.Role.ADMIN:
            return Ticket.objects.all()

        if user.role == User.Role.CUSTOMER:
            return Ticket.objects.filter(customer=user)

        if user.role == User.Role.AGENT:
            return Ticket.objects.filter(assigned_agent=user)

        return Ticket.objects.none()


# --------------------------------------------------
# ADMIN: ASSIGN AND UPDATE TICKET
# --------------------------------------------------

class AdminTicketUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @transaction.atomic
    def patch(self, request, ticket_number):

        ticket = get_object_or_404(
            Ticket.objects.select_for_update(),
            ticket_number=ticket_number,
        )

        allowed_fields = {
            "assigned_agent",
            "priority",
            "status",
        }

        submitted_fields = set(request.data.keys())
        invalid_fields = submitted_fields - allowed_fields

        if invalid_fields:
            return Response(
                {
                    "detail": (
                        "You can update only assigned_agent, "
                        "priority and status."
                    ),
                    "invalid_fields": list(invalid_fields),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        previous_status = ticket.status
        previous_agent_id = ticket.assigned_agent_id
        previous_priority = ticket.priority

        data = request.data.copy()

        # Automatically move OPEN tickets to ASSIGNED
        # when an agent is assigned.
        if (
            "assigned_agent" in data
            and data.get("assigned_agent") not in [None, ""]
            and ticket.status == Ticket.Status.OPEN
            and "status" not in data
        ):
            data["status"] = Ticket.Status.ASSIGNED

        if "status" in data:
            error = validate_status_transition(
                ticket,
                data["status"],
                request.user,
            )

            if error:
                return Response(
                    {"detail": error},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        serializer = TicketSerializer(
            ticket,
            data=data,
            partial=True,
        )

        if serializer.is_valid():

            updated_ticket = serializer.save()

            # Recalculate SLA when priority changes.
            if updated_ticket.priority != previous_priority:
                recalculate_ticket_sla(
                    updated_ticket,
                    updated_ticket.priority,
                )

            # Record SLA resolution when ticket becomes RESOLVED.
            if (
                previous_status != Ticket.Status.RESOLVED
                and updated_ticket.status == Ticket.Status.RESOLVED
            ):
                record_ticket_resolution(updated_ticket)

            record_status_history(
                updated_ticket,
                previous_status,
                request.user,
            )

            # Notify the newly assigned agent.
            if (
                updated_ticket.assigned_agent_id
                and updated_ticket.assigned_agent_id != previous_agent_id
            ):
                create_notification(
                    updated_ticket.assigned_agent,
                    updated_ticket,
                    Notification.NotificationType.TICKET_ASSIGNED,
                    (
                        f"Ticket {updated_ticket.ticket_number} "
                        f"has been assigned to you."
                    ),
                )

            # Notify ticket participants about status changes.
            notify_status_change(
                updated_ticket,
                previous_status,
                request.user,
            )

            return Response(
                {
                    "message": "Ticket updated successfully.",
                    "ticket": serializer.data,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )


# --------------------------------------------------
# AGENT: UPDATE ASSIGNED TICKET STATUS
# --------------------------------------------------

class AgentTicketUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAgent]

    @transaction.atomic
    def patch(self, request, ticket_number):

        ticket = get_object_or_404(
            Ticket.objects.select_for_update(),
            ticket_number=ticket_number,
            assigned_agent=request.user,
        )

        if set(request.data.keys()) != {"status"}:
            return Response(
                {
                    "detail": (
                        "Agents can update only the ticket status."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        previous_status = ticket.status
        new_status = request.data.get("status")

        error = validate_status_transition(
            ticket,
            new_status,
            request.user,
        )

        if error:
            return Response(
                {"detail": error},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = TicketSerializer(
            ticket,
            data=request.data,
            partial=True,
        )

        if serializer.is_valid():

            updated_ticket = serializer.save()

            # Record SLA resolution when agent resolves the ticket.
            if (
                previous_status != Ticket.Status.RESOLVED
                and updated_ticket.status == Ticket.Status.RESOLVED
            ):
                record_ticket_resolution(updated_ticket)

            record_status_history(
                updated_ticket,
                previous_status,
                request.user,
            )

            notify_status_change(
                updated_ticket,
                previous_status,
                request.user,
            )

            return Response(
                {
                    "message": "Ticket status updated successfully.",
                    "ticket": serializer.data,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )


# --------------------------------------------------
# CUSTOMER: CLOSE RESOLVED TICKET
# --------------------------------------------------

class CustomerTicketCloseView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    @transaction.atomic
    def post(self, request, ticket_number):

        ticket = get_object_or_404(
            Ticket.objects.select_for_update(),
            ticket_number=ticket_number,
            customer=request.user,
        )

        if ticket.status != Ticket.Status.RESOLVED:
            return Response(
                {
                    "detail": (
                        "You can close only resolved tickets."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        previous_status = ticket.status

        ticket.status = Ticket.Status.CLOSED
        ticket.save(update_fields=["status", "updated_at"])

        record_status_history(
            ticket,
            previous_status,
            request.user,
        )

        notify_status_change(
            ticket,
            previous_status,
            request.user,
        )

        return Response(
            {
                "message": "Ticket closed successfully.",
                "ticket": TicketSerializer(ticket).data,
            },
            status=status.HTTP_200_OK,
        )


# --------------------------------------------------
# CUSTOMER / AGENT / ADMIN: VIEW STATUS HISTORY
# --------------------------------------------------

class TicketStatusHistoryListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, ticket_number):

        user = request.user

        queryset = Ticket.objects.all()

        if user.role == User.Role.CUSTOMER:
            queryset = queryset.filter(customer=user)

        elif user.role == User.Role.AGENT:
            queryset = queryset.filter(assigned_agent=user)

        elif user.role != User.Role.ADMIN:
            queryset = queryset.none()

        ticket = get_object_or_404(
            queryset,
            ticket_number=ticket_number,
        )

        history = TicketStatusHistory.objects.filter(
            ticket=ticket
        ).select_related("ticket", "changed_by")

        serializer = TicketStatusHistorySerializer(
            history,
            many=True,
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


# --------------------------------------------------
# TICKET CONVERSATIONS: VIEW AND SEND MESSAGES
# --------------------------------------------------

class TicketMessageListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_ticket(self, request, ticket_number):

        user = request.user

        queryset = Ticket.objects.select_related(
            "customer",
            "assigned_agent",
        )

        if user.role == User.Role.ADMIN:
            pass

        elif user.role == User.Role.CUSTOMER:
            queryset = queryset.filter(customer=user)

        elif user.role == User.Role.AGENT:
            queryset = queryset.filter(assigned_agent=user)

        else:
            queryset = queryset.none()

        return get_object_or_404(
            queryset,
            ticket_number=ticket_number,
        )

    def get(self, request, ticket_number):

        ticket = self.get_ticket(request, ticket_number)

        messages = TicketMessage.objects.filter(
            ticket=ticket
        ).select_related("sender", "ticket")

        if request.user.role == User.Role.CUSTOMER:
            messages = messages.filter(is_internal=False)

        serializer = TicketMessageSerializer(
            messages,
            many=True,
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    @transaction.atomic
    def post(self, request, ticket_number):

        ticket = self.get_ticket(request, ticket_number)

        serializer = TicketMessageSerializer(
            data=request.data,
            context={"request": request},
        )

        if serializer.is_valid():

            message_instance = serializer.save(
                ticket=ticket,
                sender=request.user,
            )

            # Record first public response from the assigned agent.
            # Internal notes and customer replies do not count.
            if request.user.role == User.Role.AGENT:
                record_first_response(
                    ticket,
                    request.user,
                    is_internal=message_instance.is_internal,
                )

            # Internal notes should not generate notifications.
            if not message_instance.is_internal:

                notification_type = (
                    Notification.NotificationType.NEW_REPLY
                )

                message_text = (
                    f"New reply on ticket {ticket.ticket_number}."
                )

                if request.user.role == User.Role.CUSTOMER:

                    # Notify assigned agent about customer reply.
                    if ticket.assigned_agent:
                        create_notification(
                            ticket.assigned_agent,
                            ticket,
                            notification_type,
                            message_text,
                        )

                elif request.user.role == User.Role.AGENT:

                    # Notify customer about agent reply.
                    create_notification(
                        ticket.customer,
                        ticket,
                        notification_type,
                        message_text,
                    )

                elif request.user.role == User.Role.ADMIN:

                    # Admin replies notify both ticket participants.
                    notify_ticket_participants(
                        ticket,
                        notification_type,
                        message_text,
                        exclude_user_ids=[request.user.id],
                    )

            return Response(
                {
                    "message": "Ticket message sent successfully.",
                    "data": serializer.data,
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )


# --------------------------------------------------
# CUSTOMER / ADMIN / ASSIGNED AGENT: TICKET FEEDBACK
# --------------------------------------------------

class TicketFeedbackView(APIView):
    permission_classes = [IsAuthenticated]

    def get_ticket(self, request, ticket_number):

        user = request.user

        queryset = Ticket.objects.select_related(
            "customer",
            "assigned_agent",
        )

        if user.role == User.Role.ADMIN:
            pass

        elif user.role == User.Role.AGENT:
            queryset = queryset.filter(assigned_agent=user)

        elif user.role == User.Role.CUSTOMER:
            queryset = queryset.filter(customer=user)

        else:
            queryset = queryset.none()

        return get_object_or_404(
            queryset,
            ticket_number=ticket_number,
        )

    def get(self, request, ticket_number):

        ticket = self.get_ticket(request, ticket_number)

        feedback = get_object_or_404(
            TicketFeedback.objects.select_related(
                "ticket",
                "customer",
            ),
            ticket=ticket,
        )

        serializer = TicketFeedbackSerializer(feedback)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    def post(self, request, ticket_number):

        if request.user.role != User.Role.CUSTOMER:
            return Response(
                {
                    "detail": (
                        "Only customers can submit ticket feedback."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        ticket = get_object_or_404(
            Ticket,
            ticket_number=ticket_number,
            customer=request.user,
        )

        if ticket.status not in [
            Ticket.Status.RESOLVED,
            Ticket.Status.CLOSED,
        ]:
            return Response(
                {
                    "detail": (
                        "Feedback can only be submitted for "
                        "resolved or closed tickets."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if TicketFeedback.objects.filter(ticket=ticket).exists():
            return Response(
                {
                    "detail": (
                        "Feedback has already been submitted "
                        "for this ticket."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = TicketFeedbackSerializer(
            data=request.data,
        )

        if serializer.is_valid():

            serializer.save(
                ticket=ticket,
                customer=request.user,
            )

            return Response(
                {
                    "message": "Ticket feedback submitted successfully.",
                    "data": serializer.data,
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )
