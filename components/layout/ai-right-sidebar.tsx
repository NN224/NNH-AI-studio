"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Bot,
  ChevronRight,
  ClipboardList,
  MessageCircle,
  Send,
  Sparkles,
  Star,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useChat } from '@ai-sdk/react';
import { useAgentStore } from '@/lib/store/agent-store';

// Get context data from agent store
import type { PageContext } from '@/lib/store/agent-store';

const getContextCards = (context: PageContext) => {
  if (context.pageType === 'reviews' && context.data) {
    const reviewsData = context.data as {
      reviews: Array<{
        id: string;
        reviewerName: string;
        starRating: number;
        comment: string | null;
        isReplied: boolean;
        reviewDate: Date;
      }>;
      filters?: {
        starRating?: number;
        isReplied?: boolean;
      };
    };
    
    // Calculate metrics from reviews data
    const averageRating = reviewsData.reviews.length > 0 
      ? (reviewsData.reviews.reduce((sum, review) => sum + review.starRating, 0) / reviewsData.reviews.length).toFixed(1)
      : '—';
    
    const pendingCount = reviewsData.reviews.filter(review => !review.isReplied).length;
    const repliedCount = reviewsData.reviews.filter(review => review.isReplied).length;
    
    return [
      {
        title: 'Average Rating',
        value: averageRating,
        icon: <Star className="w-5 h-5 text-yellow-400" />, 
        color: 'text-yellow-400',
      },
      {
        title: 'Pending',
        value: pendingCount,
        icon: <Clock className="w-5 h-5 text-orange-400" />, 
        color: 'text-orange-400',
      },
      {
        title: 'Replied',
        value: repliedCount,
        icon: <CheckCircle2 className="w-5 h-5 text-green-400" />, 
        color: 'text-green-400',
      },
    ];
  }
  
  if (context.pageType === 'rankings' && context.data) {
    const rankingsData = context.data as {
      keywords: Array<{ keyword: string; currentRank: number | null; previousRank: number | null; trend: 'up' | 'down' | 'stable' | 'new' }>;
      locationName?: string;
    };
    
    // Calculate metrics from rankings data
    const averageRank = rankingsData.keywords.length > 0 && rankingsData.keywords.every(k => k.currentRank !== null)
      ? (rankingsData.keywords.reduce((sum, keyword) => sum + (keyword.currentRank || 0), 0) / rankingsData.keywords.length).toFixed(1)
      : '—';
    
    const topPerformers = rankingsData.keywords.filter(k => k.currentRank !== null && k.currentRank <= 3).length;
    
    return [
      {
        title: 'Keywords',
        value: rankingsData.keywords.length,
        icon: <ClipboardList className="w-5 h-5 text-blue-400" />, 
        color: 'text-blue-400',
      },
      {
        title: 'Avg Rank',
        value: averageRank,
        icon: <ChevronRight className="w-5 h-5 text-purple-400" />, 
        color: 'text-purple-400',
      },
      {
        title: 'Top Performers',
        value: topPerformers,
        icon: <Star className="w-5 h-5 text-yellow-400" />, 
        color: 'text-yellow-400',
      },
    ];
  }
  
  if (context.pageType === 'posts' && context.data) {
    const postsData = context.data as {
      posts: Array<{ id: string; content: string; state: string; publishedAt: Date | null }>;
    };
    
    // Calculate metrics from posts data
    const totalPosts = postsData.posts.length;
    const livePosts = postsData.posts.filter(post => post.state === 'published' || post.state === 'live').length;
    const scheduledPosts = postsData.posts.filter(post => post.state === 'scheduled').length;
    
    return [
      {
        title: 'Total Posts',
        value: totalPosts,
        icon: <MessageCircle className="w-5 h-5 text-blue-400" />, 
        color: 'text-blue-400',
      },
      {
        title: 'Live',
        value: livePosts,
        icon: <CheckCircle2 className="w-5 h-5 text-green-400" />, 
        color: 'text-green-400',
      },
      {
        title: 'Scheduled',
        value: scheduledPosts,
        icon: <Clock className="w-5 h-5 text-amber-400" />, 
        color: 'text-amber-400',
      },
    ];
  }
  
  // Default cards for general context
  return [
    {
      title: 'Locations',
      value: '0',
      icon: <Bot className="w-5 h-5 text-primary" />, 
      color: 'text-primary',
    },
    {
      title: 'Reviews',
      value: '0',
      icon: <Star className="w-5 h-5 text-yellow-400" />, 
      color: 'text-yellow-400',
    },
    {
      title: 'Posts',
      value: '0',
      icon: <MessageCircle className="w-5 h-5 text-blue-400" />, 
      color: 'text-blue-400',
    },
  ];
};

export function AiRightSidebar() {
  const [input, setInput] = React.useState('');
  const { messages, sendMessage, status } = useChat();
  const { context } = useAgentStore();
  
  // State for AI Auto-Reply toggle
  const [autoReplyEnabled, setAutoReplyEnabled] = React.useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    // Send user message to AI
    sendMessage({
      role: 'user',
      parts: [{ type: 'text', text: input }],
    });
    
    setInput('');
  };

  const isLoading = status === 'streaming' || status === 'submitted';

  // Use isLoading in the UI to disable the submit button during loading
  const isButtonDisabled = isLoading || !input.trim();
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
            {getContextCards(context).map((card: {
              title: string;
              value: string | number;
              icon: React.ReactNode;
              color: string;
            }) => (
                <div key={card.title} className="bg-[#1A1A1A] p-2 rounded-lg border border-white/10">
                    <div className="flex justify-center mb-1">{card.icon}</div>
                    <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
                    <p className="text-xs text-zinc-400">{card.title}</p>
                </div>
            ))}
        </div>
      </div>

      {/* Auto-Reply Toggle */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" style={{color: '#FF8C00'}}/>
                <p className="text-sm font-medium text-white">AI Auto-Reply</p>
            </div>
            <Switch
              checked={autoReplyEnabled}
              onCheckedChange={setAutoReplyEnabled}
              aria-label="Toggle AI Auto-Reply"
            />
        </div>
      </div>

      {/* Chat Interface */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length > 0 ? (
              messages.map((message) => (
                <div 
                  key={message.id} 
                  className={`p-3 rounded-lg ${message.role === 'user' ? 'bg-[#1A1A1A] ml-4' : 'bg-[#1A1A1A] mr-4'}`}
                >
                  <div className="flex items-start gap-2">
                    {message.role === 'user' ? (
                      <div className="bg-blue-500 p-1 rounded">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    ) : (
                      <div className="bg-purple-500 p-1 rounded">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <p className="text-sm text-white">{message.parts?.map(p => p.type === 'text' ? p.text : '').join('') || ''}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-zinc-400 text-center py-4">
                {context.suggestedActions && context.suggestedActions.length > 0 ? (
                  <div>
                    <p className="mb-3">Try asking me:</p>
                    <div className="space-y-2">
                      {context.suggestedActions.slice(0, 3).map((action, index) => (
                        <button
                          key={index}
                          className="block w-full text-left p-2 rounded bg-[#1A1A1A] hover:bg-[#2A2A2A] text-sm text-zinc-300"
                          onClick={() => {
                            handleInputChange({ target: { value: action } } as React.ChangeEvent<HTMLInputElement>);
                          }}
                        >
                          {action}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p>Start a conversation with me</p>
                )}
              </div>
            )}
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
                style={{backgroundColor: '#FF8C00'}}
                disabled={isButtonDisabled}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  );
}