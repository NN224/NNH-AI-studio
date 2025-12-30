import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { HealthDashboardClient } from "./_components/health-dashboard-client";

export default async function OwnerHealthPage() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  // Restrict access to owner email only
  if (error || !user || user.email !== "info@nnh.ae") {
    redirect("/dashboard");
  }

  return <HealthDashboardClient />;
}
