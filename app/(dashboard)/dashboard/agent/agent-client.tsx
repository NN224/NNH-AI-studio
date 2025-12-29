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
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { AgentInterface } from "@/components/agent/agent-interface";
import { Card, CardContent } from "@/components/ui/card";
import { ChatSidebar } from "./components/chat-sidebar";
import { Bot, Menu, MapPin, Plus, Trash2 } from "lucide-react";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync URL with chatId state
  useEffect(() => {
    const urlChatId = searchParams.get("chatId");
    if (urlChatId !== chatId) {
      setChatId(urlChatId || undefined);
    }
  }, [searchParams, chatId]);

  // Handle chat selection from sidebar
  const handleChatSelect = (newChatId: string) => {
    setChatId(newChatId);
    router.push(`/dashboard/agent?chatId=${newChatId}`);
    setMobileMenuOpen(false);
  };

  // Handle new chat
  const handleNewChat = () => {
    setChatId(undefined);
    router.push("/dashboard/agent");
    setMobileMenuOpen(false);
  };

  // If no locations, show empty state
  if (locations.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2">AI Manager</h1>
            <p className="text-muted-foreground">
              Your AI-powered business assistant
            </p>
          </div>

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
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      {/* Desktop Sidebar */}
      <ChatSidebar
        currentChatId={chatId}
        onChatSelect={handleChatSelect}
        onNewChat={handleNewChat}
      />

      {/* Mobile Sidebar (Sheet) */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <ChatSidebar
            currentChatId={chatId}
            onChatSelect={handleChatSelect}
            onNewChat={handleNewChat}
          />
        </SheetContent>
      </Sheet>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-14 border-b flex items-center justify-between px-4 sm:px-6 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-3">
            {/* Mobile Menu Button */}
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setMobileMenuOpen(true)}
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>

            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <h1 className="text-sm font-semibold tracking-tight">
                AI Business Manager
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Location Selector */}
            {locations.length > 1 && (
              <Select
                value={selectedLocationId || ""}
                onValueChange={(value) => setSelectedLocationId(value)}
              >
                <SelectTrigger className="hidden sm:flex w-[180px] h-8 text-xs">
                  <MapPin className="h-3 w-3 mr-1 text-primary" />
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

            {/* Divider */}
            <div className="hidden sm:block h-4 w-px bg-border" />

            {/* Clear Chat Button */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleNewChat}
              title="Clear chat"
            >
              <Trash2 className="h-4 w-4" />
            </Button>

            {/* New Chat Button */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleNewChat}
              title="New chat"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Chat Interface */}
        <div className="flex-1 overflow-hidden">
          <AgentInterface
            key={chatId} // Force remount on chat change
            locationId={selectedLocationId}
            chatId={chatId}
            className="h-full"
          />
        </div>
      </div>
    </div>
  );
}

