"use client";

import { useState, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { MessageSquare, Plus, Clock, Trash2, Edit2, Check, X } from "lucide-react";
import { fetchUserChats, deleteChat, type Chat } from "@/lib/api/chat";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ChatSidebarProps {
  currentChatId?: string;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
}

export function ChatSidebar({
  currentChatId,
  onChatSelect,
  onNewChat,
}: ChatSidebarProps) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    loadChats();
  }, []);

  const loadChats = async () => {
    try {
      setLoading(true);
      const data = await fetchUserChats();
      setChats(data.chats || []);
    } catch (error) {
      console.error("Failed to load chats:", error);
      toast.error("Failed to load chat history");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteChat = async (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!confirm("Are you sure you want to delete this chat?")) {
      return;
    }

    try {
      setDeletingId(chatId);
      await deleteChat(chatId);
      setChats((prev) => prev.filter((chat) => chat.id !== chatId));
      toast.success("Chat deleted");

      if (currentChatId === chatId) {
        onNewChat();
      }
    } catch (error) {
      console.error("Failed to delete chat:", error);
      toast.error("Failed to delete chat");
    } finally {
      setDeletingId(null);
    }
  };

  const handleStartEdit = (chat: Chat, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(chat.id);
    setEditTitle(chat.title);
  };

  const handleSaveEdit = async (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!editTitle.trim()) {
      toast.error("Title cannot be empty");
      return;
    }

    try {
      const response = await fetch(`/api/chat?chatId=${chatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTitle.trim() }),
      });

      if (!response.ok) throw new Error("Failed to update title");

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId ? { ...chat, title: editTitle.trim() } : chat
        )
      );
      toast.success("Title updated");
      setEditingId(null);
    } catch (error) {
      console.error("Failed to update title:", error);
      toast.error("Failed to update title");
    }
  };

  const handleCancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditTitle("");
  };

  // Group chats by date
  const groupedChats = chats.reduce((acc, chat) => {
    const updatedAt = new Date(chat.updatedAt);
    const now = new Date();
    const diffInHours = (now.getTime() - updatedAt.getTime()) / (1000 * 60 * 60);

    let group: string;
    if (diffInHours < 24) {
      group = "Today";
    } else if (diffInHours < 48) {
      group = "Yesterday";
    } else if (diffInHours < 168) { // 7 days
      group = "Last 7 Days";
    } else {
      group = "Older";
    }

    if (!acc[group]) {
      acc[group] = [];
    }
    acc[group].push(chat);
    return acc;
  }, {} as Record<string, Chat[]>);

  const groupOrder = ["Today", "Yesterday", "Last 7 Days", "Older"];

  return (
    <aside className="hidden md:flex w-72 flex-col border-r h-full bg-background/50 border-border">
      {/* Logo Area */}
      <div className="h-14 flex items-center px-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="size-6 rounded-md flex items-center justify-center bg-primary text-primary-foreground">
            <span className="text-xs font-semibold tracking-tighter">BM</span>
          </div>
          <span className="text-sm font-medium tracking-tight">Business Manager</span>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="p-4 pb-2">
        <Button
          onClick={onNewChat}
          variant="outline"
          className="w-full gap-2"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      {/* Chat History List */}
      <ScrollArea className="flex-1 px-2 pb-2">
        {loading ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            Loading chats...
          </div>
        ) : chats.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No chats yet. Start a new conversation!
          </div>
        ) : (
          <div className="space-y-4">
            {groupOrder.map((group) => {
              const groupChats = groupedChats[group];
              if (!groupChats || groupChats.length === 0) return null;

              return (
                <div key={group}>
                  <div className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {group}
                  </div>
                  <div className="space-y-0.5">
                    {groupChats.map((chat) => {
                      const isActive = currentChatId === chat.id;
                      const isDeleting = deletingId === chat.id;
                      const isEditing = editingId === chat.id;

                      return (
                        <div
                          key={chat.id}
                          onClick={() => !isEditing && !isDeleting && onChatSelect(chat.id)}
                          role="button"
                          tabIndex={isDeleting ? -1 : 0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !isEditing && !isDeleting) {
                              onChatSelect(chat.id);
                            }
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors group relative cursor-pointer",
                            isActive
                              ? "bg-secondary shadow-sm"
                              : "hover:bg-muted/50",
                            isDeleting && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <MessageSquare
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-primary" : "text-muted-foreground"
                            )}
                          />
                          <div className="flex-1 min-w-0 flex flex-col gap-1">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    handleSaveEdit(chat.id, e as unknown as React.MouseEvent);
                                  } else if (e.key === "Escape") {
                                    handleCancelEdit(e as unknown as React.MouseEvent);
                                  }
                                }}
                                className="w-full px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                                autoFocus
                              />
                            ) : (
                              <>
                                <span className={cn(
                                  "truncate",
                                  isActive ? "font-medium" : ""
                                )}>
                                  {chat.title}
                                </span>
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDistanceToNow(new Date(chat.updatedAt), {
                                    addSuffix: true,
                                  })}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Action Buttons (appear on hover) */}
                          <div className="absolute right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                            {isEditing ? (
                              <>
                                <button
                                  onClick={(e) => handleSaveEdit(chat.id, e)}
                                  className="p-1 hover:bg-primary/10 rounded transition-all"
                                  title="Save"
                                >
                                  <Check className="h-3 w-3 text-primary" />
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  className="p-1 hover:bg-muted rounded transition-all"
                                  title="Cancel"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={(e) => handleStartEdit(chat, e)}
                                  className="p-1 hover:bg-muted rounded transition-all"
                                  title="Edit title"
                                >
                                  <Edit2 className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteChat(chat.id, e)}
                                  disabled={isDeleting}
                                  className="p-1 hover:bg-destructive/10 rounded transition-all"
                                  title="Delete chat"
                                >
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </aside>
  );
}
