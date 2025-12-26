"use client";

import { motion } from "framer-motion";
import { MapPin, Settings, Plug } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface EmptyLocationsStateProps {
  hasGoogleAccount: boolean;
}

export function EmptyLocationsState({
  hasGoogleAccount,
}: EmptyLocationsStateProps) {
  if (!hasGoogleAccount) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-zinc-900/30 px-8 py-16 text-center backdrop-blur-sm"
      >
        {/* Icon with glow */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-zinc-900/80">
            <Plug className="h-10 w-10 text-zinc-500" />
          </div>
        </div>

        <h3 className="mb-2 text-xl font-semibold text-white">
          Connect Google Business
        </h3>
        <p className="mb-8 max-w-md text-sm leading-relaxed text-zinc-400">
          Connect your Google Business Profile to import and manage all your
          locations in one place. Get AI-powered insights and respond to reviews
          effortlessly.
        </p>

        <Button
          size="lg"
          className="group h-12 bg-primary px-8 text-base font-medium text-white shadow-[0_0_20px_rgba(255,107,0,0.3)] transition-all hover:bg-primary/90 hover:shadow-[0_0_30px_rgba(255,107,0,0.5)]"
          asChild
        >
          <Link href="/dashboard/settings?tab=integrations">
            <Settings className="mr-2 h-5 w-5" />
            Go to Settings
          </Link>
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-zinc-900/30 px-8 py-16 text-center backdrop-blur-sm"
    >
      {/* Icon */}
      <div className="relative mb-6">
        <div className="absolute inset-0 rounded-full bg-primary/10 blur-xl" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-zinc-900/80">
          <MapPin className="h-10 w-10 text-zinc-500" />
        </div>
      </div>

      <h3 className="mb-2 text-xl font-semibold text-white">
        No Locations Found
      </h3>
      <p className="mb-6 max-w-md text-sm leading-relaxed text-zinc-400">
        Your Google Business account is connected but no locations were found.
        Use the sync button in the header (top-right corner) to import your
        locations from Google Business Profile.
      </p>

      <p className="text-xs text-zinc-600">
        Make sure you have at least one verified location in your Google
        Business Profile.
      </p>
    </motion.div>
  );
}
