// app/(dashboard)/dashboard/agent/agent-client.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { AgentInterface } from "@/components/agent/agent-interface";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bot, MapPin, Plus, History, MessageSquare, Clock, Trash2 } from "lucide-react";
import { fetchUserChats, deleteChat, type Chat } from "@/lib/api/chat";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

interface Location {
  id: string;
  locationName: string;
}

interface AgentPageClientProps {
  locations: Location[];
  primaryLocationId?: string;
}

export function AgentPageClient({
  locations,
  primaryLocationId,
}: AgentPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [chatId, setChatId] = useState<string | undefined>(
    searchParams.get("chatId") || undefined
  );
  const [selectedLocationId, setSelectedLocationId] = useState<string | undefined>(
    primaryLocationId
  );
  const [chats, setChats] = useState<Chat[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);

  // Sync URL with chatId state
  useEffect(() => {
    const urlChatId = searchParams.get("chatId");
    if (urlChatId !== chatId) {
      setChatId(urlChatId || undefined);
    }
  }, [searchParams, chatId]);

  // Load chats when dropdown opens
  const loadChats = async () => {
    if (chats.length > 0) return; // Already loaded
    
    try {
      setLoadingChats(true);
      const data = await fetchUserChats();
      setChats(data.chats || []);
    } catch (error) {
      console.error("Failed to load chats:", error);
      toast.error("Failed to load chat history");
    } finally {
      setLoadingChats(false);
    }
  };

  // Handle chat selection
  const handleChatSelect = (newChatId: string) => {
    setChatId(newChatId);
    router.push(`/dashboard/agent?chatId=${newChatId}`);
  };

  // Handle new chat
  const handleNewChat = () => {
    setChatId(undefined);
    window.location.href = "/dashboard/agent";
  };

  // Handle delete chat
  const handleDeleteChat = async (chatIdToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      await deleteChat(chatIdToDelete);
      setChats((prev) => prev.filter((chat) => chat.id !== chatIdToDelete));
      toast.success("Chat deleted");

      if (chatId === chatIdToDelete) {
        handleNewChat();
      }
    } catch (error) {
      console.error("Failed to delete chat:", error);
      toast.error("Failed to delete chat");
    }
  };

  // If no locations, show empty state
  if (locations.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <div className="rounded-full bg-primary/10 p-4 mb-4 inline-block">
                <Bot className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold mb-2">
                No Locations Found
              </h2>
              <p className="text-muted-foreground mb-4">
                You need to add at least one location to use the AI Manager.
              </p>
              <a
                href="/dashboard/locations"
                className="text-primary hover:underline"
              >
                Go to Locations →
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] -mx-6 -mt-6 overflow-hidden rounded-lg border bg-background">
      {/* Header Bar */}
      <div className="h-12 border-b flex items-center justify-between px-4 bg-muted/30 shrink-0">
        <div className="flex items-center gap-3">
          <Bot className="h-5 w-5 text-primary" />
          <span className="font-medium text-sm">AI Assistant</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Location Selector */}
          {locations.length > 1 && (
            <Select
              value={selectedLocationId || ""}
              onValueChange={(value) => setSelectedLocationId(value)}
            >
              <SelectTrigger className="w-[180px] h-8 text-xs">
                <MapPin className="h-3 w-3 mr-1.5 text-primary" />
                <SelectValue placeholder="Select location" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.locationName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Chat History Dropdown */}
          <DropdownMenu onOpenChange={(open) => open && loadChats()}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5">
                <History className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">History</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Chat History</span>
                {chats.length > 0 && (
                  <span className="text-xs text-muted-foreground font-normal">
                    {chats.length} chats
                  </span>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              
              {loadingChats ? (
                <div className="py-4 text-center text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : chats.length === 0 ? (
                <div className="py-4 text-center text-sm text-muted-foreground">
                  No chat history yet
                </div>
              ) : (
                <ScrollArea className="h-[300px]">
                  {chats.map((chat) => (
                    <DropdownMenuItem
                      key={chat.id}
                      className="flex items-start gap-3 p-3 cursor-pointer group"
                      onClick={() => handleChatSelect(chat.id)}
                    >
                      <MessageSquare className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{chat.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(chat.updatedAt), { addSuffix: true })}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0"
                        onClick={(e) => handleDeleteChat(chat.id, e)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </DropdownMenuItem>
                  ))}
                </ScrollArea>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* New Chat Button */}
          <Button
            size="sm"
            className="h-8 gap-1.5"
            onClick={handleNewChat}
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New</span>
          </Button>
        </div>
      </div>

      {/* Chat Interface - Full Width */}
      <div className="flex-1 overflow-hidden">
        <AgentInterface
          key={chatId}
          locationId={selectedLocationId}
          chatId={chatId}
          className="h-full"
        />
      </div>
    </div>
  );
}
