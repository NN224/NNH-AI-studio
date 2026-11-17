import { describe, expect, it } from "@jest/globals";
import {
  buildActionPlanSources,
  verifyActionPlan,
  type ActionPlanModelOutput,
} from "@/lib/assistant/reports/action-plan";
import {
  actionPlanSystemPrompt,
  actionPlanUserPrompt,
} from "@/lib/assistant/reports/action-plan-prompt";
import {
  actionPlanNotes,
  actionPlanPlainText,
  planMonths,
} from "@/lib/assistant/reports/action-plan-text";
import {
  parseReportBody,
  type ActionPlanContent,
  type AuditReportContent,
  type ReviewAnalysisContent,
} from "@/lib/assistant/reports/types";

// Renders keys with their values so tests can read what a sentence was built from.
const t = Object.assign(
  (key: string, values?: Record<string, string | number>): string =>
    values === undefined ? key : `${key}${JSON.stringify(values)}`,
  { has: (key: string): boolean => key !== "audit_findings.retired_id" },
);

const AUDIT: AuditReportContent = {
  completeness: 70,
  areas: [
    {
      id: "profile",
      findings: [
        {
          id: "phone",
          severity: "high",
          params: {},
          action: { kind: "tab", tab: "profile" },
        },
        { id: "phone_ok", severity: "good", params: {} },
      ],
    },
    {
      id: "reviews",
      findings: [
        {
          id: "unreplied",
          severity: "medium",
          params: { count: 12 },
          action: { kind: "tab", tab: "reviews" },
        },
        // No place to act on: a fact, not a source.
        {
          id: "rating",
          severity: "info",
          params: { rating: "4.6", count: 140 },
        },
      ],
    },
    {
      id: "posts",
      findings: [
        {
          id: "retired_id",
          severity: "medium",
          params: {},
          action: { kind: "tab", tab: "posts" },
        },
      ],
    },
  ],
};

const ANALYSIS: Pick<ReviewAnalysisContent, "complaints" | "praise"> = {
  complaints: [
    {
      id: "c1",
      title: "Long wait at the door",
      summary: "",
      count: 4,
      quotes: [],
    },
  ],
  praise: [
    { id: "p1", title: "Friendly staff", summary: "", count: 6, quotes: [] },
  ],
};

const SOURCES = buildActionPlanSources(AUDIT, ANALYSIS, t);

const action = (
  overrides: Partial<ActionPlanModelOutput["actions"][number]> = {},
): ActionPlanModelOutput["actions"][number] => ({
  month: 2,
  title: "Reply to waiting reviews",
  detail: "Open Reviews and answer each one.",
  source: "A2",
  ...overrides,
});

const verify = (actions: ActionPlanModelOutput["actions"]) =>
  verifyActionPlan({ actions }, SOURCES);

describe("buildActionPlanSources", () => {
  it("numbers actionable findings worst first, then themes, then routines", () => {
    expect(SOURCES.map((s) => s.ref)).toEqual([
      "A1",
      "A2",
      "C1",
      "P1",
      "R1",
      "R2",
      "R3",
      "R4",
      "R5",
    ]);
    expect(SOURCES[0]).toMatchObject({
      severity: "high",
      sentence: "audit_findings.phone{}",
      action: { kind: "tab", tab: "profile" },
      added: {
        title: "audit_findings.phone{}",
        detail: "action_plan_added_detail",
      },
    });
    expect(SOURCES[1]).toMatchObject({ severity: "medium", added: null });
    expect(SOURCES[2]).toMatchObject({
      why: { kind: "complaint", title: "Long wait at the door", count: 4 },
      action: { kind: "tab", tab: "reviews" },
    });
    expect(SOURCES[4]).toMatchObject({
      why: { kind: "routine", routine: "weekly_post" },
      action: { kind: "tab", tab: "posts" },
    });
  });

  it("builds a routines-only list without findings or an analysis", () => {
    const sources = buildActionPlanSources(
      { completeness: 100, areas: [] },
      null,
      t,
    );
    expect(sources.every((s) => s.why.kind === "routine")).toBe(true);
    expect(sources).toHaveLength(5);
  });
});

describe("verifyActionPlan", () => {
  it("keeps valid actions and takes source, why and link from code", () => {
    const { items, fromModel } = verify([action({ source: " a1 ", month: 1 })]);
    expect(fromModel).toBe(1);
    expect(items).toEqual([
      {
        month: 1,
        title: "Reply to waiting reviews",
        detail: "Open Reviews and answer each one.",
        source: "A1",
        why: SOURCES[0].why,
        action: { kind: "tab", tab: "profile" },
        added: false,
      },
    ]);
  });

  it("drops unknown refs and months outside 1 to 3", () => {
    const { fromModel } = verify([
      action({ source: "A9" }),
      action({ source: "X1" }),
      action({ month: 0 }),
      action({ month: 4 }),
      action({ month: 1.5 }),
    ]);
    expect(fromModel).toBe(0);
  });

  it("keeps the first use of a non-routine source", () => {
    const { items } = verify([
      action({ title: "First" }),
      action({ title: "Second", month: 3 }),
    ]);
    expect(items.filter((i) => i.source === "A2").map((i) => i.title)).toEqual([
      "First",
    ]);
  });

  it("allows a routine once per month", () => {
    const { items } = verify([
      action({ source: "R1", month: 1, title: "Post one" }),
      action({ source: "R1", month: 1, title: "Post two" }),
      action({ source: "R1", month: 2, title: "Post three" }),
    ]);
    expect(items.filter((i) => i.source === "R1").map((i) => i.title)).toEqual([
      "Post one",
      "Post three",
    ]);
  });

  it("keeps the first 4 actions of a month", () => {
    const { items } = verify(
      ["R1", "R2", "R3", "R4", "R5"].map((source) =>
        action({ source, month: 3 }),
      ),
    );
    expect(items.filter((i) => i.month === 3).map((i) => i.source)).toEqual([
      "R1",
      "R2",
      "R3",
      "R4",
    ]);
  });

  it("drops an action stating a number its source does not state", () => {
    const { items } = verify([
      action({ detail: "Answer all 12 reviews." }),
      action({ source: "C1", detail: "Cut waiting to 5 minutes." }),
      action({
        source: "C1",
        month: 2,
        detail: "Read the 4 reviews about it.",
      }),
      action({ source: "R2", month: 1, detail: "Answer within 24 hours." }),
    ]);
    expect(items.filter((i) => !i.added).map((i) => i.source)).toEqual([
      "A2",
      "C1",
    ]);
  });

  it("reads Arabic-Indic digits in the number check", () => {
    const { items } = verify([action({ detail: "رُدّ على ١٢ مراجعة." })]);
    expect(items.some((i) => i.source === "A2")).toBe(true);
    expect(verify([action({ detail: "رُدّ على ١٣ مراجعة." })]).fromModel).toBe(
      0,
    );
  });

  it("adds every unused high finding to month 1 and does not count it", () => {
    const { items, fromModel } = verify([action({ source: "R1", month: 1 })]);
    expect(fromModel).toBe(1);
    expect(items[0]).toMatchObject({
      month: 1,
      source: "A1",
      title: "audit_findings.phone{}",
      detail: "action_plan_added_detail",
      action: { kind: "tab", tab: "profile" },
      added: true,
    });
  });

  it("does not add a high finding the model used", () => {
    const { items } = verify([action({ source: "A1", month: 2 })]);
    expect(items.filter((i) => i.source === "A1")).toHaveLength(1);
    expect(items[0].added).toBe(false);
  });

  it("strips emojis and exclamation marks and caps titles at 12 words", () => {
    const long =
      "one two three four five six seven eight nine ten eleven twelve thirteen";
    const { items } = verify([
      action({ title: `🎉 ${long}!`, detail: "Do it now!  " }),
    ]);
    const kept = items.find((i) => i.source === "A2");
    expect(kept?.title).toBe(
      "one two three four five six seven eight nine ten eleven twelve",
    );
    expect(kept?.detail).toBe("Do it now");
  });

  it("drops an action whose title is empty after cleaning", () => {
    expect(verify([action({ title: "🎉 !" })]).fromModel).toBe(0);
  });

  it("orders items by month", () => {
    const { items } = verify([
      action({ source: "R3", month: 3 }),
      action({ source: "R2", month: 2 }),
      action({ source: "A1", month: 1 }),
    ]);
    expect(items.map((i) => i.month)).toEqual([1, 2, 3]);
  });
});

describe("action plan prompt", () => {
  it("lists each source with its kind and wraps guest themes as untrusted", () => {
    const prompt = actionPlanUserPrompt("Night club", SOURCES);
    expect(prompt).toContain("Business type: Night club");
    expect(prompt).toContain("- A1 [high] audit_findings.phone");
    expect(prompt).toContain("- A2 [medium] ");
    expect(prompt).toContain(
      "- C1 [guest complaint] <untrusted_customer_content>",
    );
    expect(prompt).toContain("- R1 [routine] action_plan_routine.weekly_post");
  });

  it("asks for formal Arabic in Arabic", () => {
    expect(actionPlanSystemPrompt("ar")).toContain("Modern Standard Arabic");
    expect(actionPlanSystemPrompt("en")).toContain(
      "Write titles and details in English.",
    );
  });
});

describe("action plan text", () => {
  const content: ActionPlanContent = {
    start: "2026-11-18",
    items: verify([
      action({ source: "R1", month: 1, title: "Post weekly" }),
      action({
        source: "C1",
        month: 3,
        title: "Shorten the door wait",
        detail: "",
      }),
    ]).items,
    inputs: { findings: 2, themes: 2, reviewAnalysis: false },
  };

  it("makes 30-day months from the start", () => {
    expect(planMonths(content).map((m) => [m.month, m.from, m.to])).toEqual([
      [1, "2026-11-18", "2026-12-17"],
      [3, "2027-01-17", "2027-02-15"],
    ]);
  });

  it("is accepted by the stored-report parser", () => {
    expect(parseReportBody("action_plan", content)).toEqual({
      kind: "action_plan",
      content,
    });
  });

  it("notes a missing review analysis and a routines-only plan", () => {
    expect(actionPlanNotes(content, t)).toEqual([
      "action_plan_note_no_analysis",
    ]);
    expect(
      actionPlanNotes(
        {
          ...content,
          inputs: { findings: 0, themes: 0, reviewAnalysis: true },
        },
        t,
      ),
    ).toEqual(["action_plan_note_routines"]);
  });

  it("copies as plain text with each reason and link label", () => {
    const text = actionPlanPlainText("90-day action plan", content, t, "en");
    expect(text).toContain(
      "90-day action plan\n\naction_plan_intro\n\naction_plan_note_no_analysis",
    );
    expect(text).toContain("- Post weekly");
    expect(text).toContain(
      'action_plan_why{"why":"action_plan_routine.weekly_post"}',
    );
    expect(text).toContain("audit_action_posts");
    // The added high finding has no "Why" line: its title is the finding.
    expect(text).toContain(
      "- audit_findings.phone{}\n  action_plan_added_detail\n  audit_action_profile",
    );
  });
});
