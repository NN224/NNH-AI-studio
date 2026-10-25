import {
  STARTER_TEMPLATES,
  fillStarterTemplate,
  pickStarterTemplates,
  replyLanguageFor,
  reviewerFirstName,
} from "@/lib/reviews/starter-templates";

describe("starter templates", () => {
  it("has ten templates with both languages", () => {
    expect(STARTER_TEMPLATES).toHaveLength(10);
    for (const t of STARTER_TEMPLATES) {
      expect(t.content.ar).not.toBe("");
      expect(t.content.en).not.toBe("");
    }
  });

  describe.each(STARTER_TEMPLATES.map((t) => [t.id, t] as const))(
    "%s",
    (_id, t) => {
      it.each(["ar", "en"] as const)("%s reads well with a name", (lang) => {
        const out = fillStarterTemplate(t.content[lang], {
          firstName: "Sam",
          businessName: "Cafe Noor",
        });
        expect(out).not.toContain("{{");
        expect(out).not.toMatch(/\s{2}/);
      });

      it.each(["ar", "en"] as const)("%s reads well without any", (lang) => {
        const out = fillStarterTemplate(t.content[lang], {});
        expect(out).not.toContain("{{");
        expect(out).not.toMatch(/\s{2}/);
        expect(out).not.toMatch(/^[,،.\s]/);
        expect(out).not.toMatch(/\s[.,،]/);
        expect(out).not.toMatch(/[,،]\s*[.,،]/);
        expect(out).not.toContain("يا ");
      });
    },
  );

  it("drops the name cleanly", () => {
    const [t1, t2, t3] = STARTER_TEMPLATES;
    expect(fillStarterTemplate(t1.content.ar, { businessName: "X" })).toMatch(
      /^شكرًا لك على كلماتك/,
    );
    expect(fillStarterTemplate(t1.content.en, { businessName: "X" })).toMatch(
      /^Thank you for your kind words\./,
    );
    expect(fillStarterTemplate(t2.content.ar, {})).toMatch(/^سعدنا كثيرًا/);
    expect(fillStarterTemplate(t2.content.en, {})).toMatch(/^We really/);
    expect(fillStarterTemplate(t3.content.ar, {})).toMatch(/تجربتك\. سننقل/);
  });

  it("drops the business with its preposition", () => {
    const t5 = STARTER_TEMPLATES[4];
    expect(fillStarterTemplate(t5.content.ar, {})).toBe(
      "شكرًا لك على التقييم الرائع. نتطلع إلى زيارتك القادمة.",
    );
    expect(fillStarterTemplate(t5.content.en, {})).toBe(
      "Thank you for the great rating. We look forward to your next visit.",
    );
  });

  it("picks star-only first for a rating without a comment", () => {
    expect(pickStarterTemplates(5, false).map((t) => t.id)).toEqual([
      "starter-t4",
      "starter-t5",
      "starter-t1",
      "starter-t2",
      "starter-t3",
    ]);
    expect(pickStarterTemplates(5, true)[0].id).toBe("starter-t1");
    expect(pickStarterTemplates(3, true).map((t) => t.id)).toEqual([
      "starter-t6",
      "starter-t7",
    ]);
    expect(pickStarterTemplates(1, false)[0].id).toBe("starter-t10");
  });
});

describe("reviewerFirstName", () => {
  it("returns the first word of a real name", () => {
    expect(reviewerFirstName("Martin Wolf")).toBe("Martin");
  });
  it("treats Google's placeholder names as no name", () => {
    expect(reviewerFirstName("A Google user")).toBeUndefined();
    expect(reviewerFirstName("Anonymous")).toBeUndefined();
    expect(reviewerFirstName("  ")).toBeUndefined();
  });
});

describe("replyLanguageFor", () => {
  it("picks Arabic when the comment has Arabic letters", () => {
    expect(replyLanguageFor("مكان رائع", "en")).toBe("ar");
    expect(replyLanguageFor("Great مكان", "en")).toBe("ar");
  });

  it("picks English for text without Arabic letters", () => {
    expect(replyLanguageFor("Lovely place", "ar")).toBe("en");
    expect(replyLanguageFor("123 !!!", "ar")).toBe("en");
  });

  it("falls back to the UI locale without a comment", () => {
    expect(replyLanguageFor(null, "ar")).toBe("ar");
    expect(replyLanguageFor("   ", "en")).toBe("en");
    expect(replyLanguageFor(undefined, "fr")).toBe("en");
  });
});
