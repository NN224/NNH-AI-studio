"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Zap, Shield, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      color: "text-yellow-500",
      bgColor: "bg-yellow-500/10",
    },
    {
      icon: Sparkles,
      titleKey: "welcome_feature_2_title",
      descKey: "welcome_feature_2_desc",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
    },
    {
      icon: Shield,
      titleKey: "welcome_feature_3_title",
      descKey: "welcome_feature_3_desc",
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="main"
      aria-labelledby="welcome-title"
      className="min-h-screen bg-black flex flex-col items-center justify-center p-8 relative overflow-hidden"
    >
      {/* Animated background gradients */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-1/4 -left-20 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[150px]"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.1, 0.15, 0.1],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute bottom-1/4 -right-20 w-[500px] h-[500px] bg-purple-500/20 rounded-full blur-[150px]"
        />
      </div>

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
            <div className="absolute inset-0 bg-primary/30 rounded-full blur-xl animate-pulse" />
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
            className="text-4xl lg:text-5xl font-bold text-white mb-4 tracking-tight"
          >
            {t("welcome_title") || "Welcome to NNH AI Studio"}
          </h1>
          <p className="text-lg lg:text-xl text-zinc-400 mb-12 max-w-lg mx-auto">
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
                className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5 text-left hover:border-zinc-700 transition-colors"
              >
                <div
                  className={`w-10 h-10 rounded-lg ${feature.bgColor} flex items-center justify-center mb-3`}
                >
                  <Icon className={`w-5 h-5 ${feature.color}`} />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1">
                  {t(feature.titleKey) || feature.titleKey}
                </h3>
                <p className="text-xs text-zinc-500">
                  {t(feature.descKey) || feature.descKey}
                </p>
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
            className="bg-white hover:bg-zinc-100 text-black font-semibold px-10 h-14 text-lg shadow-xl shadow-white/10 hover:shadow-white/20 transition-all"
          >
            {t("welcome_get_started") || "Get Started"}
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>

        {/* Trust badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="mt-10 flex items-center justify-center gap-6 text-zinc-600 text-sm"
        >
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4" />
            <span>{t("welcome_badge_secure") || "Secure"}</span>
          </div>
          <div className="h-4 w-px bg-zinc-800" />
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>{t("welcome_badge_fast") || "Fast Setup"}</span>
          </div>
          <div className="h-4 w-px bg-zinc-800" />
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4" />
            <span>{t("welcome_badge_free") || "Free Trial"}</span>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// Welcome Heading for the left panel variation
export function WelcomeHeading(): React.ReactElement {
  const t = useTranslations("onboarding");

  return (
    <motion.div
      key="welcome-heading"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
    >
      <h1 className="text-3xl lg:text-4xl font-semibold text-white tracking-tight mb-4">
        {t("welcome_title") || "Welcome to NNH AI Studio"}
      </h1>
      <p className="text-zinc-400 text-lg mb-8">
        {t("welcome_subtitle") ||
          "Let's set up your AI-powered business assistant."}
      </p>
    </motion.div>
  );
}
