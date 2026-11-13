import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

const mockSendEmail =
  jest.fn<
    (args: {
      to: string;
      subject: string;
      html: string;
      replyTo?: string;
    }) => Promise<{ success: boolean }>
  >();
const mockCheckRateLimit =
  jest.fn<
    () => Promise<{ success: boolean; remaining: number; reset: number }>
  >();

jest.mock("@/lib/email/send-email", () => ({
  sendEmail: mockSendEmail,
}));
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimitByKey: mockCheckRateLimit,
  getClientIp: () => "203.0.113.7",
}));

type ContactAction =
  (typeof import("@/app/actions/contact"))["sendContactMessageAction"];
let sendContactMessageAction: ContactAction;

const valid = {
  name: "Nabel",
  email: "owner@example.com",
  subject: "enterprise" as const,
  message: "Agency plan for 100 locations <b>please</b>",
};

describe("sendContactMessageAction", () => {
  beforeAll(async () => {
    ({ sendContactMessageAction } = await import("@/app/actions/contact"));
  });

  beforeEach(() => {
    mockSendEmail.mockReset().mockResolvedValue({ success: true });
    mockCheckRateLimit
      .mockReset()
      .mockResolvedValue({ success: true, remaining: 4, reset: 0 });
  });

  it("emails support with the sender as reply-to and escaped text", async () => {
    const result = await sendContactMessageAction(valid);

    expect(result.success).toBe(true);
    expect(mockSendEmail).toHaveBeenCalledTimes(1);
    const mail = mockSendEmail.mock.calls[0][0];
    expect(mail.to).toBe("support@nnh.ae");
    expect(mail.replyTo).toBe("owner@example.com");
    expect(mail.subject).toContain("enterprise");
    expect(mail.html).toContain("&lt;b&gt;please&lt;/b&gt;");
    expect(mail.html).not.toContain("<b>please</b>");
  });

  it("rejects invalid input without sending", async () => {
    const result = await sendContactMessageAction({ ...valid, email: "nope" });

    expect(result.success).toBe(false);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("stops when the sender is rate limited", async () => {
    mockCheckRateLimit.mockResolvedValue({
      success: false,
      remaining: 0,
      reset: 0,
    });

    const result = await sendContactMessageAction(valid);

    expect(result.success).toBe(false);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("reports failure when the email provider fails", async () => {
    mockSendEmail.mockResolvedValue({ success: false });

    const result = await sendContactMessageAction(valid);

    expect(result.success).toBe(false);
  });
});
