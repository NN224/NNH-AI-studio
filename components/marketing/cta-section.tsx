"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export function CTASection() {
  return (
    <section className="max-w-4xl mx-auto px-6 py-20 text-center relative z-10">
      <div className="absolute inset-0 bg-primary/5 blur-[100px] rounded-full z-0" />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="relative z-10"
      >
        <h2 className="text-3xl font-semibold text-white tracking-tight mb-6">
          Ready to scale your local presence?
        </h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/signup"
            className="h-10 px-8 rounded-full bg-white text-black hover:bg-zinc-200 text-sm font-medium transition-colors inline-flex items-center justify-center"
          >
            Get Started Now
          </Link>
          <Link
            href="#contact"
            className="h-10 px-8 rounded-full bg-black border border-zinc-800 text-white hover:bg-zinc-900 text-sm font-medium transition-colors inline-flex items-center justify-center"
          >
            Contact Sales
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
