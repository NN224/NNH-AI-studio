"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Loader2, MessageSquare, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ReplyApprovalCardProps {
  reviewId: string;
  replyText: string;
  usedDNA: {
    tone: string;
    emojis: boolean;
    discount: boolean;
  };
  onApprove?: (reviewId: string, replyText: string) => Promise<void>;
}

/**
 * Generative UI component for displaying generated review replies
 * Shows the reply with DNA metadata and approval controls
 */
export function ReplyApprovalCard({
  reviewId,
  replyText,
  usedDNA,
  onApprove,
}: ReplyApprovalCardProps) {
  const [isApproving, setIsApproving] = useState(false);
  const [isApproved, setIsApproved] = useState(false);

  const handleApprove = async () => {
    if (!onApprove) {
      toast.error("Approval handler not configured");
      return;
    }

    setIsApproving(true);
    try {
      await onApprove(reviewId, replyText);
      setIsApproved(true);
      toast.success("Reply posted successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post reply");
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <Card
      className={cn(
        "p-4 border-[#FF8C00]/30 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50",
        isApproved && "border-green-500/30 bg-gradient-to-br from-green-950/20 to-zinc-900/50"
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="size-8 rounded-lg bg-[#FF8C00]/20 flex items-center justify-center">
          <MessageSquare className="size-4 text-[#FF8C00]" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            Generated Reply
            {isApproved && (
              <CheckCircle2 className="size-4 text-green-400" />
            )}
          </h4>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 border-[#FF8C00]/40 text-[#FF8C00]"
            >
              {usedDNA.tone}
            </Badge>
            {usedDNA.emojis && (
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 border-blue-400/40 text-blue-400"
              >
                Emojis
              </Badge>
            )}
            {usedDNA.discount && (
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 border-green-400/40 text-green-400"
              >
                Discount
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Reply Text */}
      <div className="mb-4 p-3 rounded-lg bg-zinc-900/50 border border-white/5">
        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
          {replyText}
        </p>
      </div>

      {/* Actions */}
      {!isApproved && (
        <div className="flex items-center gap-2">
          <Button
            onClick={handleApprove}
            disabled={isApproving}
            className="flex-1 bg-[#FF8C00] hover:bg-[#FF6B00] text-white gap-2"
            size="sm"
          >
            {isApproving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Posting...
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" />
                Approve & Post
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-white/10 text-gray-400 hover:text-white hover:bg-white/5"
          >
            Edit
          </Button>
        </div>
      )}

      {isApproved && (
        <div className="flex items-center gap-2 text-green-400 text-sm">
          <CheckCircle2 className="size-4" />
          <span>Reply posted to Google Business Profile</span>
        </div>
      )}
    </Card>
  );
}

