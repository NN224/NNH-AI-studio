"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { logError } from "@/lib/logger";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function LocationsError({
  error,
  reset,
}: ErrorProps): React.ReactElement {
  useEffect(() => {
    logError("Locations error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex max-w-md flex-col items-center text-center"
      >
        {/* Icon */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-red-500/20 blur-xl" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-red-500/20 bg-zinc-900/80">
            <AlertTriangle className="h-10 w-10 text-red-500" />
          </div>
        </div>

        <h2 className="mb-2 text-xl font-semibold text-white">
          Something went wrong
        </h2>
        <p className="mb-6 text-sm text-zinc-400">
          {(error.message ?? "").trim() !== ""
            ? error.message
            : "Failed to load locations. Please try again."}
        </p>

        <div className="flex gap-3">
          <Button
            onClick={reset}
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
          <Button
            variant="outline"
            className="gap-2 border-white/10 text-zinc-300 hover:bg-white/5"
            asChild
          >
            <Link href="/dashboard">
              <Home className="h-4 w-4" />
              Dashboard
            </Link>
          </Button>
        </div>

        {(error.digest ?? "").trim() !== "" && (
          <p className="mt-4 text-xs text-zinc-600">Error ID: {error.digest}</p>
        )}
      </motion.div>
    </div>
  );
}
