import { describe, expect, it, jest } from "@jest/globals";
import { partitionSyncAccounts } from "@/lib/inngest/utils/demo-accounts";
import { mergeDemoAttributes } from "@/lib/google/demo-attributes-store";

jest.mock("@/lib/db", () => ({ db: {} }));

describe("partitionSyncAccounts", () => {
  it("syncs connected real accounts and sets connected demo accounts apart", () => {
    const accounts = [
      { id: "real", status: "connected" as const, isDemo: false },
      { id: "demo", status: "connected" as const, isDemo: true },
      { id: "expired", status: "expired" as const, isDemo: false },
      { id: "old-demo", status: "disconnected" as const, isDemo: true },
    ];

    const { real, demo } = partitionSyncAccounts(accounts);

    expect(real.map((a) => a.id)).toEqual(["real"]);
    expect(demo.map((a) => a.id)).toEqual(["demo"]);
  });

  it("returns empty lists for no accounts", () => {
    expect(partitionSyncAccounts([])).toEqual({ real: [], demo: [] });
  });
});

describe("mergeDemoAttributes", () => {
  const current = [
    {
      name: "attributes/wi_fi",
      valueType: "ENUM" as const,
      values: ["free_wi_fi"],
    },
    {
      name: "attributes/has_restroom",
      valueType: "BOOL" as const,
      values: [true],
    },
  ];

  it("replaces masked attributes, adds new ones and keeps the rest", () => {
    const merged = mergeDemoAttributes(
      current,
      "attributes/wi_fi,attributes/url_instagram",
      [
        { name: "attributes/wi_fi", valueType: "ENUM", values: ["paid_wi_fi"] },
        {
          name: "attributes/url_instagram",
          valueType: "URL",
          uriValues: [{ uri: "https://instagram.com/velora" }],
        },
      ],
    );

    expect(merged).toEqual([
      { name: "attributes/has_restroom", valueType: "BOOL", values: [true] },
      { name: "attributes/wi_fi", valueType: "ENUM", values: ["paid_wi_fi"] },
      {
        name: "attributes/url_instagram",
        valueType: "URL",
        uriValues: [{ uri: "https://instagram.com/velora" }],
      },
    ]);
  });

  it("drops a masked attribute sent without values (unset)", () => {
    const merged = mergeDemoAttributes(current, "has_restroom", [
      { name: "attributes/has_restroom", valueType: "BOOL" },
    ]);
    expect(merged.map((a) => a.name)).toEqual(["attributes/wi_fi"]);
  });

  it("does not change the input array", () => {
    const copy = JSON.parse(JSON.stringify(current));
    mergeDemoAttributes(current, "attributes/wi_fi", []);
    expect(current).toEqual(copy);
  });
});
