/**
 * @jest-environment node
 */
import { getClientIp } from "@/lib/rate-limit";

const req = (headers: Record<string, string>) =>
  new Request("http://localhost", { headers });

describe("getClientIp", () => {
  it("ignores a spoofed leftmost x-forwarded-for entry", () => {
    const honest = getClientIp(req({ "x-forwarded-for": "203.0.113.7" }));
    const spoofed = getClientIp(
      req({ "x-forwarded-for": "1.2.3.4, 203.0.113.7" }),
    );
    expect(honest).toBe("203.0.113.7");
    expect(spoofed).toBe(honest);
  });

  it("prefers x-real-ip over x-forwarded-for", () => {
    expect(
      getClientIp(
        req({ "x-real-ip": "198.51.100.1", "x-forwarded-for": "1.2.3.4" }),
      ),
    ).toBe("198.51.100.1");
  });

  it("falls back to anonymous", () => {
    expect(getClientIp(req({}))).toBe("anonymous");
    expect(getClientIp(req({ "x-forwarded-for": " , " }))).toBe("anonymous");
  });
});
