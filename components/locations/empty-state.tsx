"use client";

import type React from "react";
import { motion } from "framer-motion";
import {
  MapPinOff,
  ExternalLink,
  LogOut,
  Settings,
  Plug,
  ArrowRight,
  Loader2,
} from "lucide-react";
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
import { useTranslations } from "next-intl";

interface EmptyLocationsStateProps {
  hasGoogleAccount: boolean;
  onDisconnect?: () => void | Promise<void>;
  onContactSupport?: () => void;
  onContinue?: () => void | Promise<void>; // Continue to dashboard anyway
  showContinueOption?: boolean; // Show "Continue to Dashboard" button (for onboarding)
  isDisconnecting?: boolean; // Show loading state for disconnect button
  isContinuing?: boolean; // Show loading state for continue button
}

export function EmptyLocationsState({
  hasGoogleAccount,
  onDisconnect,
  onContactSupport,
  onContinue,
  showContinueOption = false,
  isDisconnecting = false,
  isContinuing = false,
}: EmptyLocationsStateProps): React.JSX.Element {
  const t = useTranslations("locations");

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
              {t("empty_connect_title")}
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              {t("empty_connect_description")}
            </CardDescription>
          </CardHeader>

          <CardFooter className="flex-col gap-3 pt-2">
            <Button className="w-full" size="lg" asChild>
              <Link href="/dashboard/settings?tab=integrations">
                <Settings className="mr-2 h-4 w-4" />
                {t("empty_go_to_settings")}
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
            {t("empty_no_verified_title")}
          </CardTitle>
          <CardDescription className="text-center text-sm text-muted-foreground">
            {t("empty_no_verified_description")}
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
                {t("empty_create_profile")}
              </a>
            </Button>

            {/* Secondary Action */}
            <Button
              variant="outline"
              className="w-full"
              size="lg"
              onClick={() => void onDisconnect?.()}
              disabled={isDisconnecting}
            >
              {isDisconnecting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("disconnecting")}
                </>
              ) : (
                <>
                  <LogOut className="mr-2 h-4 w-4" />
                  {t("empty_connect_different")}
                </>
              )}
            </Button>
          </div>
        </CardContent>

        <CardFooter className="flex-col gap-3 border-t border-border/50 pt-4">
          {/* Continue to Dashboard (only shown in onboarding) */}
          {showContinueOption && onContinue && (
            <Button
              variant="ghost"
              className="w-full text-muted-foreground hover:text-foreground"
              onClick={() => void onContinue()}
              disabled={isContinuing}
            >
              {isContinuing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("continuing")}
                </>
              ) : (
                <>
                  {t("empty_continue_dashboard")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          )}

          {/* Support Link */}
          <button
            onClick={() => void onContactSupport?.()}
            className="text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            {t("empty_contact_support")}
          </button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
