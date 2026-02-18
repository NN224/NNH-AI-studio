import { isOwnerEmail } from "@/lib/config/owner";
import { createClient } from "@/lib/supabase/server";
import { getRevenueByPeriod } from "@/app/actions/admin/revenue";
import { NextResponse } from "next/server";
import { logError } from "@/lib/logger";

export async function POST(
  request: Request,
): Promise<NextResponse<{ error?: string; data?: unknown }>> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (
    error !== null ||
    user?.email === null ||
    user?.email === undefined ||
    (user?.email ?? "").trim() === "" ||
    isOwnerEmail(user.email) === false
  ) {
    return NextResponse.json(
      { error: "Unauthorized - Owner only" },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();
    const result = await getRevenueByPeriod(body);

    if (result.success !== true) {
      return NextResponse.json(
        { error: result.error ?? "Failed to fetch revenue data" },
        { status: 400 },
      );
    }

    return NextResponse.json({ data: result.data });
  } catch (error) {
    logError("Revenue API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
