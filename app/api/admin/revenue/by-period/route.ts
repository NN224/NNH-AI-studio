import { isOwnerEmail } from "@/lib/config/owner";
import { createClient } from "@/lib/supabase/server";
import { getRevenueByPeriod } from "@/app/actions/admin/revenue";
import { NextResponse } from "next/server";
import { logError } from '@/lib/logger/newrelic';

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user?.email || !isOwnerEmail(user.email)) {
    return NextResponse.json(
      { error: "Unauthorized - Owner only" },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();
    const result = await getRevenueByPeriod(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to fetch revenue data" },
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
