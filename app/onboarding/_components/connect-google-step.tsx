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
      color: "text-yellow-500",
      bgColor: "bg-yellow-500/10",
    },
    {
      icon: BarChart3,
      titleKey: "feature_ai_title",
      descKey: "feature_ai_desc",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
    },
    {
      icon: Shield,
      titleKey: "feature_security_title",
      descKey: "feature_security_desc",
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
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
            <motion.div
              key={i}
              variants={itemVariants}
              whileHover={{ x: 4 }}
              className="group"
            >
              <Card
                size="compact"
                className="p-4 hover:border-ui-4 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-10 h-10 rounded-lg ${feature.bgColor} flex items-center justify-center flex-shrink-0`}
                  >
                    <Icon className={`w-5 h-5 ${feature.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-ui-12 text-sm mb-0.5">
                      {t(feature.titleKey) || feature.titleKey}
                    </h4>
                    <p className="text-xs text-ui-6">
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
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="relative"
        >
          {/* Animated glow behind button */}
          <motion.div
            animate={{
              boxShadow: [
                "0 0 20px rgba(255,255,255,0.1)",
                "0 0 40px rgba(255,255,255,0.2)",
                "0 0 20px rgba(255,255,255,0.1)",
              ],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute inset-0 rounded-xl"
          />

          <Button
            onClick={() => void onConnect()}
            isLoading={isConnecting}
            loadingText={t("connecting")}
            size="lg"
            className="relative w-full bg-ui-12 hover:bg-ui-10 text-black font-semibold h-14 text-base shadow-xl shadow-ui-12/10"
          >
            <GoogleIcon />
            <span className="mx-2">{t("connect_with_google")}</span>
            <ArrowRight className="w-5 h-5" />
          </Button>
        </motion.div>

        {/* Back button */}
        {onBack !== undefined && (
          <Button
            onClick={onBack}
            variant="ghost"
            className="w-full text-ui-6 hover:text-ui-12"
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
              {i > 0 && <div className="h-3 w-px bg-ui-3" />}
              <div className="flex items-center gap-1.5 text-xs text-ui-5">
                <Icon className="w-3.5 h-3.5" />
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
      {/* Step indicator */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-ui-2 border border-ui-3 rounded-full text-xs text-ui-6 mb-4"
      >
        <span className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center font-semibold">
          2
        </span>
        <span>{t("step2_indicator") || "Step 2 of 2"}</span>
      </motion.div>

      <h1 className="text-3xl lg:text-4xl font-bold text-ui-12 tracking-tight mb-3">
        {t("title")}
      </h1>
      <p className="text-ui-7 text-lg">{t("subtitle")}</p>
    </motion.div>
  );
}

// Google Icon Component (enhanced)
function GoogleIcon(): React.ReactElement {
  return (
    <motion.div
      animate={{ rotate: [0, 5, -5, 0] }}
      transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
    >
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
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
    </motion.div>
  );
}
