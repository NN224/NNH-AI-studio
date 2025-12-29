"use client";

import { Bot, BarChart3, Star, MessageSquare, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyChatStateProps {
  onSuggestedPrompt?: (prompt: string) => void;
}

const suggestedPrompts = [
  {
    icon: BarChart3,
    label: "Show analytics",
    prompt: "Show me the analytics summary for this month",
  },
  {
    icon: Star,
    label: "Recent reviews",
    prompt: "What are my recent reviews?",
  },
  {
    icon: MessageSquare,
    label: "Draft reply",
    prompt: "Help me draft a reply to a customer review",
  },
  {
    icon: TrendingUp,
    label: "SEO insights",
    prompt: "Give me insights about my SEO rankings",
  },
];

export function EmptyChatState({ onSuggestedPrompt }: EmptyChatStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4">
      {/* Icon */}
      <div className="size-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 border border-primary/20">
        <Bot className="h-10 w-10 text-primary" />
      </div>

      {/* Title */}
      <h2 className="text-xl font-semibold mb-2">AI Business Manager</h2>

      {/* Description */}
      <p className="text-sm text-muted-foreground mb-8 max-w-md leading-relaxed">
        Ask me anything about your business reviews, analytics, or get help managing your Google Business Profile.
      </p>

      {/* Suggested Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full">
        {suggestedPrompts.map((prompt) => {
          const Icon = prompt.icon;
          return (
            <Button
              key={prompt.label}
              variant="outline"
              className="h-auto p-4 flex flex-col items-start gap-2 hover:bg-muted/50 transition-colors"
              onClick={() => onSuggestedPrompt?.(prompt.prompt)}
            >
              <div className="flex items-center gap-2 w-full">
                <Icon className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">{prompt.label}</span>
              </div>
              <span className="text-xs text-muted-foreground text-left line-clamp-2">
                {prompt.prompt}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
