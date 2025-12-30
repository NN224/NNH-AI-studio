"use client";

import { motion } from "framer-motion";
import { MapPinOff, ExternalLink, LogOut, Settings, Plug, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";

interface EmptyLocationsStateProps {
  hasGoogleAccount: boolean;
  onDisconnect?: () => void;
  onContactSupport?: () => void;
  onContinue?: () => void; // Continue to dashboard anyway
  showContinueOption?: boolean; // Show "Continue to Dashboard" button (for onboarding)
}

export function EmptyLocationsState({
  hasGoogleAccount,
  onDisconnect,
  onContactSupport,
  onContinue,
  showContinueOption = false,
}: EmptyLocationsStateProps) {
  // State: No Google Account Connected
  if (!hasGoogleAccount) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="mx-auto w-full max-w-md"
      >
        <Card className="border-border/50 bg-card/50 shadow-sm backdrop-blur-sm">
          <CardHeader className="pb-4 text-center">
            {/* Icon */}
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted/50">
              <Plug className="h-8 w-8 text-muted-foreground" />
            </div>

            <CardTitle className="text-xl font-semibold tracking-tight">
              Connect Google Business
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Connect your Google Business Profile to import and manage all your
              locations in one place. Get AI-powered insights and respond to
              reviews effortlessly.
            </CardDescription>
          </CardHeader>

          <CardFooter className="flex-col gap-3 pt-2">
            <Button className="w-full" size="lg" asChild>
              <Link href="/dashboard/settings?tab=integrations">
                <Settings className="mr-2 h-4 w-4" />
                Go to Settings
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    );
  }

  // State: Google Account Connected but No Verified Locations
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="mx-auto w-full max-w-md"
    >
      <Card className="border-border/50 bg-card/50 shadow-sm backdrop-blur-sm">
        <CardHeader className="pb-4 text-center">
          {/* Icon */}
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary/20">
            <MapPinOff className="h-8 w-8 text-muted-foreground" />
          </div>

          <CardTitle className="text-xl font-semibold tracking-tight">
            No Verified Business Found
          </CardTitle>
          <CardDescription className="text-center text-sm text-muted-foreground">
            We successfully connected to your Google Account, but we
            couldn&apos;t find any verified business profiles. This usually
            happens if your profile is pending verification.
          </CardDescription>
        </CardHeader>

        <CardContent className="pb-4">
          <div className="flex flex-col gap-3">
            {/* Primary Action */}
            <Button className="w-full" size="lg" asChild>
              <a
                href="https://business.google.com/create"
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Create New Profile on Google
              </a>
            </Button>

            {/* Secondary Action */}
            <Button
              variant="outline"
              className="w-full"
              size="lg"
              onClick={onDisconnect}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Connect Different Account
            </Button>
          </div>
        </CardContent>

        <CardFooter className="flex-col gap-3 border-t border-border/50 pt-4">
          {/* Continue to Dashboard (only shown in onboarding) */}
          {showContinueOption && onContinue && (
            <Button
              variant="ghost"
              className="w-full text-muted-foreground hover:text-foreground"
              onClick={onContinue}
            >
              Continue to Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}

          {/* Support Link */}
          <button
            onClick={onContactSupport}
            className="text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Contact Support
          </button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
