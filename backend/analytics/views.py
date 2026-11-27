
from django.db.models import Count, Q

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from accounts.models import User
from customers.models import Customer
from tickets.models import Ticket
from sla_management.models import TicketSLA, SLAEscalation


def check_admin(user):
    if user.role != "ADMIN":
        raise PermissionDenied(
            "Only administrators can access analytics."
        )


class AnalyticsOverviewView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        check_admin(request.user)

        total_tickets = Ticket.objects.count()

        status_counts = (
            Ticket.objects
            .values("status")
            .annotate(count=Count("id"))
            .order_by("status")
        )

        priority_counts = (
            Ticket.objects
            .values("priority")
            .annotate(count=Count("id"))
            .order_by("priority")
        )

        category_counts = (
            Ticket.objects
            .values("category")
            .annotate(count=Count("id"))
            .order_by("category")
        )

        resolved_tickets = Ticket.objects.filter(
            status="RESOLVED"
        ).count()

        closed_tickets = Ticket.objects.filter(
            status="CLOSED"
        ).count()

        active_tickets = Ticket.objects.filter(
            status__in=["OPEN", "ASSIGNED", "IN_PROGRESS"]
        ).count()

        return Response({
            "total_tickets": total_tickets,
            "resolved_tickets": resolved_tickets,
            "closed_tickets": closed_tickets,
            "active_tickets": active_tickets,
            "status_breakdown": list(status_counts),
            "priority_breakdown": list(priority_counts),
            "category_breakdown": list(category_counts),
        })


class AgentPerformanceView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        check_admin(request.user)

        agents = User.objects.filter(
            role="AGENT"
        ).annotate(
            total_assigned=Count("assigned_tickets"),
            resolved_count=Count(
                "assigned_tickets",
                filter=Q(assigned_tickets__status="RESOLVED")
            ),
            closed_count=Count(
                "assigned_tickets",
                filter=Q(assigned_tickets__status="CLOSED")
            ),
            in_progress_count=Count(
                "assigned_tickets",
                filter=Q(assigned_tickets__status="IN_PROGRESS")
            ),
            active_workload=Count(
                "assigned_tickets",
                filter=Q(
                    assigned_tickets__status__in=[
                        "ASSIGNED",
                        "IN_PROGRESS"
                    ]
                )
            )
        ).order_by("id")

        agent_data = []

        for agent in agents:
            agent_data.append({
                "agent_id": agent.id,
                "username": agent.username,
                "email": agent.email,
                "total_assigned": agent.total_assigned,
                "resolved_tickets": agent.resolved_count,
                "closed_tickets": agent.closed_count,
                "in_progress_tickets": agent.in_progress_count,
                "active_workload": agent.active_workload,
            })

        return Response({
            "total_agents": agents.count(),
            "agent_performance": agent_data,
        })


class CustomerAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        check_admin(request.user)

        customers = Customer.objects.select_related(
            "user"
        ).annotate(
            total_tickets=Count("user__customer_tickets")
        ).order_by("-total_tickets", "id")

        total_customers = Customer.objects.count()

        active_customers = Customer.objects.filter(
            user__is_active=True
        ).count()

        inactive_customers = Customer.objects.filter(
            user__is_active=False
        ).count()

        total_customer_tickets = Ticket.objects.filter(
            customer__role="CUSTOMER"
        ).count()

        customer_data = []

        for customer in customers:
            customer_data.append({
                "customer_id": customer.user.id,
                "username": customer.user.username,
                "email": customer.user.email,
                "company_name": customer.company_name,
                "is_active": customer.user.is_active,
                "total_tickets": customer.total_tickets,
            })

        return Response({
            "total_customers": total_customers,
            "active_customers": active_customers,
            "inactive_customers": inactive_customers,
            "total_customer_tickets": total_customer_tickets,
            "customer_performance": customer_data,
            "top_5_customers": customer_data[:5],
        })


class SLAAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        check_admin(request.user)

        sla_records = TicketSLA.objects.select_related(
            "ticket",
            "sla_rule"
        ).prefetch_related(
            "escalations"
        )

        total_sla_records = sla_records.count()

        first_response_breaches = sla_records.filter(
            first_response_breached=True
        ).count()

        resolution_breaches = sla_records.filter(
            resolution_breached=True
        ).count()

        first_responses_completed = sla_records.filter(
            first_response_at__isnull=False
        ).count()

        resolutions_completed = sla_records.filter(
            resolved_at__isnull=False
        ).count()

        total_escalations = SLAEscalation.objects.count()

        # A completed SLA is compliant only if neither
        # first response nor resolution was breached.
        completed_sla_records = sla_records.filter(
            resolved_at__isnull=False
        )

        compliant_records = completed_sla_records.filter(
            first_response_breached=False,
            resolution_breached=False
        ).count()

        completed_count = completed_sla_records.count()

        if completed_count > 0:
            compliance_percentage = round(
                (compliant_records / completed_count) * 100,
                2
            )
        else:
            compliance_percentage = 0

        ticket_sla_data = []

        for sla in sla_records:
            ticket_sla_data.append({
                "ticket_id": sla.ticket.id,
                "ticket_number": sla.ticket.ticket_number,
                "priority": sla.priority,
                "status": sla.ticket.status,
                "first_response_due_at": sla.first_response_due_at,
                "first_response_at": sla.first_response_at,
                "first_response_breached": sla.first_response_breached,
                "resolution_due_at": sla.resolution_due_at,
                "resolved_at": sla.resolved_at,
                "resolution_breached": sla.resolution_breached,
                "escalation_count": sla.escalations.count(),
            })

        return Response({
            "total_sla_records": total_sla_records,
            "first_responses_completed": first_responses_completed,
            "resolutions_completed": resolutions_completed,
            "first_response_breaches": first_response_breaches,
            "resolution_breaches": resolution_breaches,
            "total_escalations": total_escalations,
            "completed_sla_records": completed_count,
            "compliant_sla_records": compliant_records,
            "sla_compliance_percentage": compliance_percentage,
            "ticket_sla_details": ticket_sla_data,
        })
