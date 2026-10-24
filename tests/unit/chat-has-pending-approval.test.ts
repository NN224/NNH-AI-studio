import { hasPendingApproval } from "@/app/(dashboard)/dashboard/locations/[id]/_components/chat/tool-parts";

const actionTool = (resolution?: { status: "approved" | "rejected" }) => ({
  type: "tool-execute_create_post",
  toolCallId: "c1",
  state: "output-available",
  input: {},
  output: {
    requiresConfirmation: true,
    action: "execute_create_post",
    confirmationData: {},
  },
  ...(resolution ? { resolution } : {}),
});

describe("hasPendingApproval", () => {
  it("is false with no messages or no tool parts", () => {
    expect(hasPendingApproval([])).toBe(false);
    expect(hasPendingApproval([{ parts: [{ type: "text" }] }])).toBe(false);
  });

  it("is true while an action approval card is unanswered", () => {
    expect(hasPendingApproval([{ parts: [actionTool()] }])).toBe(true);
  });

  it("is false once the card was approved or rejected", () => {
    expect(
      hasPendingApproval([{ parts: [actionTool({ status: "approved" })] }]),
    ).toBe(false);
    expect(
      hasPendingApproval([{ parts: [actionTool({ status: "rejected" })] }]),
    ).toBe(false);
  });

  it("is true for an unanswered reply draft, false for a reply result without a draft", () => {
    const reply = (output: Record<string, unknown>) => ({
      type: "tool-reply_to_review",
      toolCallId: "r1",
      state: "output-available",
      input: {},
      output,
    });
    expect(
      hasPendingApproval([
        { parts: [reply({ reviewId: "rv1", reply: "Thank you!" })] },
      ]),
    ).toBe(true);
    expect(hasPendingApproval([{ parts: [reply({ success: true })] }])).toBe(
      false,
    );
  });

  it("ignores tools still running", () => {
    const running = { ...actionTool(), state: "input-available" };
    expect(hasPendingApproval([{ parts: [running] }])).toBe(false);
  });
});
