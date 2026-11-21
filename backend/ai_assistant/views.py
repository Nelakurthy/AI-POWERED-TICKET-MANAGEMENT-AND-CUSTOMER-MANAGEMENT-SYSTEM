
from django.conf import settings
from django.db import transaction

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied

from openai import OpenAI

from .models import AIConversation, AIMessage
from .serializers import AIConversationSerializer


class AIConversationListCreateView(generics.ListCreateAPIView):
    """
    List the logged-in user's conversations
    and create new conversations.
    """

    serializer_class = AIConversationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return AIConversation.objects.filter(
            user=self.request.user
        ).prefetch_related("messages")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class AIConversationDetailView(generics.RetrieveAPIView):
    """
    Retrieve a conversation belonging to the logged-in user.
    """

    serializer_class = AIConversationSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        return AIConversation.objects.filter(
            user=self.request.user
        ).prefetch_related("messages")


class AIChatView(APIView):
    """
    Send a question to OpenAI and save the conversation.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, conversation_id):

        # Validate customer question.
        question = request.data.get("message", "")

        if not isinstance(question, str):
            return Response(
                {"error": "Message must be text."},
                status=status.HTTP_400_BAD_REQUEST
            )

        question = question.strip()

        if not question:
            return Response(
                {"error": "Message cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(question) > 10000:
            return Response(
                {"error": "Message is too long."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify conversation ownership.
        conversation = AIConversation.objects.filter(
            id=conversation_id,
            user=request.user
        ).first()

        if not conversation:
            raise PermissionDenied(
                "You cannot access this conversation."
            )

        # Check OpenAI API configuration.
        api_key = getattr(settings, "OPENAI_API_KEY", None)

        if not api_key:
            return Response(
                {"error": "OpenAI API key is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        try:

            client = OpenAI(api_key=api_key)

            # Get recent conversation history.
            previous_messages = list(
                conversation.messages.order_by(
                    "created_at", "id"
                )[:20]
            )

            chat_messages = []

            for msg in previous_messages:
                chat_messages.append({
                    "role": (
                        "user"
                        if msg.role == AIMessage.Role.USER
                        else "assistant"
                    ),
                    "content": msg.content
                })

            chat_messages.append({
                "role": "user",
                "content": question
            })

            # Generate AI response.
            ai_response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are SmartDesk AI, a helpful customer "
                            "support assistant. Give clear, friendly "
                            "and practical troubleshooting guidance. "
                            "Ask clarifying questions when necessary. "
                            "Never claim that you have performed an "
                            "action that you cannot actually perform."
                        )
                    },
                    *chat_messages
                ]
            )

            answer = ai_response.choices[0].message.content

            if not answer:
                return Response(
                    {"error": "AI did not return a response."},
                    status=status.HTTP_502_BAD_GATEWAY
                )

            # Save both messages only after a successful AI response.
            with transaction.atomic():

                AIMessage.objects.create(
                    conversation=conversation,
                    role=AIMessage.Role.USER,
                    content=question
                )

                AIMessage.objects.create(
                    conversation=conversation,
                    role=AIMessage.Role.ASSISTANT,
                    content=answer
                )

                # Automatically generate conversation title.
                if conversation.title == "New AI Conversation":
                    conversation.title = question[:255]

                conversation.save()

            return Response(
                {
                    "conversation_id": conversation.id,
                    "question": question,
                    "answer": answer
                },
                status=status.HTTP_200_OK
            )

        except Exception:
            # Do not expose API keys or internal exception details.
            return Response(
                {
                    "error": (
                        "Unable to generate an AI response. "
                        "Check your OpenAI API configuration, "
                        "account credits and network connection."
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY
            )
