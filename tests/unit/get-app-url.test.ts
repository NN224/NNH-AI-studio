import { getAppUrl } from "@/lib/utils";

describe("getAppUrl", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  it("stays on the request origin in development so auth cookies match", () => {
    process.env = { ...env, NODE_ENV: "development", NEXT_PUBLIC_APP_URL: "https://nnh.ae" };
    expect(getAppUrl("http://localhost:5050/auth/supabase?code=x")).toBe("http://localhost:5050");
  });

  it("uses NEXT_PUBLIC_APP_URL outside development", () => {
    process.env = { ...env, NODE_ENV: "production", NEXT_PUBLIC_APP_URL: "https://nnh.ae/" };
    expect(getAppUrl("http://internal:8080/auth/supabase")).toBe("https://nnh.ae");
  });

  it("uses NEXT_PUBLIC_APP_URL in development when there is no request", () => {
    process.env = { ...env, NODE_ENV: "development", NEXT_PUBLIC_APP_URL: "https://nnh.ae" };
    expect(getAppUrl()).toBe("https://nnh.ae");
  });
});
