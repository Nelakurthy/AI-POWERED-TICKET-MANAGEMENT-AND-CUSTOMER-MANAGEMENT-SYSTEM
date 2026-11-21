
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdmin

from .models import Customer
from .serializers import CustomerSerializer


class CustomerProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != User.Role.CUSTOMER:
            return Response(
                {"detail": "Only customers can access this profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        customer = get_object_or_404(
            Customer,
            user=request.user
        )

        serializer = CustomerSerializer(customer)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def post(self, request):
        if request.user.role != User.Role.CUSTOMER:
            return Response(
                {"detail": "Only customers can create a profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        if Customer.objects.filter(user=request.user).exists():
            return Response(
                {"detail": "Customer profile already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = CustomerSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save(user=request.user)

            return Response(
                {
                    "message": "Customer profile created successfully.",
                    "customer": serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request):
        if request.user.role != User.Role.CUSTOMER:
            return Response(
                {"detail": "Only customers can update this profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        customer = get_object_or_404(
            Customer,
            user=request.user
        )

        serializer = CustomerSerializer(
            customer,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Customer profile updated successfully.",
                    "customer": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class CustomerListView(generics.ListAPIView):
    queryset = Customer.objects.select_related("user").all()
    serializer_class = CustomerSerializer
    permission_classes = [IsAuthenticated, IsAdmin]


class CustomerDetailView(generics.RetrieveAPIView):
    queryset = Customer.objects.select_related("user").all()
    serializer_class = CustomerSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    lookup_field = "pk"


class CustomerActivateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, pk):
        customer = get_object_or_404(
            Customer.objects.select_related("user"),
            pk=pk
        )

        customer.user.is_active = True
        customer.user.save(update_fields=["is_active"])

        return Response(
            {
                "message": "Customer account activated successfully.",
                "is_active": customer.user.is_active,
                "customer": CustomerSerializer(customer).data
            },
            status=status.HTTP_200_OK
        )


class CustomerDeactivateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, pk):
        customer = get_object_or_404(
            Customer.objects.select_related("user"),
            pk=pk
        )

        customer.user.is_active = False
        customer.user.save(update_fields=["is_active"])

        return Response(
            {
                "message": "Customer account deactivated successfully.",
                "is_active": customer.user.is_active,
                "customer": CustomerSerializer(customer).data
            },
            status=status.HTTP_200_OK
        )
