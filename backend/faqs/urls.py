
from django.urls import path

from .views import (
    FAQListView,
    FAQCreateView,
    FAQDetailView,
    FAQUpdateView,
    FAQDeleteView,
)

urlpatterns = [
    path("", FAQListView.as_view(), name="faq-list"),
    path("create/", FAQCreateView.as_view(), name="faq-create"),
    path("<int:id>/", FAQDetailView.as_view(), name="faq-detail"),
    path("<int:id>/update/", FAQUpdateView.as_view(), name="faq-update"),
    path("<int:id>/delete/", FAQDeleteView.as_view(), name="faq-delete"),
]
