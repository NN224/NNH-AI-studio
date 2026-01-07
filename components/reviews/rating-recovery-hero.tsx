"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingRecoveryHeroProps {
  currentRating: number;
  goalRating?: number;
  totalReviews: number;
  replyRate: number;
  pendingCount: number;
  ratingChange?: number; // positive or negative change this month
  ratingDistribution?: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export function RatingRecoveryHero({
  currentRating,
  goalRating = 4.0,
  totalReviews,
  replyRate,
  pendingCount,
  ratingChange = 0,
  ratingDistribution: _ratingDistribution,
}: RatingRecoveryHeroProps) {
  const industryAverage = 4.0;
  const ratingDiff = industryAverage - currentRating;
  const isAboveAverage = currentRating >= industryAverage;

  // Calculate progress percentage (0-100)
  const minRating = 1;
  const progressPercent = ((currentRating - minRating) / (5 - minRating)) * 100;

  // Calculate stroke offset for SVG circle
  const circumference = 2 * Math.PI * 56; // r=56
  const strokeOffset = circumference - (progressPercent / 100) * circumference;

  // Rating status
  const getStatus = () => {
    if (currentRating >= 4.5) return { label: "Excellent", color: "emerald" };
    if (currentRating >= 4.0) return { label: "Good", color: "emerald" };
    if (currentRating >= 3.5) return { label: "Average", color: "amber" };
    if (currentRating >= 3.0) return { label: "Below Average", color: "amber" };
    return { label: "Needs Work", color: "red" };
  };

  const status = getStatus();

  // Milestones for progress bar
  const milestones = [
    { value: currentRating, reached: true },
    {
      value: Math.min(currentRating + 0.2, goalRating),
      reached: currentRating >= currentRating + 0.2,
    },
    { value: Math.min(currentRating + 0.4, goalRating), reached: false },
    { value: goalRating, reached: currentRating >= goalRating },
  ];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl p-5 mb-5",
        "bg-gradient-to-br border",
        isAboveAverage
          ? "from-emerald-500/20 via-teal-500/10 to-zinc-900 border-emerald-500/30"
          : "from-amber-500/20 via-orange-500/10 to-zinc-900 border-amber-500/30",
      )}
    >
      {/* Background decorations */}
      <div
        className={cn(
          "absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl",
          isAboveAverage ? "bg-emerald-500/10" : "bg-amber-500/10",
        )}
      />
      <div
        className={cn(
          "absolute bottom-0 left-1/4 w-64 h-64 rounded-full blur-3xl",
          isAboveAverage ? "bg-teal-500/10" : "bg-orange-500/10",
        )}
      />

      <div className="relative">
        {/* Top Row: Rating Journey */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          {/* Current Rating Circle */}
          <div className="flex items-center gap-6">
            <div className="relative">
              {/* Outer glow ring */}
              <div
                className={cn(
                  "absolute inset-0 rounded-full blur-xl scale-110",
                  isAboveAverage ? "bg-emerald-500/20" : "bg-amber-500/20",
                )}
              />

              {/* Rating Circle */}
              <div className="relative w-32 h-32">
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="#3f3f46"
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke={isAboveAverage ? "#10b981" : "#f59e0b"}
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold text-white">
                    {currentRating.toFixed(1)}
                  </span>
                  <div className="flex gap-0.5 mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg
                        key={star}
                        className={cn(
                          "w-3 h-3",
                          star <= Math.round(currentRating)
                            ? "text-amber-400"
                            : "text-zinc-600",
                        )}
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={cn(
                    "px-2.5 py-1 text-xs font-semibold rounded-full",
                    status.color === "emerald" &&
                      "bg-emerald-500/20 text-emerald-400",
                    status.color === "amber" &&
                      "bg-amber-500/20 text-amber-400",
                    status.color === "red" && "bg-red-500/20 text-red-400",
                  )}
                >
                  {status.label}
                </span>
                {ratingChange !== 0 && (
                  <div
                    className={cn(
                      "flex items-center gap-1 text-xs",
                      ratingChange > 0 ? "text-emerald-400" : "text-red-400",
                    )}
                  >
                    {ratingChange > 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {ratingChange > 0 ? "+" : ""}
                      {ratingChange.toFixed(1)} this month
                    </span>
                  </div>
                )}
              </div>
              <h2 className="text-xl font-bold text-white mb-1">
                {isAboveAverage
                  ? "Your Rating is Great!"
                  : "Your Rating Needs Recovery"}
              </h2>
              <p className="text-zinc-400 text-sm">
                {isAboveAverage ? (
                  <>
                    You&apos;re{" "}
                    <span className="text-emerald-400 font-semibold">
                      {(currentRating - industryAverage).toFixed(1)} stars
                    </span>{" "}
                    above industry average. Keep it up!
                  </>
                ) : (
                  <>
                    You&apos;re{" "}
                    <span className="text-amber-400 font-semibold">
                      {ratingDiff.toFixed(1)} stars
                    </span>{" "}
                    below industry average. Let&apos;s fix that.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Journey Arrow */}
          {!isAboveAverage && (
            <div className="flex items-center gap-4 px-6">
              <div className="text-center">
                <p className="text-zinc-500 text-[10px] uppercase tracking-wider mb-1">
                  Now
                </p>
                <p className="text-2xl font-bold text-amber-400">
                  {currentRating.toFixed(1)}
                </p>
              </div>

              <div className="flex flex-col items-center gap-1">
                <svg
                  className="w-16 h-8 text-zinc-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 64 32"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    d="M4 16h48m0 0l-8-8m8 8l-8 8"
                  />
                </svg>
                <span className="text-emerald-400 text-[10px] font-medium">
                  +{ratingDiff.toFixed(1)} possible
                </span>
              </div>

              <div className="text-center">
                <p className="text-zinc-500 text-[10px] uppercase tracking-wider mb-1">
                  Goal
                </p>
                <p className="text-2xl font-bold text-emerald-400">
                  {goalRating.toFixed(1)}
                </p>
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-zinc-900/50 rounded-xl p-3 text-center min-w-[80px]">
              <p className="text-2xl font-bold text-white">{totalReviews}</p>
              <p className="text-zinc-500 text-[10px]">Total Reviews</p>
            </div>
            <div className="bg-zinc-900/50 rounded-xl p-3 text-center min-w-[80px]">
              <p className="text-2xl font-bold text-emerald-400">
                {replyRate}%
              </p>
              <p className="text-zinc-500 text-[10px]">Reply Rate</p>
            </div>
            <div className="bg-zinc-900/50 rounded-xl p-3 text-center min-w-[80px]">
              <p
                className={cn(
                  "text-2xl font-bold",
                  pendingCount > 0 ? "text-red-400" : "text-emerald-400",
                )}
              >
                {pendingCount}
              </p>
              <p className="text-zinc-500 text-[10px]">Needs Reply</p>
            </div>
          </div>
        </div>

        {/* Recovery Progress Bar */}
        {!isAboveAverage && (
          <div className="bg-zinc-900/50 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-white font-medium text-sm">
                Recovery Progress
              </h3>
              <span className="text-emerald-400 text-xs font-medium">
                {pendingCount > 0
                  ? `${pendingCount} action${pendingCount > 1 ? "s" : ""} available`
                  : "All caught up!"}
              </span>
            </div>

            {/* Progress Track */}
            <div className="relative h-2.5 bg-zinc-800 rounded-full mb-3 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-1000"
                style={{
                  width: `${((currentRating - 1) / (goalRating - 1)) * 100}%`,
                }}
              />

              {/* Milestone markers */}
              <div className="absolute inset-0 flex items-center justify-between px-1">
                {milestones.map((m, i) => (
                  <div
                    key={i}
                    className={cn(
                      "w-2 h-2 rounded-full border-2 border-zinc-900",
                      m.reached ? "bg-amber-400" : "bg-zinc-600",
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Milestones Labels */}
            <div className="flex justify-between text-[9px]">
              <span className="text-amber-400">
                {currentRating.toFixed(1)} ✓
              </span>
              <span className="text-zinc-500">
                {Math.min(currentRating + 0.2, goalRating).toFixed(1)}
              </span>
              <span className="text-zinc-500">
                {Math.min(currentRating + 0.4, goalRating).toFixed(1)}
              </span>
              <span className="text-zinc-500">{goalRating.toFixed(1)} 🎯</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
