"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Bot,
  ChevronRight,
  ClipboardList,
  MessageCircle,
  Paperclip,
  Send,
  Sparkles,
  Star,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useChat } from 'ai/react';
import { useAgentStore } from '@/lib/store/agent-store';

// This is a placeholder. We will connect it to the agent store later.
const contextCards = [
    {
      title: 'Average Rating',
      value: '4.6',
      icon: <Star className="w-5 h-5 text-yellow-400" />,
      color: 'text-yellow-400',
    },
    {
      title: 'Pending',
      value: '5',
      icon: <Clock className="w-5 h-5 text-orange-400" />,
      color: 'text-orange-400',
    },
    {
      title: 'Replied',
      value: '413',
      icon: <CheckCircle2 className="w-5 h-5 text-green-400" />,
      color: 'text-green-400',
    },
];

export function AiRightSidebar() {
  const { messages, input, handleInputChange, handleSubmit } = useChat();
  const { agentState, setAgentState } = useAgentStore();

  return (
    <aside
      className="fixed top-0 right-0 h-screen hidden lg:flex flex-col w-80 bg-[#0B0B0F] border-l border-white/10"
      style={{
        backgroundColor: '#0B0B0F',
      }}
    >
      {/* Context Cards */}
      <div className="p-4 border-b border-white/10">
        <div className="grid grid-cols-3 gap-2 text-center">
            {contextCards.map((card) => (
                <div key={card.title} className="bg-[#1A1A1A] p-2 rounded-lg border border-white/10">
                    <div className="flex justify-center mb-1">{card.icon}</div>
                    <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
                    <p className="text-xs text-zinc-400">{card.title}</p>
                </div>
            )))}
        </div>
      </div>

      {/* Auto-Reply Toggle */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" style={{color: '#FF8C00'}}/>
                <p className="text-sm font-medium text-white">AI Auto-Reply</p>
            </div>
            {/* Implement toggle switch here */}
            <button className="w-11 h-6 bg-zinc-700 rounded-full relative transition-colors">
                <span className="absolute left-1 top-1 w-4 h-4 bg-zinc-400 rounded-full transition-transform"></span>
            </button>
        </div>
      </div>

      {/* Chat Interface */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Placeholder for chat messages */}
            <div className="text-sm text-zinc-400 text-center py-4">
                Chat history will appear here.
            </div>
        </div>

        {/* Chat Input */}
        <div className="p-4 border-t border-white/10">
          <form onSubmit={handleSubmit}>
            <div className="relative">
              <Input
                placeholder="Ask me anything..."
                className="w-full bg-[#1A1A1A] border-white/10 rounded-lg pr-10"
                value={input}
                onChange={handleInputChange}
              />
              <Button
                type="submit"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 bg-primary hover:bg-primary/90"
                style={{backgroundColor: '#FF8C00'}}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  );
}