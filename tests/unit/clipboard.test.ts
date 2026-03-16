import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { copyTextToClipboard } from "@/lib/client/clipboard";

describe("copyTextToClipboard", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses the async clipboard API when available", async () => {
    const writeText = jest.fn(async (_value: string) => undefined);
    Object.assign(global.navigator, {
      clipboard: { writeText },
    });

    await expect(copyTextToClipboard("hello")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to execCommand when clipboard.writeText fails", async () => {
    const writeText = jest.fn(async () => {
      throw new Error("blocked");
    });
    Object.assign(global.navigator, {
      clipboard: { writeText },
    });

    const execCommandSpy = jest.fn((command: string) => command === "copy");
    Object.defineProperty(document, "execCommand", {
      value: execCommandSpy,
      configurable: true,
    });

    await expect(copyTextToClipboard("fallback")).resolves.toBe(true);
    expect(execCommandSpy).toHaveBeenCalledWith("copy");
  });
});
