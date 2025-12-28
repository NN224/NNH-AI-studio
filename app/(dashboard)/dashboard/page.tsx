import { redirect } from "next/navigation";

/**
 * Dashboard Root Page
 * Redirects to AI Manager as the default landing page
 */
export default async function DashboardPage() {
  // Redirect to AI Manager as the default page
  redirect("/dashboard/agent");
}
