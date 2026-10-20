import { afterEach, describe, expect, it } from "@jest/globals";
import { createGoogleMediaItem } from "@/lib/google/media-upload";

const originalFetch = global.fetch;

function captureBody(): { calls: string[] } {
  const calls: string[] = [];
  global.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
    calls.push(String(init?.body));
    return new Response(JSON.stringify({ name: "accounts/1/locations/2/media/3" }), {
      status: 200,
    });
  }) as typeof fetch;
  return { calls };
}

describe("createGoogleMediaItem description", () => {
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("sends a trimmed description with the photo", async () => {
    const { calls } = captureBody();
    await createGoogleMediaItem("accounts/1/locations/2", "ref", "INTERIOR", "token", "  DJ booth  ");
    expect(JSON.parse(calls[0])).toMatchObject({ description: "DJ booth", locationAssociation: { category: "INTERIOR" } });
  });

  it("omits an empty description and any description on a cover photo", async () => {
    const { calls } = captureBody();
    await createGoogleMediaItem("accounts/1/locations/2", "ref", "INTERIOR", "token", "   ");
    await createGoogleMediaItem("accounts/1/locations/2", "ref", "COVER", "token", "Front door");
    expect(JSON.parse(calls[0]).description).toBeUndefined();
    expect(JSON.parse(calls[1]).description).toBeUndefined();
  });
});
