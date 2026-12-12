
from django.contrib import admin
from django.urls import path, include
from django.shortcuts import render


def home(request):
    return render(request, "index.html")


urlpatterns = [
    path("", home, name="home"),
    path("admin/", admin.site.urls),

    path("api/auth/", include("accounts.urls")),
    path("api/customers/", include("customers.urls")),
    path("api/agents/", include("agents.urls")),
    path("api/tickets/", include("tickets.urls")),
    path("api/faqs/", include("faqs.urls")),
    path("api/knowledge-base/", include("knowledge_base.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/sla/", include("sla_management.urls")),
    path("api/analytics/", include("analytics.urls")),
    path("api/ai/", include("ai_assistant.urls")),
]
