"use client";

import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { VenueCheck } from "./venue-check";
import { PhoneScene } from "./phone-scene";
import { Button } from "@/components/ui/button";

export function HeroV2(): React.JSX.Element {
  const t = useTranslations("landing_v2.hero");

  return (
    <section className="relative w-full min-h-[90vh] bg-ui-1 text-ui-8 flex items-center justify-center px-6 lg:px-12 py-20 lg:py-28 overflow-hidden z-10">
      {/* Subtle top vignette */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ui-1 via-ui-1/80 to-transparent z-10"
        aria-hidden="true"
      />

      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center relative z-20">
        {/* Start side */}
        <div className="lg:col-span-6 flex flex-col items-start gap-6 text-start">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ui-12/[0.04] ring-1 ring-ui-12/10 text-xs font-medium text-ui-8">
            <span className="h-2 w-2 rounded-full bg-ui-6" />
            <span>{t("badge")}</span>
          </div>

          {/* H1 Headline */}
          <h1 className="text-5xl md:text-6xl xl:text-[4rem] font-semibold tracking-tight text-ui-12 leading-[1.02]">
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0 }}
              className="block"
            >
              {t("title_line1")}
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="block"
            >
              {t("title_line2")}
            </motion.span>
          </h1>

          {/* Subline */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="max-w-md text-lg text-ui-7 font-normal leading-relaxed"
          >
            {t("description")}
          </motion.p>

          {/* Live Venue Check */}
          <div className="w-full pt-1">
            <VenueCheck />
          </div>

          {/* Action links */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="flex flex-wrap items-center gap-4 pt-1"
          >
            <Button asChild variant="outline" size="lg" className="rounded-xl">
              <Link href="/signup">{t("start_free")}</Link>
            </Button>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-ui-7 hover:text-ui-12 transition-colors"
            >
              {t("see_pricing")}
            </Link>
          </motion.div>
        </div>

        {/* End side */}
        <div className="lg:col-span-6 w-full flex items-center justify-center relative">
          <PhoneScene />
        </div>
      </div>
    </section>
  );
}
