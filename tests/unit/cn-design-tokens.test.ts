import { cn } from "@/lib/utils";

describe("cn with design tokens", () => {
  it("treats token text sizes as sizes, not colours", () => {
    expect(cn("text-xs text-ui-7", "text-emerald-500 text-caption")).toBe(
      "text-emerald-500 text-caption",
    );
    expect(cn("text-sm", "text-2xs")).toBe("text-2xs");
  });

  it("treats ui and brand scales as colours", () => {
    expect(cn("bg-ui-2 text-ui-12", "bg-ui-3")).toBe("text-ui-12 bg-ui-3");
    expect(cn("text-brand-400", "text-primary")).toBe("text-primary");
    expect(cn("text-ui-7", "text-danger")).toBe("text-danger");
    expect(cn("bg-ui-2", "bg-success-bg/10")).toBe("bg-success-bg/10");
  });
});
