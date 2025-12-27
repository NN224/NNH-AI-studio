"use client";

import { motion } from "framer-motion";

const brands = [
  { name: "Carrefour", style: "font-bold tracking-tight" },
  { name: "Chalhoub", style: "font-semibold" },
  { name: "Majid Al Futtaim", style: "font-medium tracking-wide" },
  { name: "Emaar", style: "font-bold italic" },
  { name: "Al Tayer", style: "font-semibold tracking-tight" },
  { name: "Landmark", style: "font-bold" },
];

export function TrustBar() {
  return (
    <section className="py-16 border-y border-zinc-900">
      <div className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <p className="text-xs text-zinc-600 uppercase tracking-widest mb-8">
            Trusted by local businesses across the UAE
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
            {brands.map((brand) => (
              <span
                key={brand.name}
                className={`text-lg text-zinc-600 ${brand.style} opacity-60 hover:opacity-100 transition-opacity cursor-default`}
              >
                {brand.name}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
