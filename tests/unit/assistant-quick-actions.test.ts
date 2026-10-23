import { describe, expect, it } from "@jest/globals";
import {
  buildQuickActions,
  type QuickActionsState,
} from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/quick-actions";

describe("buildQuickActions", () => {
  it("prioritizes negative unreplied reviews over pending reviews", () => {
    const state: QuickActionsState = {
      negativeUnreplied: 3,
      pendingReplies: 8,
      daysSinceLastPost: 2,
    };

    const actions = buildQuickActions(state);

    expect(actions[0]?.id).toBe("reply_unhappy");
    expect(actions[0]?.label).toBe("Reply to 3 unhappy guests");
    expect(actions[0]?.count).toBe(3);
    // draft_replies should not be included when negative reviews are present
    expect(actions.find((a) => a.id === "draft_replies")).toBeUndefined();
  });

  it("shows draft replies for pending reviews when there are no negative unreplied reviews", () => {
    const state: QuickActionsState = {
      negativeUnreplied: 0,
      pendingReplies: 5,
      daysSinceLastPost: 4,
    };

    const actions = buildQuickActions(state);

    expect(actions[0]?.id).toBe("draft_replies");
    expect(actions[0]?.label).toBe("Draft replies for 5 reviews");
    expect(actions[0]?.count).toBe(5);
    expect(actions.find((a) => a.id === "reply_unhappy")).toBeUndefined();
  });

  it("never shows a review reply action whose count is 0", () => {
    const state: QuickActionsState = {
      negativeUnreplied: 0,
      pendingReplies: 0,
      daysSinceLastPost: 3,
    };

    const actions = buildQuickActions(state);

    expect(actions.find((a) => a.id === "reply_unhappy")).toBeUndefined();
    expect(actions.find((a) => a.id === "draft_replies")).toBeUndefined();
    // Only the always-present actions should remain
    expect(actions.map((a) => a.id)).toEqual([
      "week_performance",
      "guest_complaints",
    ]);
  });

  it("includes weekend post action when daysSinceLastPost >= 7", () => {
    const state: QuickActionsState = {
      negativeUnreplied: 1,
      pendingReplies: 1,
      daysSinceLastPost: 7,
    };

    const actions = buildQuickActions(state);
    const postAction = actions.find((a) => a.id === "weekend_post");

    expect(postAction).toBeDefined();
    expect(postAction?.label).toBe("Write a post for this weekend");
  });

  it("does not include weekend post action when daysSinceLastPost < 7 or null/undefined", () => {
    const recentState: QuickActionsState = {
      daysSinceLastPost: 6,
    };
    expect(
      buildQuickActions(recentState).find((a) => a.id === "weekend_post"),
    ).toBeUndefined();

    const nullState: QuickActionsState = {
      daysSinceLastPost: null,
    };
    expect(
      buildQuickActions(nullState).find((a) => a.id === "weekend_post"),
    ).toBeUndefined();

    const undefinedState: QuickActionsState = {
      daysSinceLastPost: undefined,
    };
    expect(
      buildQuickActions(undefinedState).find((a) => a.id === "weekend_post"),
    ).toBeUndefined();
  });

  it("always includes week performance and guest complaints actions", () => {
    const state: QuickActionsState = {
      negativeUnreplied: 0,
      pendingReplies: 0,
      daysSinceLastPost: 1,
    };

    const actions = buildQuickActions(state);
    const ids = actions.map((a) => a.id);

    expect(ids).toContain("week_performance");
    expect(ids).toContain("guest_complaints");
  });

  it("caps total quick actions at 4", () => {
    const state: QuickActionsState = {
      negativeUnreplied: 4,
      pendingReplies: 10,
      daysSinceLastPost: 14,
    };

    const actions = buildQuickActions(state);

    expect(actions.length).toBeLessThanOrEqual(4);
    expect(actions.map((a) => a.id)).toEqual([
      "reply_unhappy",
      "weekend_post",
      "week_performance",
      "guest_complaints",
    ]);
  });

  it("applies next-intl translator function when provided", () => {
    const mockT = (key: string, params?: Record<string, number | string>) => {
      if (key === "action_reply_unhappy")
        return `الرد على ${params?.count} ضيوف`;
      if (key === "prompt_reply_unhappy")
        return `ساعدني في الرد على ${params?.count} ضيوف`;
      if (key === "action_weekend_post") return "منشور الويكند";
      if (key === "action_week_performance") return "أداء الأسبوع";
      if (key === "action_guest_complaints") return "شكاوى الضيوف";
      return key;
    };

    const state: QuickActionsState = {
      negativeUnreplied: 2,
      daysSinceLastPost: 8,
    };

    const actions = buildQuickActions(state, mockT);

    expect(actions[0]?.label).toBe("الرد على 2 ضيوف");
    expect(actions[0]?.prompt).toBe("ساعدني في الرد على 2 ضيوف");
    expect(actions[1]?.label).toBe("منشور الويكند");
    expect(actions[2]?.label).toBe("أداء الأسبوع");
    expect(actions[3]?.label).toBe("شكاوى الضيوف");
  });
});
