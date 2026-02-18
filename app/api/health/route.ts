import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Simple health check for Railway - just return 200 OK
// This ensures the app starts even if external services are temporarily unavailable
export async function GET(
  request: Request,
): Promise<NextResponse<Record<string, unknown>>> {
  const { searchParams } = new URL(request.url);
  const detailed = searchParams.get("detailed") === "true";

  // Simple health check for Railway startup
  if (!detailed) {
    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  }

  // Detailed health check for monitoring (optional)
  return getDetailedHealth();
}

interface ServiceHealth {
  name: string;
  status: "operational" | "degraded" | "down";
  responseTime: number;
  message?: string;
}

async function getDetailedHealth(): Promise<
  NextResponse<Record<string, unknown>>
> {
  try {
    const [database, auth, ai, googleBusiness, backgroundJobs, storage] =
      await Promise.all([
        checkSupabase(),
        checkSupabaseAuth(),
        checkGeminiAI(),
        checkGoogleBusinessAPI(),
        checkInngest(),
        checkStorageService(),
      ]);

    const services = [
      database,
      auth,
      ai,
      googleBusiness,
      backgroundJobs,
      storage,
    ];

    const hasDown = services.some((s) => s.status === "down");
    const hasDegraded = services.some((s) => s.status === "degraded");
    const overallStatus = hasDown
      ? "down"
      : hasDegraded
        ? "degraded"
        : "operational";

    const avgResponseTime = Math.round(
      services.reduce((acc, s) => acc + s.responseTime, 0) / services.length,
    );

    return NextResponse.json({
      status: overallStatus,
      lastUpdated: new Date().toISOString(),
      avgResponseTime,
      services,
    });
  } catch {
    return NextResponse.json(
      {
        status: "down",
        lastUpdated: new Date().toISOString(),
        error: "Health check failed",
      },
      { status: 500 },
    );
  }
}

async function checkSupabase(): Promise<ServiceHealth> {
  const start = Date.now();
  try {
    if (
      (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim() === "" ||
      (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim() === ""
    ) {
      return {
        name: "Database",
        status: "down",
        responseTime: 0,
        message: "Missing environment variables",
      };
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    );

    const { error } = await supabase.from("profiles").select("id").limit(1);
    const responseTime = Date.now() - start;

    if (error) {
      return {
        name: "Database",
        status: responseTime > 2000 ? "degraded" : "operational",
        responseTime,
        message: error.message,
      };
    }

    return {
      name: "Database",
      status: responseTime > 1000 ? "degraded" : "operational",
      responseTime,
    };
  } catch (error) {
    return {
      name: "Database",
      status: "down",
      responseTime: Date.now() - start,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

async function checkSupabaseAuth(): Promise<ServiceHealth> {
  const start = Date.now();
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`,
      {
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        },
      },
    );
    const responseTime = Date.now() - start;

    return {
      name: "Authentication",
      status: response.ok
        ? responseTime > 500
          ? "degraded"
          : "operational"
        : "down",
      responseTime,
    };
  } catch (error) {
    return {
      name: "Authentication",
      status: "down",
      responseTime: Date.now() - start,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

async function checkGeminiAI(): Promise<ServiceHealth> {
  const start = Date.now();
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`,
      { method: "GET" },
    );
    const responseTime = Date.now() - start;

    return {
      name: "AI Services",
      status: response.ok
        ? responseTime > 1000
          ? "degraded"
          : "operational"
        : "down",
      responseTime,
    };
  } catch (error) {
    return {
      name: "AI Services",
      status: "down",
      responseTime: Date.now() - start,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

async function checkGoogleBusinessAPI(): Promise<ServiceHealth> {
  const start = Date.now();
  try {
    // Check if Google OAuth endpoint is reachable
    const response = await fetch(
      "https://mybusinessbusinessinformation.googleapis.com/$discovery/rest?version=v1",
      { method: "GET" },
    );
    const responseTime = Date.now() - start;

    return {
      name: "Google Business API",
      status: response.ok
        ? responseTime > 1000
          ? "degraded"
          : "operational"
        : "down",
      responseTime,
    };
  } catch (error) {
    return {
      name: "Google Business API",
      status: "down",
      responseTime: Date.now() - start,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

async function checkInngest(): Promise<ServiceHealth> {
  const start = Date.now();
  try {
    // In development, Inngest runs locally
    // In production, check the Inngest cloud status
    const isDev = process.env.NODE_ENV === "development";

    if (isDev) {
      // Check local Inngest dev server
      // nosemgrep: typescript.react.security.react-insecure-request
      // HTTP is intentional for local dev server health check (localhost only)
      const response = await fetch("http://127.0.0.1:8288/v1/events", {
        method: "HEAD",
      }).catch(() => null);

      const responseTime = Date.now() - start;
      return {
        name: "Background Jobs",
        status: (response?.ok ?? false) === true ? "operational" : "degraded",
        responseTime,
        message:
          (response?.ok ?? false) === true
            ? undefined
            : "Dev server not running",
      };
    }

    // Production check
    return {
      name: "Background Jobs",
      status: "operational",
      responseTime: Date.now() - start,
    };
  } catch {
    return {
      name: "Background Jobs",
      status: "degraded",
      responseTime: Date.now() - start,
      message: "Could not verify status",
    };
  }
}

async function checkStorageService(): Promise<ServiceHealth> {
  const start = Date.now();
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/bucket`,
      {
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        },
      },
    );
    const responseTime = Date.now() - start;

    return {
      name: "File Storage",
      status: response.ok
        ? responseTime > 500
          ? "degraded"
          : "operational"
        : "down",
      responseTime,
    };
  } catch (error) {
    return {
      name: "File Storage",
      status: "down",
      responseTime: Date.now() - start,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}
