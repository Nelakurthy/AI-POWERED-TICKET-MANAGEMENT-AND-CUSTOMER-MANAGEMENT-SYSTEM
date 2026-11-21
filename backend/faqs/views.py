
from django.db.models import Q

from rest_framework import generics
from rest_framework.permissions import (
    IsAuthenticated,
    BasePermission
)

from .models import FAQ
from .serializers import FAQSerializer


class IsAdminOrCustomer(BasePermission):
    """
    Only admins and customers can create FAQ records.
    """

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in ["ADMIN", "CUSTOMER"]
        )


class IsAdmin(BasePermission):
    """
    Only admins can update or delete FAQs.
    """

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == "ADMIN"
        )


class FAQListView(generics.ListAPIView):
    serializer_class = FAQSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == "ADMIN":
            queryset = FAQ.objects.all()
        else:
            queryset = FAQ.objects.filter(
                is_published=True
            )

        search = self.request.query_params.get("search")

        if search:
            queryset = queryset.filter(
                Q(question__icontains=search)
                | Q(answer__icontains=search)
            )

        return queryset


class FAQCreateView(generics.CreateAPIView):
    queryset = FAQ.objects.all()
    serializer_class = FAQSerializer
    permission_classes = [
        IsAuthenticated,
        IsAdminOrCustomer
    ]

    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user
        )


class FAQDetailView(generics.RetrieveAPIView):
    serializer_class = FAQSerializer
    lookup_field = "id"
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == "ADMIN":
            return FAQ.objects.all()

        return FAQ.objects.filter(
            is_published=True
        )


class FAQUpdateView(generics.UpdateAPIView):
    serializer_class = FAQSerializer
    lookup_field = "id"
    permission_classes = [
        IsAuthenticated,
        IsAdmin
    ]

    def get_queryset(self):
        return FAQ.objects.all()


class FAQDeleteView(generics.DestroyAPIView):
    serializer_class = FAQSerializer
    lookup_field = "id"
    permission_classes = [
        IsAuthenticated,
        IsAdmin
    ]

    def get_queryset(self):
        return FAQ.objects.all()
