"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Shield,
  Zap,
  BarChart3,
  Lock,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTranslations } from "next-intl";

interface ConnectGoogleStepProps {
  onConnect: () => Promise<void>;
  isConnecting: boolean;
  onBack?: () => void;
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 300,
      damping: 24,
    },
  },
};

export function ConnectGoogleStep({
  onConnect,
  isConnecting,
  onBack,
}: ConnectGoogleStepProps): React.ReactElement {
  const t = useTranslations("onboarding");

  const features = [
    {
      icon: Zap,
      titleKey: "feature_sync_title",
      descKey: "feature_sync_desc",
    },
    {
      icon: BarChart3,
      titleKey: "feature_ai_title",
      descKey: "feature_ai_desc",
    },
    {
      icon: Shield,
      titleKey: "feature_security_title",
      descKey: "feature_security_desc",
    },
  ];

  const securityBadges = [
    { icon: Lock, text: t("badge_encrypted") || "Encrypted" },
    { icon: RefreshCw, text: t("badge_revocable") || "Revocable" },
    { icon: CheckCircle2, text: t("badge_oauth") || "OAuth 2.0" },
  ];

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-8"
    >
      {/* Features Grid */}
      <motion.div variants={itemVariants} className="space-y-3">
        {features.map((feature, i) => {
          const Icon = feature.icon;
          return (
            <motion.div key={i} variants={itemVariants} className="group">
              <Card
                size="compact"
                className="transition-colors hover:border-ui-4"
              >
                <div className="flex items-start gap-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
                    <Icon
                      className="size-5 text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="mb-0.5 text-sm font-semibold text-foreground">
                      {t(feature.titleKey) || feature.titleKey}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {t(feature.descKey) || feature.descKey}
                    </p>
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Connect Button */}
      <motion.div variants={itemVariants} className="space-y-4">
        <div>
          <Button
            onClick={() => void onConnect()}
            isLoading={isConnecting}
            loadingText={t("connecting")}
            size="lg"
            className="w-full"
          >
            <GoogleIcon />
            <span className="mx-2">{t("connect_with_google")}</span>
            <ArrowRight className="size-5 rtl:rotate-180" />
          </Button>
        </div>

        {/* Back button */}
        {onBack !== undefined && (
          <Button
            onClick={onBack}
            variant="ghost"
            className="w-full text-muted-foreground hover:text-foreground"
          >
            {t("back") || "Back"}
          </Button>
        )}
      </motion.div>

      {/* Security Badges */}
      <motion.div
        variants={itemVariants}
        className="flex items-center justify-center gap-4 pt-2"
      >
        {securityBadges.map((badge, i) => {
          const Icon = badge.icon;
          return (
            <React.Fragment key={i}>
              {i > 0 && <div className="h-3 w-px bg-border" />}
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{badge.text}</span>
              </div>
            </React.Fragment>
          );
        })}
      </motion.div>
    </motion.div>
  );
}

// Google Connect Heading
export function ConnectGoogleHeading(): React.ReactElement {
  const t = useTranslations("onboarding");

  return (
    <motion.div
      key="step2-heading"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="mb-6"
    >
      <h1 className="mb-3 text-3xl font-bold tracking-tight text-foreground lg:text-4xl">
        {t("title")}
      </h1>
      <p className="text-lg text-muted-foreground">{t("subtitle")}</p>
    </motion.div>
  );
}

// Google Icon Component
function GoogleIcon(): React.ReactElement {
  return (
    <span aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-6" fill="none">
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          fill="#EA4335"
        />
      </svg>
    </span>
  );
}
