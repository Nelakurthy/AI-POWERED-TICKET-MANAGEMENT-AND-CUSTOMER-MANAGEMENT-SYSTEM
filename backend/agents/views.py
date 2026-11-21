
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdmin, IsAgent

from .models import Agent
from .serializers import AgentSerializer


class AgentCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        username = request.data.get("username")
        email = request.data.get("email")
        password = request.data.get("password")
        password_confirm = request.data.get("password_confirm")

        if not all([username, email, password, password_confirm]):
            return Response(
                {"detail": "All account fields are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if password != password_confirm:
            return Response(
                {"detail": "Passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(username=username).exists():
            return Response(
                {"detail": "Username already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(email=email).exists():
            return Response(
                {"detail": "Email already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            role=User.Role.AGENT
        )

        agent_data = {
            "department": request.data.get("department", "GENERAL"),
            "skills": request.data.get("skills", ""),
            "is_available": request.data.get("is_available", True)
        }

        serializer = AgentSerializer(data=agent_data)

        if serializer.is_valid():
            serializer.save(user=user)

            return Response(
                {
                    "message": "Agent created successfully.",
                    "agent": serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        user.delete()

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class AgentListView(generics.ListAPIView):
    queryset = Agent.objects.select_related("user").all()
    serializer_class = AgentSerializer
    permission_classes = [IsAuthenticated, IsAdmin]


class AgentDetailView(generics.RetrieveAPIView):
    queryset = Agent.objects.select_related("user").all()
    serializer_class = AgentSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    lookup_field = "pk"


class AgentUpdateView(generics.UpdateAPIView):
    queryset = Agent.objects.select_related("user").all()
    serializer_class = AgentSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    lookup_field = "pk"


class AgentActivateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, pk):
        agent = get_object_or_404(
            Agent.objects.select_related("user"),
            pk=pk
        )

        agent.user.is_active = True
        agent.user.save(update_fields=["is_active"])

        return Response(
            {
                "message": "Agent account activated successfully.",
                "is_active": agent.user.is_active,
                "agent": AgentSerializer(agent).data
            },
            status=status.HTTP_200_OK
        )


class AgentDeactivateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, pk):
        agent = get_object_or_404(
            Agent.objects.select_related("user"),
            pk=pk
        )

        agent.user.is_active = False
        agent.user.save(update_fields=["is_active"])

        return Response(
            {
                "message": "Agent account deactivated successfully.",
                "is_active": agent.user.is_active,
                "agent": AgentSerializer(agent).data
            },
            status=status.HTTP_200_OK
        )


class AgentDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def delete(self, request, pk):
        agent = get_object_or_404(
            Agent.objects.select_related("user"),
            pk=pk
        )

        username = agent.user.username

        # Delete the User account.
        # The related Agent profile is deleted through CASCADE.
        agent.user.delete()

        return Response(
            {
                "message": "Agent deleted successfully.",
                "deleted_agent_id": pk,
                "deleted_username": username
            },
            status=status.HTTP_200_OK
        )


class AgentProfileView(APIView):
    permission_classes = [IsAuthenticated, IsAgent]

    def get(self, request):
        agent = get_object_or_404(Agent, user=request.user)

        serializer = AgentSerializer(agent)

        return Response(serializer.data)

    def patch(self, request):
        agent = get_object_or_404(Agent, user=request.user)

        serializer = AgentSerializer(
            agent,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Agent profile updated successfully.",
                    "agent": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
