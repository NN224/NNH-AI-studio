import { describe, expect, it } from "@jest/globals";
import { parseReportBody } from "@/lib/assistant/reports/types";

describe("parseReportBody", () => {
  it("accepts schema content as stored", () => {
    const content = { jsonLd: { "@type": "NightClub" }, missing: ["phone"] };
    expect(parseReportBody("schema", content)).toEqual({
      kind: "schema",
      content,
    });
  });

  it("rejects unknown kinds and broken content", () => {
    expect(parseReportBody("audit", { jsonLd: {}, missing: [] })).toBeNull();
    expect(parseReportBody("schema", { jsonLd: "x", missing: [] })).toBeNull();
    expect(
      parseReportBody("schema", { jsonLd: {}, missing: ["rating"] }),
    ).toBeNull();
    expect(parseReportBody("schema", null)).toBeNull();
  });
});
