
from django.urls import path

from .views import (
    CustomerProfileView,
    CustomerListView,
    CustomerDetailView,
    CustomerActivateView,
    CustomerDeactivateView,
)


urlpatterns = [
    path(
        "profile/",
        CustomerProfileView.as_view(),
        name="customer-profile"
    ),

    path(
        "list/",
        CustomerListView.as_view(),
        name="customer-list"
    ),

    path(
        "<int:pk>/",
        CustomerDetailView.as_view(),
        name="customer-detail"
    ),

    path(
        "<int:pk>/activate/",
        CustomerActivateView.as_view(),
        name="customer-activate"
    ),

    path(
        "<int:pk>/deactivate/",
        CustomerDeactivateView.as_view(),
        name="customer-deactivate"
    ),
]
