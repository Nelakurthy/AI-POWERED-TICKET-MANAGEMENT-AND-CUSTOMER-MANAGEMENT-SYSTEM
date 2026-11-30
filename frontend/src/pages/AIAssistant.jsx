
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

import "./AIAssistant.css";

function AIAssistant() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Role-based dashboard navigation
  const dashboardPath = {
    ADMIN: "/admin",
    AGENT: "/agent",
    CUSTOMER: "/customer",
  }[user?.role] || "/login";

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [inputMessage, setInputMessage] = useState("");

  const [loadingConversations, setLoadingConversations] =
    useState(true);

  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [creatingConversation, setCreatingConversation] =
    useState(false);

  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  // Automatically scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sendingMessage]);

  // Load conversations
  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    try {
      setLoadingConversations(true);
      setError("");

      const response = await api.get("/ai/conversations/");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setConversations(data);
    } catch (err) {
      console.error("Error loading conversations:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load AI conversations."
      );
    } finally {
      setLoadingConversations(false);
    }
  };

  // Create new conversation
  const createConversation = async () => {
    try {
      setCreatingConversation(true);
      setError("");

      const response = await api.post(
        "/ai/conversations/",
        {
          title: "New AI Conversation",
        }
      );

      const newConversation = response.data;

      setConversations((previous) => [
        newConversation,
        ...previous,
      ]);

      setActiveConversation(newConversation);
      setMessages([]);
    } catch (err) {
      console.error("Error creating conversation:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to create a new conversation."
      );
    } finally {
      setCreatingConversation(false);
    }
  };

  // Open existing conversation
  const openConversation = async (conversation) => {
    try {
      setLoadingMessages(true);
      setError("");

      setActiveConversation(conversation);
      setMessages([]);

      const response = await api.get(
        `/ai/conversations/${conversation.id}/`
      );

      const conversationData = response.data;

      setActiveConversation(conversationData);

      setMessages(
        conversationData.messages || []
      );
    } catch (err) {
      console.error("Error loading conversation:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load this conversation."
      );
    } finally {
      setLoadingMessages(false);
    }
  };

  // Send message to Gemini
  const sendMessage = async (event) => {
    event.preventDefault();

    const question = inputMessage.trim();

    if (!question || sendingMessage) {
      return;
    }

    if (!activeConversation) {
      setError(
        "Please create or select a conversation first."
      );
      return;
    }

    const temporaryUserMessage = {
      id: `temp-${Date.now()}`,
      role: "USER",
      content: question,
    };

    setMessages((previous) => [
      ...previous,
      temporaryUserMessage,
    ]);

    setInputMessage("");
    setSendingMessage(true);
    setError("");

    try {
      const response = await api.post(
        `/ai/conversations/${activeConversation.id}/chat/`,
        {
          message: question,
        }
      );

      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        role: "ASSISTANT",
        content: response.data.answer,
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);

      // Refresh conversation history and title
      const detailResponse = await api.get(
        `/ai/conversations/${activeConversation.id}/`
      );

      const updatedConversation = detailResponse.data;

      setActiveConversation(updatedConversation);

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === updatedConversation.id
            ? updatedConversation
            : conversation
        )
      );
    } catch (err) {
      console.error("Gemini response error:", err);

      setMessages((previous) =>
        previous.filter(
          (message) =>
            message.id !== temporaryUserMessage.id
        )
      );

      setInputMessage(question);

      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to get an AI response. Please try again."
      );
    } finally {
      setSendingMessage(false);
    }
  };

  // Format timestamps
  const formatDate = (dateValue) => {
    if (!dateValue) {
      return "";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString();
  };

  // Identify message role
  const getMessageRole = (message) => {
    return String(message.role || "").toUpperCase();
  };

  return (
    <div className="ai-assistant-page">

      {/* Header */}
      <header className="ai-header">

        <div className="ai-header-left">
          <h1>🤖 SmartDesk AI</h1>

          <p>
            Your intelligent customer support assistant
          </p>
        </div>

        <div className="ai-header-right">

          <span className="ai-status">
            <span className="ai-status-dot"></span>
            Gemini Connected
          </span>

          <button
            className="ai-back-button"
            onClick={() => navigate(dashboardPath)}
          >
            ← Back to Dashboard
          </button>

        </div>

      </header>

      {/* Main Content */}
      <div className="ai-main-container">

        {/* Conversation Sidebar */}
        <aside className="ai-sidebar">

          <div className="ai-sidebar-header">

            <h2>Conversations</h2>

            <button
              className="ai-new-chat-button"
              onClick={createConversation}
              disabled={creatingConversation}
            >
              {creatingConversation
                ? "Creating..."
                : "+ New Chat"}
            </button>

          </div>

          <div className="ai-conversation-list">

            {loadingConversations ? (

              <p className="ai-empty-message">
                Loading conversations...
              </p>

            ) : conversations.length === 0 ? (

              <p className="ai-empty-message">
                No conversations yet.
                Start a new chat!
              </p>

            ) : (

              conversations.map((conversation) => (

                <button
                  key={conversation.id}
                  className={`ai-conversation-item ${
                    activeConversation?.id === conversation.id
                      ? "active"
                      : ""
                  }`}
                  onClick={() => openConversation(conversation)}
                >

                  <span className="ai-conversation-icon">
                    💬
                  </span>

                  <span className="ai-conversation-details">

                    <strong>
                      {conversation.title ||
                        "New AI Conversation"}
                    </strong>

                    <small>
                      {formatDate(conversation.updated_at)}
                    </small>

                  </span>

                </button>

              ))

            )}

          </div>

        </aside>

        {/* Chat Area */}
        <main className="ai-chat-container">

          {!activeConversation ? (

            <div className="ai-welcome-screen">

              <div className="ai-welcome-icon">
                🤖
              </div>

              <h2>Welcome to SmartDesk AI!</h2>

              <p>
                Ask questions, get troubleshooting guidance,
                and explore our support knowledge base.
              </p>

              <button
                className="ai-start-button"
                onClick={createConversation}
                disabled={creatingConversation}
              >
                {creatingConversation
                  ? "Starting..."
                  : "Start a New Conversation"}
              </button>

            </div>

          ) : (

            <>

              {/* Chat Header */}
              <div className="ai-chat-header">

                <div>
                  <h2>
                    {activeConversation.title ||
                      "New AI Conversation"}
                  </h2>

                  <p>
                    Ask SmartDesk AI anything about support.
                  </p>
                </div>

              </div>

              {/* Error Message */}
              {error && (
                <div className="ai-error-message">
                  {error}
                </div>
              )}

              {/* Messages */}
              <div className="ai-messages-container">

                {loadingMessages ? (

                  <p className="ai-empty-message">
                    Loading messages...
                  </p>

                ) : messages.length === 0 ? (

                  <div className="ai-chat-empty">
                    <h3>How can I help you?</h3>

                    <p>
                      Enter your question below to get started.
                    </p>
                  </div>

                ) : (

                  messages.map((message, index) => {

                    const isUser =
                      getMessageRole(message) === "USER";

                    return (

                      <div
                        key={message.id || index}
                        className={`ai-message ${
                          isUser
                            ? "ai-user-message"
                            : "ai-assistant-message"
                        }`}
                      >

                        <div className="ai-message-avatar">
                          {isUser ? "👤" : "🤖"}
                        </div>

                        <div className="ai-message-content">

                          <div className="ai-message-sender">
                            {isUser ? "You" : "SmartDesk AI"}
                          </div>

                          <div className="ai-message-text">
                            {message.content}
                          </div>

                          {message.created_at && (
                            <small className="ai-message-time">
                              {formatDate(message.created_at)}
                            </small>
                          )}

                        </div>

                      </div>

                    );
                  })

                )}

                {sendingMessage && (

                  <div className="ai-typing-indicator">
                    <span>🤖</span>
                    SmartDesk AI is thinking...
                  </div>

                )}

                <div ref={messagesEndRef}></div>

              </div>

              {/* Message Input */}
              <form
                className="ai-input-form"
                onSubmit={sendMessage}
              >

                <input
                  type="text"
                  value={inputMessage}
                  onChange={(event) =>
                    setInputMessage(event.target.value)
                  }
                  placeholder="Type your message here..."
                  disabled={sendingMessage}
                  maxLength={10000}
                />

                <button
                  type="submit"
                  disabled={
                    sendingMessage ||
                    !inputMessage.trim()
                  }
                >
                  {sendingMessage ? "Sending..." : "Send ➤"}
                </button>

              </form>

              <p className="ai-input-disclaimer">
                SmartDesk AI may occasionally generate
                inaccurate information. Please verify important details.
              </p>

            </>

          )}

        </main>

      </div>

      {/* General Error */}
      {!activeConversation && error && (
        <div className="ai-global-error">
          {error}
        </div>
      )}

    </div>
  );
}

export default AIAssistant;
