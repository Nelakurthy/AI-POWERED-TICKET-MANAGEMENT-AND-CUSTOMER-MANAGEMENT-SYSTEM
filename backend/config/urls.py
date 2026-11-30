
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def home(request):
    return JsonResponse({
        "message": "Welcome to AI-Powered Ticket Management System",
        "status": "Running",
        "authentication": {
            "register": "/api/auth/register/",
            "login": "/api/auth/login/",
            "refresh": "/api/auth/refresh/",
            "logout": "/api/auth/logout/",
            "current_user": "/api/auth/me/",
        },
        "customers": {
            "profile": "/api/customers/profile/",
            "list": "/api/customers/list/",
        }
    })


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

    # AI Assistant API
    path("api/ai/", include("ai_assistant.urls")),
]
