import React, { Suspense } from "react";
import { OnboardingClient } from "./onboarding-client";

// Loading skeleton matching the onboarding layout
function OnboardingLoading(): React.JSX.Element {
  return (
    <div className="min-h-dvh bg-background">
      <div className="h-16 border-b border-border" />
      <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
        <div className="flex flex-col justify-center p-6 py-10 lg:p-16">
          <div className="mx-auto w-full max-w-md space-y-6 lg:mx-0">
            <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl border border-border bg-muted/40"
                />
              ))}
            </div>
          </div>
        </div>
        <div className="hidden border-s border-border p-16 lg:block">
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-5 animate-pulse rounded-md bg-muted/60"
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
