import {
  READY_POST_IDEAS,
  fillReadyPostIdea,
} from "@/lib/posts/ready-post-ideas";

describe("ready post ideas", () => {
  it("has eight ideas", () => {
    expect(READY_POST_IDEAS).toHaveLength(8);
  });

  describe.each(READY_POST_IDEAS.map((i) => [i.id, i] as const))(
    "%s",
    (_id, idea) => {
      it.each(["ar", "en"] as const)("%s reads well with a name", (lang) => {
        const out = fillReadyPostIdea(idea.content[lang], "Cafe Noor");
        expect(out).toContain("Cafe Noor");
        expect(out).not.toContain("{{");
        expect(out).not.toMatch(/\s{2}/);
        expect(out.length).toBeLessThanOrEqual(1500);
      });

      it.each(["ar", "en"] as const)("%s reads well without a name", (lang) => {
        for (const name of [undefined, "  "]) {
          const out = fillReadyPostIdea(idea.content[lang], name);
          expect(out).not.toContain("{{");
          expect(out).not.toMatch(/\s{2}/);
          expect(out).not.toMatch(/\s[.,،!?]/);
        }
      });
    },
  );

  it("drops the in/at fragment cleanly", () => {
    expect(fillReadyPostIdea("Come visit us at {{business_name}}.")).toBe(
      "Come visit us.",
    );
    expect(fillReadyPostIdea("زورونا في {{business_name}}.")).toBe("زورونا.");
  });
});
