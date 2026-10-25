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
import { EmptyState } from "@/components/ui/empty-state";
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
        <EmptyState
          icon={Plug}
          title={t("empty_connect_title")}
          description={t("empty_connect_description")}
          bordered
          actions={
            <Button className="w-full" size="lg" asChild>
              <Link href="/dashboard/settings?tab=connected">
                <Settings className="me-2 h-4 w-4" />
                {t("empty_go_to_settings")}
              </Link>
            </Button>
          }
        />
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
      <EmptyState
        icon={MapPinOff}
        title={t("empty_no_verified_title")}
        description={t("empty_no_verified_description")}
        bordered
        actions={
          <>
            {/* Primary Action */}
            <Button className="w-full" size="lg" asChild>
              <a
                href="https://business.google.com/create"
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="me-2 h-4 w-4" />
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
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {t("disconnecting")}
                </>
              ) : (
                <>
                  <LogOut className="me-2 h-4 w-4" />
                  {t("empty_connect_different")}
                </>
              )}
            </Button>

            {/* Continue to Dashboard (only shown in onboarding) */}
            {showContinueOption && onContinue && (
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => void onContinue()}
                disabled={isContinuing}
              >
                {isContinuing ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {t("continuing")}
                  </>
                ) : (
                  <>
                    {t("empty_continue_dashboard")}
                    <ArrowRight className="ms-2 h-4 w-4 rtl:rotate-180" />
                  </>
                )}
              </Button>
            )}

            {/* Support Link */}
            <Button
              variant="ghost"
              size="auto"
              className="underline underline-offset-4 text-muted-foreground hover:text-foreground"
              onClick={() => void onContactSupport?.()}
            >
              {t("empty_contact_support")}
            </Button>
          </>
        }
      />
    </motion.div>
  );
}
