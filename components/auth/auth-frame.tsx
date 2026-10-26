import type React from "react";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";

/**
 * Blueprint frame around a calm centred form column. The form keeps the only heading:
 * it switches between sign in and sign up, so a fixed title here would repeat or contradict it.
 */
export function AuthFrame({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SectionFrame
        grid
        className="flex min-h-screen flex-col items-center justify-center py-16 lg:py-20"
      >
        <div className="w-full max-w-md rounded-md border border-border bg-background px-6 py-8 sm:px-8">
          {children}
        </div>
      </SectionFrame>
    </main>
  );
}
