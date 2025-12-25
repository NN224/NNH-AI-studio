"use client";

import { motion } from "framer-motion";
import {
  Zap,
  MessageSquareText,
  BarChart3,
  RefreshCw,
  Globe,
  Shield,
} from "lucide-react";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
  className?: string;
}

function FeatureCard({
  icon,
  title,
  description,
  gradient,
  className = "",
}: FeatureCardProps) {
  return (
    <motion.div
      variants={fadeInUp}
      whileHover={{ scale: 1.02, y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-xl transition-all duration-300 hover:border-white/20 hover:shadow-[0_0_40px_rgba(255,107,0,0.1)] ${className}`}
    >
      {/* Gradient glow on hover */}
      <div
        className={`absolute -inset-px rounded-2xl bg-gradient-to-r ${gradient} opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-20`}
      />

      {/* Icon */}
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} p-0.5`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-zinc-900">
          <div className="text-white">{icon}</div>
        </div>
      </div>

      {/* Content */}
      <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm leading-relaxed text-zinc-400">{description}</p>
    </motion.div>
  );
}

const features = [
  {
    icon: <Zap className="h-5 w-5" />,
    title: "AI-Powered Replies",
    description:
      "Generate context-aware, brand-consistent responses to customer reviews in seconds using advanced AI models.",
    gradient: "from-primary to-accent",
  },
  {
    icon: <RefreshCw className="h-5 w-5" />,
    title: "Multi-Location Sync",
    description:
      "Manage hundreds of locations from a single dashboard. Sync reviews, posts, and insights across all your business profiles.",
    gradient: "from-blue-500 to-cyan-400",
  },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    title: "Real-Time Analytics",
    description:
      "Track review sentiment, response rates, and performance metrics with beautiful, actionable dashboards.",
    gradient: "from-purple-500 to-pink-500",
  },
  {
    icon: <MessageSquareText className="h-5 w-5" />,
    title: "Smart Templates",
    description:
      "Create and manage response templates that maintain your brand voice while personalizing each reply.",
    gradient: "from-green-500 to-emerald-400",
  },
  {
    icon: <Globe className="h-5 w-5" />,
    title: "Multi-Language Support",
    description:
      "Respond to reviews in 20+ languages with automatic translation and localized AI suggestions.",
    gradient: "from-amber-500 to-orange-500",
  },
  {
    icon: <Shield className="h-5 w-5" />,
    title: "Enterprise Security",
    description:
      "SOC 2 compliant with role-based access control, audit logs, and encrypted data storage.",
    gradient: "from-rose-500 to-red-500",
  },
];

export function BentoFeatures() {
  return (
    <section className="relative overflow-hidden bg-black py-24 md:py-32">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-0 top-1/4 h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle,rgba(255,107,0,0.08)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute bottom-1/4 right-0 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.06)_0%,transparent_70%)] blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Features
          </div>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white md:text-4xl lg:text-5xl">
            Everything you need to{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              dominate local search
            </span>
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-zinc-400">
            Powerful tools designed for agencies and enterprises to manage,
            respond, and grow their local presence at scale.
          </p>
        </motion.div>

        {/* Bento Grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {/* Large feature card */}
          <motion.div
            variants={fadeInUp}
            whileHover={{ scale: 1.01 }}
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/50 p-8 backdrop-blur-xl transition-all duration-300 hover:border-white/20 md:col-span-2 lg:col-span-2"
          >
            <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-primary/20 to-blue-500/20 opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-30" />

            <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
              <div className="flex-1">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent">
                  <Zap className="h-7 w-7 text-white" />
                </div>
                <h3 className="mb-3 text-2xl font-bold text-white">
                  AI-Powered Review Management
                </h3>
                <p className="max-w-md text-zinc-400">
                  Our AI analyzes review sentiment, generates personalized
                  responses, and learns from your brand voice to deliver
                  consistent, professional replies across all locations.
                </p>
              </div>

              {/* Mini preview */}
              <div className="w-full flex-shrink-0 md:w-64">
                <div className="rounded-xl border border-white/10 bg-zinc-800/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-zinc-700" />
                    <div>
                      <div className="h-3 w-20 rounded bg-zinc-700" />
                      <div className="mt-1 flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div
                            key={i}
                            className="h-2 w-2 rounded-full bg-amber-500"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mb-3 space-y-1.5">
                    <div className="h-2 w-full rounded bg-zinc-700" />
                    <div className="h-2 w-3/4 rounded bg-zinc-700" />
                  </div>
                  <div className="rounded-lg bg-primary/10 p-2 text-[10px] text-primary">
                    ✨ AI Response Generated
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Regular feature cards */}
          {features.slice(1).map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
