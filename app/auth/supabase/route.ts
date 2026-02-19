import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/utils";

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  // Use centralized getAppUrl for consistent URL handling
  const baseUrl = getAppUrl(request.url);

  if ((code ?? "").trim() !== "") {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(
      code as string,
    );

    if (error === null || error === undefined) {
      return NextResponse.redirect(`${baseUrl}${next}`);
    }
  }

  // Return to login with error
  return NextResponse.redirect(`${baseUrl}/login?error=auth_callback_error`);
}
