"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";

export function Providers({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  // Render on the server too: gating on mount used to ship an empty page to
  // crawlers. next-themes avoids its own mismatch via suppressHydrationWarning
  // on <html> in app/layout.tsx.
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider delayDuration={0}>
        {children}
        <Toaster
          position="top-center"
          richColors
          theme="system"
          closeButton
          toastOptions={{
            duration: 4000,
            classNames: {
              toast:
                "bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-border/50",
              title: "font-medium",
              description: "text-muted-foreground",
              actionButton:
                "bg-primary text-primary-foreground hover:bg-primary/90",
              cancelButton: "bg-muted text-muted-foreground hover:bg-muted/80",
            },
          }}
        />
      </TooltipProvider>
    </ThemeProvider>
  );
}
