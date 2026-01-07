"use client";

import { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";
import { SentryToolbar } from "@/components/sentry-toolbar";

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  // Create QueryClient once using useState to ensure stability across renders
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            gcTime: 10 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: process.env.NODE_ENV === "production",
          },
        },
      }),
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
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
                cancelButton:
                  "bg-muted text-muted-foreground hover:bg-muted/80",
              },
            }}
          />
          {/* Sentry Toolbar - Only visible to owner in dev */}
          <SentryToolbar />
        </TooltipProvider>
      </ThemeProvider>

      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools
          initialIsOpen={false}
          buttonPosition="bottom-left"
        />
      )}
    </QueryClientProvider>
  );
}
