import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  getReviewStats,
  getRatingDistribution,
  getDailyReviewCounts,
} from "@/lib/analytics/stats";
import { DashboardClient } from "./dashboard-client";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  // Fetch all dashboard data in parallel
  const [stats, ratingDistribution, dailyReviews] = await Promise.all([
    getReviewStats(user.id),
    getRatingDistribution(user.id),
    getDailyReviewCounts(user.id, 30),
  ]);

  return (
    <DashboardClient
      stats={stats}
      ratingDistribution={ratingDistribution}
      dailyReviews={dailyReviews}
    />
  );
}
