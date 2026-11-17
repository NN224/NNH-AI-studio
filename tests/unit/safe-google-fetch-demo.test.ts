import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { safeGoogleFetch } from "@/lib/google/api-client";
import { DEMO_ACCESS_TOKEN } from "@/lib/google/demo-responses";

jest.mock("@/lib/db", () => ({ db: {} }));

const URL_REPLY =
  "https://mybusiness.googleapis.com/v4/accounts/1/locations/2/reviews/3/reply";

describe("safeGoogleFetch with the demo token", () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
  });

  it("never calls fetch and answers locally for the sentinel token", async () => {
    const fetchMock = jest.fn<typeof fetch>();
    global.fetch = fetchMock;

    const result = await safeGoogleFetch<{ comment: string }>(URL_REPLY, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${DEMO_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ comment: "Thanks" }),
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.comment).toBe("Thanks");
  });

  it("calls fetch as before for any other token", async () => {
    const fetchMock = jest
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ comment: "real" }), { status: 200 }),
      );
    global.fetch = fetchMock;
    const init = {
      method: "PUT",
      headers: {
        Authorization: "Bearer ya29.real",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ comment: "Thanks" }),
    };

    const result = await safeGoogleFetch<{ comment: string }>(URL_REPLY, init);

    expect(fetchMock).toHaveBeenCalledWith(URL_REPLY, init);
    expect(result.comment).toBe("real");
  });

  it("calls fetch when there is no Authorization header", async () => {
    const fetchMock = jest
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("", { status: 200 }));
    global.fetch = fetchMock;

    await safeGoogleFetch(URL_REPLY, { method: "GET" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
