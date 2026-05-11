import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Plus, Trash2, MoreVertical, Menu, X } from "lucide-react";
import { Streamdown } from "streamdown";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Message {
  id: number;
  conversationId: number;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: Date;
}

interface Conversation {
  id: number;
  userId: number;
  title: string;
  mode: "chat" | "code";
  createdAt: Date;
  updatedAt: Date;
  messages?: Message[];
}

export default function ChatPage() {
  const { user, logout } = useAuth();
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const conversationsQuery = trpc.conversation.list.useQuery();
  const createConvMutation = trpc.conversation.create.useMutation();
  const sendMessageMutation = trpc.message.send.useMutation();
  const deleteConvMutation = trpc.conversation.delete.useMutation();
  const clearConvMutation = trpc.conversation.clear.useMutation();

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversation on selection
  const handleSelectConversation = (conv: Conversation) => {
    setCurrentConversation(conv);
    setMessages(conv.messages || []);
  };

  // Create new conversation
  const handleNewChat = async () => {
    try {
      const newConv = await createConvMutation.mutateAsync({ mode: "chat" });
      setCurrentConversation(newConv);
      setMessages([]);
      conversationsQuery.refetch();
    } catch (error) {
      console.error("Error creating conversation:", error);
    }
  };

  // Send message
  const handleSendMessage = async () => {
    if (!inputValue.trim() || !currentConversation) return;

    setIsLoading(true);
    try {
      const result = await sendMessageMutation.mutateAsync({
        conversationId: currentConversation.id,
        content: inputValue,
      });

      // Add messages to display
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          conversationId: currentConversation.id,
          role: "user",
          content: result.userMessage,
          createdAt: new Date(),
        },
        {
          id: Date.now() + 1,
          conversationId: currentConversation.id,
          role: "assistant",
          content: result.assistantMessage,
          createdAt: new Date(),
        },
      ]);

      setInputValue("");
      conversationsQuery.refetch();
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete conversation
  const handleDeleteConversation = async (convId: number) => {
    try {
      await deleteConvMutation.mutateAsync({ conversationId: convId });
      if (currentConversation?.id === convId) {
        setCurrentConversation(null);
        setMessages([]);
      }
      conversationsQuery.refetch();
    } catch (error) {
      console.error("Error deleting conversation:", error);
    }
  };

  // Clear conversation
  const handleClearConversation = async () => {
    if (!currentConversation) return;
    try {
      await clearConvMutation.mutateAsync({ conversationId: currentConversation.id });
      setMessages([]);
    } catch (error) {
      console.error("Error clearing conversation:", error);
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? "w-64" : "w-0"
        } bg-card border-r border-border transition-all duration-300 flex flex-col overflow-hidden`}
      >
        <div className="p-4 border-b border-border">
          <Button
            onClick={handleNewChat}
            className="w-full gap-2 bg-accent text-accent-foreground hover:bg-accent/90"
          >
            <Plus className="w-4 h-4" />
            محادثة جديدة
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversationsQuery.data?.map((conv) => (
            <div
              key={conv.id}
              className={`p-3 mx-2 my-1 rounded-lg cursor-pointer transition-colors ${
                currentConversation?.id === conv.id
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-muted"
              }`}
              onClick={() => handleSelectConversation(conv)}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm truncate flex-1">{conv.title}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="w-3 h-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => handleDeleteConversation(conv.id)}
                      className="text-destructive"
                    >
                      <Trash2 className="w-3 h-3 mr-2" />
                      حذف
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-border">
          <Button
            onClick={logout}
            variant="outline"
            className="w-full text-sm"
          >
            تسجيل الخروج
          </Button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-card border-b border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </Button>
            <div>
              <h1 className="text-lg font-semibold">
                {currentConversation?.title || "ChatGPT"}
              </h1>
              <p className="text-xs text-muted-foreground">
                {currentConversation?.mode === "code" ? "وضع البرمجة" : "وضع الدردشة"}
              </p>
            </div>
          </div>

          {currentConversation && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleClearConversation}>
                  مسح المحادثة
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!currentConversation ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">ابدأ محادثة جديدة</h2>
                <p className="text-muted-foreground mb-4">
                  اختر محادثة من القائمة أو أنشئ واحدة جديدة
                </p>
                <Button onClick={handleNewChat} className="gap-2">
                  <Plus className="w-4 h-4" />
                  محادثة جديدة
                </Button>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <p className="text-muted-foreground">لا توجد رسائل بعد</p>
                <p className="text-sm text-muted-foreground mt-1">
                  ابدأ بكتابة رسالة أدناه
                </p>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`chat-message ${msg.role === "user" ? "user" : ""}`}>
                <div className="chat-message-content">
                  {msg.role === "assistant" ? (
                    <Streamdown className="markdown">{msg.content}</Streamdown>
                  ) : (
                    <p>{msg.content}</p>
                  )}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="chat-message">
              <div className="chat-message-content">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        {currentConversation && (
          <div className="bg-card border-t border-border p-4">
            <div className="flex gap-2">
              <Input
                placeholder="اكتب رسالتك هنا..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                onClick={handleSendMessage}
                disabled={isLoading || !inputValue.trim()}
                className="gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "إرسال"
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
