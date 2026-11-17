import { describe, expect, it } from "@jest/globals";
import { buildStarterSuggestions } from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/starter-suggestions";

const t = (key: string): string => key;
const ids = (state: Parameters<typeof buildStarterSuggestions>[0]) => {
  const { urgent, starters } = buildStarterSuggestions(state, t);
  return { urgent: urgent?.id ?? null, starters: starters.map((s) => s.id) };
};

describe("buildStarterSuggestions", () => {
  it("puts the reply action alone in Needs you now", () => {
    expect(ids({ negativeUnreplied: 2, daysSinceLastPost: 9 })).toEqual({
      urgent: "reply_unhappy",
      starters: ["weekend_post", "profile", "numbers", "complaints"],
    });
  });

  it("falls back to the post action when nothing waits for a reply", () => {
    expect(ids({ daysSinceLastPost: 9 })).toEqual({
      urgent: "weekend_post",
      starters: ["reviews", "profile", "numbers", "complaints"],
    });
  });

  it("has no urgent row when nothing is due", () => {
    expect(ids({ daysSinceLastPost: 1 })).toEqual({
      urgent: null,
      starters: ["reviews", "post", "profile", "numbers"],
    });
  });
});
