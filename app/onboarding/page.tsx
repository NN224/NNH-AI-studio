import React, { Suspense } from "react";
import { OnboardingClient } from "./onboarding-client";

// Loading skeleton matching the onboarding layout
function OnboardingLoading(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-black flex">
      {/* Left Panel Skeleton */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center p-8 lg:p-16 relative">
        <div className="relative z-10 max-w-md mx-auto lg:mx-0 space-y-8">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-ui-3 animate-pulse" />
            <div className="h-5 w-32 bg-ui-3 rounded animate-pulse" />
          </div>

          {/* Progress Steps */}
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-ui-3 animate-pulse" />
                {i < 3 && <div className="w-16 h-0.5 bg-ui-3" />}
              </div>
            ))}
          </div>

          {/* Title */}
          <div className="space-y-3">
            <div className="h-8 w-48 bg-ui-3 rounded animate-pulse" />
            <div className="h-4 w-64 bg-ui-3/50 rounded animate-pulse" />
          </div>

          {/* Cards */}
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-ui-2/50 border border-ui-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-ui-3 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 bg-ui-3 rounded animate-pulse" />
                    <div className="h-3 w-40 bg-ui-3/50 rounded animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Terminal Skeleton (Desktop) */}
      <div className="hidden lg:flex w-1/2 bg-ui-1 border-r border-ui-3 flex-col">
        <div className="flex items-center gap-2 px-4 py-3 bg-ui-2 border-b border-ui-3">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-ui-4" />
            <div className="w-3 h-3 rounded-full bg-ui-4" />
            <div className="w-3 h-3 rounded-full bg-ui-4" />
          </div>
        </div>
        <div className="flex-1 p-4">
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-4 bg-ui-3/30 rounded animate-pulse"
                style={{ width: `${60 + i * 10}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage(): React.JSX.Element {
  return (
    <Suspense fallback={<OnboardingLoading />}>
      <OnboardingClient />
    </Suspense>
  );
}
