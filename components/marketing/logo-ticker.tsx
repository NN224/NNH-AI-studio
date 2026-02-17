"use client";

import type React from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

// Integration platform logos as text (like in the original HTML)
const logos = [
  { name: "Google Business", style: "font-bold" },
  { name: "Bing Places", style: "font-semibold" },
  { name: "Yelp", style: "font-bold italic" },
  { name: "Apple Maps", style: "font-medium" },
  { name: "Facebook", style: "font-bold" },
  { name: "TripAdvisor", style: "font-semibold" },
  { name: "Foursquare", style: "font-bold" },
  { name: "Yellow Pages", style: "font-medium italic" },
];

export function LogoTicker(): React.ReactElement {
  const t = useTranslations("landing");

  return (
    <section className="relative z-10 py-16 border-y border-zinc-900 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-xs text-zinc-600 font-medium mb-8 uppercase tracking-widest text-center"
        >
          {t("logo_ticker_text")}
        </motion.p>
      </div>

      {/* Marquee Container */}
      <div className="relative">
        {/* Gradient Masks */}
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[#020202] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#020202] to-transparent z-10 pointer-events-none" />

        {/* Scrolling Track */}
        <div className="flex animate-marquee">
          {/* First set */}
          <div className="flex items-center gap-12 px-6 shrink-0">
            {logos.map((logo, i) => (
              <span
                key={`a-${i}`}
                className={`text-lg text-zinc-500 ${logo.style} whitespace-nowrap opacity-50 hover:opacity-80 transition-opacity cursor-default`}
              >
                {logo.name}
              </span>
            ))}
          </div>
          {/* Second set (duplicate for seamless loop) */}
          <div className="flex items-center gap-12 px-6 shrink-0">
            {logos.map((logo, i) => (
              <span
                key={`b-${i}`}
                className={`text-lg text-zinc-500 ${logo.style} whitespace-nowrap opacity-50 hover:opacity-80 transition-opacity cursor-default`}
              >
                {logo.name}
              </span>
            ))}
          </div>
          {/* Third set for extra smoothness */}
          <div className="flex items-center gap-12 px-6 shrink-0">
            {logos.map((logo, i) => (
              <span
                key={`c-${i}`}
                className={`text-lg text-zinc-500 ${logo.style} whitespace-nowrap opacity-50 hover:opacity-80 transition-opacity cursor-default`}
              >
                {logo.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
