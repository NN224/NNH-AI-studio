import { redirect } from "next/navigation";
import { getCachedAuth } from "@/lib/auth";
import { isOwnerEmail } from "@/lib/config/owner";

/**
 * Dashboard Root Page
 * Owner emails land on the admin panel; everyone else on Locations.
 */
export default async function DashboardPage(): Promise<never> {
  const { user } = await getCachedAuth();
  redirect(
    isOwnerEmail(user?.email) ? "/dashboard/owner" : "/dashboard/locations",
  );
}
