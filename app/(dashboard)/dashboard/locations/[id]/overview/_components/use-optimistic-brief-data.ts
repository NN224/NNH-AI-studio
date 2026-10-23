"use client";

import { useOptimistic } from "react";
import type { Dispatch } from "react";
import type { DailyBriefData, DraftStatus } from "@/app/data/overview";
import { isDraftAwaitingApproval } from "@/lib/reviews/overview-review-drafts";

export type OptimisticBriefAction =
  | {
      type: "approve" | "reject" | "edit";
      id: string;
      itemType: "draft" | "post";
      data?: { draftReply: string };
    }
  | {
      type: "batch_approve_drafts";
      ids: string[];
    };

export function useOptimisticBriefData(
  briefData: DailyBriefData | null,
): [DailyBriefData | null, Dispatch<OptimisticBriefAction>] {
  const [optimisticBriefData, setOptimisticBriefData] = useOptimistic(
    briefData,
    (state, action: OptimisticBriefAction) => {
      if (!state) return state;

      if (action.type === "batch_approve_drafts") {
        const approvedCount = action.ids.length;
        return {
          ...state,
          quickStats: {
            ...state.quickStats,
            pendingReplies: Math.max(
              0,
              state.quickStats.pendingReplies - approvedCount,
            ),
          },
          reviewDrafts: state.reviewDrafts.map((d) =>
            action.ids.includes(d.id)
              ? { ...d, status: "approved" as const }
              : d,
          ),
        };
      }

      if (action.itemType === "draft") {
        const currentStatus = state.reviewDrafts.find(
          (d) => d.id === action.id,
        )?.status;
        const isAwaitingApproval =
          currentStatus !== undefined && isDraftAwaitingApproval(currentStatus);
        const shouldReducePendingReplies =
          action.type === "approve" && isAwaitingApproval;

        return {
          ...state,
          quickStats: {
            ...state.quickStats,
            pendingReplies: shouldReducePendingReplies
              ? Math.max(0, state.quickStats.pendingReplies - 1)
              : state.quickStats.pendingReplies,
          },
          reviewDrafts: state.reviewDrafts.map((d) =>
            d.id === action.id
              ? {
                  ...d,
                  status: ((): DraftStatus => {
                    if (action.type === "approve") return "approved" as const;
                    if (action.type === "reject") return "rejected" as const;
                    return "edited" as const;
                  })(),
                  draftReply: action.data?.draftReply ?? d.draftReply,
                }
              : d,
          ),
        };
      } else {
        return {
          ...state,
          suggestedPosts: state.suggestedPosts.map((p) =>
            p.id === action.id
              ? {
                  ...p,
                  status:
                    action.type === "approve"
                      ? ("approved" as const)
                      : ("rejected" as const),
                }
              : p,
          ),
        };
      }
    },
  );

  return [optimisticBriefData, setOptimisticBriefData];
}
