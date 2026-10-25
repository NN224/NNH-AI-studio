"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Zap, Shield, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTranslations } from "next-intl";

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export function WelcomeScreen({
  onGetStarted,
}: WelcomeScreenProps): React.ReactElement {
  const t = useTranslations("onboarding");

  const features = [
    {
      icon: Zap,
      titleKey: "welcome_feature_1_title",
      descKey: "welcome_feature_1_desc",
      color: "text-ui-12",
      bgColor: "bg-ui-3",
    },
    {
      icon: Sparkles,
      titleKey: "welcome_feature_2_title",
      descKey: "welcome_feature_2_desc",
      color: "text-ui-12",
      bgColor: "bg-ui-3",
    },
    {
      icon: Shield,
      titleKey: "welcome_feature_3_title",
      descKey: "welcome_feature_3_desc",
      color: "text-ui-12",
      bgColor: "bg-ui-3",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="main"
      aria-labelledby="welcome-title"
      className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden"
    >
      {/* Content */}
      <div className="relative z-10 max-w-2xl mx-auto text-center">
        {/* Logo with animation */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="mb-8"
        >
          <div className="relative inline-block">
            <Image
              src="/nnh-logo.png"
              alt="NNH AI Studio"
              width={80}
              height={80}
              className="relative w-20 h-20"
            />
          </div>
        </motion.div>

        {/* Welcome text */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <h1
            id="welcome-title"
            className="text-4xl lg:text-5xl font-bold text-ui-12 mb-4 tracking-tight"
          >
            {t("welcome_title") || "Welcome to NNH AI Studio"}
          </h1>
          <p className="text-lg lg:text-xl text-ui-7 mb-12 max-w-lg mx-auto">
            {t("welcome_subtitle") ||
              "Your AI-powered assistant for managing Google Business Profile reviews and more."}
          </p>
        </motion.div>

        {/* Features grid */}
        <motion.div
          role="list"
          aria-label="Features"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12"
        >
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={index}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.7 + index * 0.1 }}
                whileHover={{ y: -4, scale: 1.02 }}
              >
                <Card
                  size="compact"
                  className="p-5 text-left hover:border-ui-4 transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-lg ${feature.bgColor} flex items-center justify-center mb-3`}
                  >
                    <Icon className={`w-5 h-5 ${feature.color}`} />
                  </div>
                  <h3 className="font-semibold text-ui-12 text-sm mb-1">
                    {t(feature.titleKey) || feature.titleKey}
                  </h3>
                  <p className="text-xs text-ui-6">
                    {t(feature.descKey) || feature.descKey}
                  </p>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* CTA Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <Button
            onClick={onGetStarted}
            size="lg"
            className="px-10 h-14 text-lg"
          >
            {t("welcome_get_started") || "Get Started"}
            <ArrowRight className="w-5 h-5 ms-2 rtl:rotate-180" />
          </Button>
        </motion.div>

        {/* Trust badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="mt-10 flex items-center justify-center gap-6 text-ui-5 text-sm"
        >
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4" />
            <span>{t("welcome_badge_secure") || "Secure"}</span>
          </div>
          <div className="h-4 w-px bg-ui-3" />
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>{t("welcome_badge_fast") || "Fast Setup"}</span>
          </div>
          <div className="h-4 w-px bg-ui-3" />
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4" />
            <span>{t("welcome_badge_free") || "Free Trial"}</span>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
