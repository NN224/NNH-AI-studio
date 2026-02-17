import { redirect } from "next/navigation";

/**
 * Dashboard Root Page
 * Redirects to Locations as the default landing page
 */
export default async function DashboardPage(): Promise<never> {
  // Redirect to Locations as the default page
  redirect("/dashboard/locations");
}
