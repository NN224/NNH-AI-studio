"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const logos = [
  { name: "Google", width: 100 },
  { name: "Yelp", width: 80 },
  { name: "TripAdvisor", width: 120 },
  { name: "Facebook", width: 110 },
  { name: "Apple Maps", width: 100 },
  { name: "Booking.com", width: 130 },
];

// Duplicate for seamless scroll
const allLogos = [...logos, ...logos];

export function LogoTicker() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <section className="relative overflow-hidden border-y border-white/5 bg-black/50 py-12 backdrop-blur-xl">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-transparent to-black" />

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-8 text-center text-sm font-medium uppercase tracking-wider text-zinc-500"
        >
          Trusted by leading businesses managing reviews on
        </motion.p>

        {/* Scrolling container */}
        <div className="relative">
          {/* Fade edges */}
          <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-24 bg-gradient-to-r from-black to-transparent" />
          <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-24 bg-gradient-to-l from-black to-transparent" />

          {/* Logo strip */}
          <div className="overflow-hidden">
            {isClient && (
              <motion.div
                className="flex items-center gap-16"
                animate={{
                  x: [0, -50 * logos.length],
                }}
                transition={{
                  x: {
                    repeat: Infinity,
                    repeatType: "loop",
                    duration: 20,
                    ease: "linear",
                  },
                }}
              >
                {allLogos.map((logo, index) => (
                  <div
                    key={`${logo.name}-${index}`}
                    className="flex h-12 flex-shrink-0 items-center justify-center"
                    style={{ minWidth: logo.width }}
                  >
                    <span className="whitespace-nowrap text-xl font-semibold text-zinc-600 transition-colors hover:text-zinc-400">
                      {logo.name}
                    </span>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
