import { describe, expect, it } from "@jest/globals";
import {
  chooseResponseLanguage,
  detectMessageLanguage,
  getResponseLanguagePrompt,
} from "@/lib/ai/prompts/response-language";

describe("chooseResponseLanguage", () => {
  it("answers Arabic messages in Arabic, even in the English UI", () => {
    expect(chooseResponseLanguage("انشرلي منشور جديد", "en")).toBe("ar");
  });

  it("keeps Arabic when the message carries a Latin brand name", () => {
    expect(
      chooseResponseLanguage("اريد تغيير اسم ملفي التجاري على Google", "en"),
    ).toBe("ar");
  });

  it("answers English messages in English, even in the Arabic UI", () => {
    expect(chooseResponseLanguage("Reply to the latest review", "ar")).toBe(
      "en",
    );
  });

  it("falls back to the UI locale when the message has no letters", () => {
    expect(chooseResponseLanguage("👍 2", "ar")).toBe("ar");
    expect(chooseResponseLanguage("👍", "en")).toBe("en");
    expect(chooseResponseLanguage("ok", "fr")).toBe("en");
    expect(detectMessageLanguage("123")).toBeNull();
  });
});

describe("getResponseLanguagePrompt", () => {
  it("asks for formal Arabic with Google in Latin and western digits", () => {
    const prompt = getResponseLanguagePrompt("ar");
    expect(prompt).toContain("Modern Standard Arabic");
    expect(prompt).toContain('"Google" written in Latin letters');
    expect(prompt).toContain("western digits");
  });

  it("asks for English otherwise", () => {
    expect(getResponseLanguagePrompt("en")).toContain(
      "Write your whole answer in English.",
    );
  });
});
