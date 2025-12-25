"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.1,
    },
  },
};

const floatAnimation = {
  initial: { y: 0, rotateX: 0, rotateY: 0 },
  animate: {
    y: [-10, 10, -10],
    rotateX: [0, 2, 0],
    rotateY: [0, -2, 0],
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: "easeInOut" as const,
    },
  },
};

export function HeroSection() {
  return (
    <section className="relative min-h-screen overflow-hidden bg-black">
      {/* Radial gradient glow effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,107,0,0.15)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute right-1/4 top-1/3 h-[500px] w-[500px] translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.1)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,107,0,0.08)_0%,transparent_70%)] blur-3xl" />
      </div>

      {/* Subtle grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                           linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "64px 64px",
        }}
      />

      {/* Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-50"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent">
              <span className="text-lg font-bold text-white">N</span>
            </div>
            <span className="text-xl font-semibold text-white">NNH Studio</span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <Link
              href="#features"
              className="text-sm text-zinc-400 transition-colors hover:text-white"
            >
              Features
            </Link>
            <Link
              href="#pricing"
              className="text-sm text-zinc-400 transition-colors hover:text-white"
            >
              Pricing
            </Link>
            <Link
              href="#about"
              className="text-sm text-zinc-400 transition-colors hover:text-white"
            >
              About
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              className="text-zinc-400 hover:text-white"
              asChild
            >
              <Link href="/login">Sign In</Link>
            </Button>
            <Button
              className="group relative overflow-hidden bg-primary px-5 text-white shadow-[0_0_20px_rgba(255,107,0,0.3)] transition-all hover:bg-primary/90 hover:shadow-[0_0_30px_rgba(255,107,0,0.5)]"
              asChild
            >
              <Link href="/login">
                Get Started
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        </div>
      </motion.nav>

      {/* Hero Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-16 md:pt-24">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center text-center"
        >
          {/* Badge */}
          <motion.div
            variants={fadeInUp}
            className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-sm"
          >
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm text-zinc-300">
              AI-Powered Review Management
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            variants={fadeInUp}
            className="max-w-4xl text-5xl font-bold tracking-tight text-white md:text-6xl lg:text-7xl"
          >
            Master Your{" "}
            <span className="bg-gradient-to-r from-primary via-accent to-[#ffd700] bg-clip-text text-transparent">
              Local Presence
            </span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            variants={fadeInUp}
            className="mt-6 max-w-2xl text-lg text-zinc-400 md:text-xl"
          >
            Streamline your Google Business Profile management with AI-powered
            review responses, multi-location sync, and real-time analytics.
            Built for agencies and enterprises.
          </motion.p>

          {/* CTAs */}
          <motion.div
            variants={fadeInUp}
            className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
          >
            <Button
              size="lg"
              className="group relative h-12 overflow-hidden bg-primary px-8 text-base font-medium text-white shadow-[0_0_30px_rgba(255,107,0,0.4)] transition-all hover:bg-primary/90 hover:shadow-[0_0_40px_rgba(255,107,0,0.6)]"
              asChild
            >
              <Link href="/login">
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="lg"
              className="group h-12 border border-white/10 bg-white/5 px-8 text-base font-medium text-white backdrop-blur-sm transition-all hover:border-white/20 hover:bg-white/10"
            >
              <Play className="mr-2 h-4 w-4 transition-transform group-hover:scale-110" />
              Watch Demo
            </Button>
          </motion.div>

          {/* Stats */}
          <motion.div
            variants={fadeInUp}
            className="mt-16 grid grid-cols-2 gap-8 md:grid-cols-4"
          >
            {[
              { value: "10K+", label: "Reviews Managed" },
              { value: "500+", label: "Active Locations" },
              { value: "99.9%", label: "Uptime" },
              { value: "<2min", label: "Avg Response Time" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-bold text-white md:text-4xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-sm text-zinc-500">{stat.label}</div>
              </div>
            ))}
          </motion.div>

          {/* Dashboard Preview */}
          <motion.div
            variants={fadeInUp}
            className="relative mt-20 w-full max-w-5xl"
          >
            {/* Glow behind dashboard */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-primary/20 via-transparent to-blue-500/20 blur-3xl" />

            {/* Dashboard frame */}
            <motion.div
              variants={floatAnimation}
              initial="initial"
              animate="animate"
              className="relative"
              style={{ perspective: "1200px" }}
            >
              <div
                className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/80 shadow-2xl backdrop-blur-xl"
                style={{
                  transform: "rotateX(5deg) rotateY(-2deg)",
                  transformStyle: "preserve-3d",
                }}
              >
                {/* Browser chrome */}
                <div className="flex items-center gap-2 border-b border-white/10 bg-zinc-900/90 px-4 py-3">
                  <div className="flex gap-2">
                    <div className="h-3 w-3 rounded-full bg-zinc-700" />
                    <div className="h-3 w-3 rounded-full bg-zinc-700" />
                    <div className="h-3 w-3 rounded-full bg-zinc-700" />
                  </div>
                  <div className="mx-auto flex items-center gap-2 rounded-md bg-zinc-800 px-4 py-1.5">
                    <div className="h-3 w-3 rounded-full bg-green-500" />
                    <span className="text-xs text-zinc-400">
                      app.nnh.studio/dashboard
                    </span>
                  </div>
                </div>

                {/* Dashboard preview placeholder */}
                <div className="relative aspect-[16/9] bg-gradient-to-br from-zinc-900 to-zinc-950">
                  {/* Placeholder UI elements */}
                  <div className="absolute inset-0 p-6">
                    <div className="grid h-full grid-cols-4 gap-4">
                      {/* Sidebar */}
                      <div className="col-span-1 space-y-3 rounded-xl bg-zinc-800/50 p-4">
                        <div className="h-8 w-24 rounded-lg bg-zinc-700/50" />
                        <div className="space-y-2">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className={`h-6 rounded-md ${i === 1 ? "bg-primary/30" : "bg-zinc-700/30"}`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Main content */}
                      <div className="col-span-3 space-y-4">
                        {/* Stats row */}
                        <div className="grid grid-cols-3 gap-4">
                          {[1, 2, 3].map((i) => (
                            <div
                              key={i}
                              className="rounded-xl bg-zinc-800/50 p-4"
                            >
                              <div className="mb-2 h-3 w-16 rounded bg-zinc-700/50" />
                              <div className="h-6 w-12 rounded bg-primary/30" />
                            </div>
                          ))}
                        </div>

                        {/* Chart area */}
                        <div className="flex-1 rounded-xl bg-zinc-800/50 p-4">
                          <div className="mb-4 h-4 w-32 rounded bg-zinc-700/50" />
                          <div className="flex h-32 items-end gap-2">
                            {[40, 65, 45, 80, 55, 70, 90, 60, 75, 85].map(
                              (h, i) => (
                                <div
                                  key={i}
                                  className="flex-1 rounded-t bg-gradient-to-t from-primary/60 to-primary/20"
                                  style={{ height: `${h}%` }}
                                />
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom gradient fade */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent" />
    </section>
  );
}
