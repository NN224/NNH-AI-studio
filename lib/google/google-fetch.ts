// lib/google/google-fetch.ts
// The one door for HTTP calls to Google with an account token. A real token goes to `fetch`
// unchanged; the demo account's token (lib/google/demo-responses.ts) never leaves the server.
import { demoAttributesResponse } from "./demo-attributes-store";
import { demoGoogleResponse, isDemoRequest } from "./demo-responses";

async function demoResponse(
  url: string,
  init: RequestInit | undefined,
): Promise<Response> {
  const method = init?.method ?? "GET";
  const stored = await demoAttributesResponse(url, method, init?.body);
  const body = stored ?? demoGoogleResponse(url, method, init?.body);
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

export function googleFetch(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  return isDemoRequest(init) ? demoResponse(url, init) : fetch(url, init);
}
