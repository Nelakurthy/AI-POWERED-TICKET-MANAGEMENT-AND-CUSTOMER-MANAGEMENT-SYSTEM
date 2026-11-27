
from django.urls import path

from .views import (
    AnalyticsOverviewView,
    AgentPerformanceView,
    CustomerAnalyticsView,
    SLAAnalyticsView,
)


urlpatterns = [
    path(
        "overview/",
        AnalyticsOverviewView.as_view(),
        name="analytics-overview"
    ),

    path(
        "agents/",
        AgentPerformanceView.as_view(),
        name="agent-performance"
    ),

    path(
        "customers/",
        CustomerAnalyticsView.as_view(),
        name="customer-analytics"
    ),

    path(
        "sla/",
        SLAAnalyticsView.as_view(),
        name="sla-analytics"
    ),
]
