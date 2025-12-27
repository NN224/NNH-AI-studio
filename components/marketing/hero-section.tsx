"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Radar,
  PlayCircle,
  ChevronRight,
  Lock,
  BarChart2,
  MapPin,
  MessageSquare,
  Users,
  TrendingUp,
  MousePointer2,
  Trophy,
  AlertCircle,
  CheckCircle,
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
      delayChildren: 0.1,
    },
  },
};

export function HeroSection() {
  const router = useRouter();
  const [scanUrl, setScanUrl] = useState("");

  const handleScan = (e: FormEvent) => {
    e.preventDefault();
    if (scanUrl.trim()) {
      router.push(`/onboarding?url=${encodeURIComponent(scanUrl.trim())}`);
    } else {
      router.push("/signup");
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-6 text-center pt-32 pb-24 relative z-10">
      {/* Badge */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.1 }}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/50 border border-zinc-800/80 backdrop-blur-md mb-8 hover:border-zinc-700 transition-colors cursor-default">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-[11px] font-medium text-zinc-300 tracking-wide">
            NNH Intelligence v2.1 is live
          </span>
          <div className="h-3 w-[1px] bg-zinc-800 mx-1" />
          <span className="text-[11px] text-zinc-500 font-medium flex items-center gap-1">
            Read changelog <ChevronRight className="w-2.5 h-2.5" />
          </span>
        </div>
      </motion.div>

      {/* Headline */}
      <motion.h1
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.2 }}
        className="text-5xl md:text-7xl font-semibold text-white tracking-tight mb-6 leading-[1.1]"
      >
        Dominate Local Search <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-200">
          On Autopilot.
        </span>
      </motion.h1>

      <motion.p
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.3 }}
        className="text-base md:text-lg text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed font-light"
      >
        The all-in-one SEO intelligence platform. We analyze competitors, optimize
        profiles, and automate reputation management for multi-location brands.
      </motion.p>

      {/* CTA Buttons */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.4 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
      >
        <form onSubmit={handleScan} className="contents">
          <button
            type="submit"
            className="h-10 px-6 rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-all shadow-[0_0_20px_rgba(255,107,0,0.25)] hover:shadow-[0_0_35px_rgba(255,107,0,0.4)] flex items-center gap-2"
          >
            <Radar className="w-4 h-4" />
            Run Free Audit
          </button>
        </form>
        <button className="h-10 px-6 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-sm font-medium transition-all flex items-center gap-2">
          <PlayCircle className="w-4 h-4" />
          Watch Demo
        </button>
      </motion.div>

      {/* 3D Dashboard Mockup */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.5 }}
        className="perspective-3d"
      >
        <div className="rotate-3d max-w-5xl mx-auto bg-[#09090b] rounded-xl border border-zinc-800 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.7)] overflow-hidden relative group">
          {/* Window Controls */}
          <div className="flex select-none bg-zinc-900/90 h-10 border-zinc-800 border-b pr-4 pl-4 items-center justify-between">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-zinc-700/50" />
              <div className="w-3 h-3 rounded-full bg-zinc-700/50" />
              <div className="w-3 h-3 rounded-full bg-zinc-700/50" />
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-black/40 rounded border border-zinc-800/50">
              <Lock className="w-2.5 h-2.5 text-zinc-600" />
              <span className="text-[10px] font-mono text-zinc-500">
                app.nnh.ai/dashboard/overview
              </span>
            </div>
            <div className="w-12" />
          </div>

          {/* App UI */}
          <div className="flex h-[550px] bg-[#050505] text-left">
            {/* Sidebar */}
            <div className="md:w-60 flex flex-col bg-zinc-900/10 w-16 border-zinc-800/60 border-r pt-4 pb-4 justify-between">
              <div className="px-2 md:px-4 space-y-1">
                <div className="hidden md:block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-2">
                  Analytics
                </div>
                <div className="flex items-center gap-3 px-2 py-2 bg-zinc-800/40 rounded-md text-white border border-zinc-700/30 cursor-pointer">
                  <BarChart2 className="w-4 h-4 text-primary" />
                  <span className="hidden md:block text-xs font-medium">Overview</span>
                </div>
                <div className="flex items-center gap-3 px-2 py-2 text-zinc-500 hover:text-zinc-300 cursor-pointer transition-colors">
                  <MapPin className="w-4 h-4" />
                  <span className="hidden md:block text-xs font-medium">Locations</span>
                </div>
                <div className="flex items-center gap-3 px-2 py-2 text-zinc-500 hover:text-zinc-300 cursor-pointer transition-colors">
                  <MessageSquare className="w-4 h-4" />
                  <span className="hidden md:block text-xs font-medium">Reviews</span>
                </div>
                <div className="flex items-center gap-3 px-2 py-2 text-zinc-500 hover:text-zinc-300 cursor-pointer transition-colors">
                  <Users className="w-4 h-4" />
                  <span className="hidden md:block text-xs font-medium">Competitors</span>
                </div>
              </div>

              <div className="px-2 md:px-4 border-t border-zinc-800/50 pt-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-zinc-700 to-zinc-600" />
                  <div className="hidden md:block">
                    <div className="text-xs text-white font-medium">Acme Corp</div>
                    <div className="text-[10px] text-zinc-500">Pro Plan</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dashboard Content */}
            <div className="flex-1 p-6 md:p-8 overflow-hidden relative">
              {/* Scanner Line Animation */}
              <div className="absolute top-0 left-0 w-full h-[2px] bg-primary/30 shadow-[0_0_20px_rgba(255,107,0,0.5)] z-10 animate-scan opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-lg font-semibold text-white mb-1">
                    Performance Overview
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Last 30 days vs previous period
                  </p>
                </div>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-400 hover:text-white transition-colors">
                    Export CSV
                  </button>
                </div>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="p-4 rounded-lg bg-zinc-900/30 border border-zinc-800/60 relative overflow-hidden">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] uppercase text-zinc-500 font-semibold tracking-wider">
                      Search Views
                    </span>
                    <TrendingUp className="w-3.5 h-3.5 text-green-500" />
                  </div>
                  <div className="text-2xl font-semibold text-white tracking-tight">
                    24,592
                  </div>
                  <div className="text-[10px] text-green-500 mt-1 font-mono">+12.5%</div>
                  <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/40 to-transparent opacity-50" />
                </div>
                <div className="p-4 rounded-lg bg-zinc-900/30 border border-zinc-800/60">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] uppercase text-zinc-500 font-semibold tracking-wider">
                      Map Actions
                    </span>
                    <MousePointer2 className="w-3.5 h-3.5 text-zinc-600" />
                  </div>
                  <div className="text-2xl font-semibold text-white tracking-tight">
                    8,124
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1 font-mono">0.4%</div>
                </div>
                <div className="p-4 rounded-lg bg-zinc-900/30 border border-zinc-800/60">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] uppercase text-zinc-500 font-semibold tracking-wider">
                      Avg Rank
                    </span>
                    <Trophy className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="text-2xl font-semibold text-white tracking-tight">
                    2.4
                  </div>
                  <div className="text-[10px] text-green-500 mt-1 font-mono">
                    +0.8 positions
                  </div>
                </div>
              </div>

              {/* Chart Area */}
              <div className="h-48 w-full border border-zinc-800/60 bg-zinc-900/20 rounded-lg p-4 relative flex items-end justify-between gap-1 overflow-hidden">
                {[40, 65, 45, 80, 55, 30, 70, 90, 60, 50].map((height, i) => (
                  <div
                    key={i}
                    className="w-full bg-zinc-800/50 hover:bg-primary/60 transition-colors rounded-t-sm relative group/bar"
                    style={{ height: `${height}%` }}
                  >
                    {height === 90 && (
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-zinc-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity">
                        Peak
                      </div>
                    )}
                  </div>
                ))}
                {/* Horizontal Grid Lines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none p-4 opacity-20">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="w-full h-px bg-zinc-500 border-dashed" />
                  ))}
                </div>
              </div>

              {/* Bottom List */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between p-2 hover:bg-white/5 rounded transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded bg-orange-500/10 flex items-center justify-center text-orange-500">
                      <AlertCircle className="w-3 h-3" />
                    </div>
                    <span className="text-xs text-zinc-300">
                      New negative review detected
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-600 font-mono">2m ago</span>
                </div>
                <div className="flex items-center justify-between p-2 hover:bg-white/5 rounded transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded bg-green-500/10 flex items-center justify-center text-green-500">
                      <CheckCircle className="w-3 h-3" />
                    </div>
                    <span className="text-xs text-zinc-300">
                      Profile sync completed (12 locations)
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-600 font-mono">15m ago</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Social Proof */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ duration: 0.6, delay: 0.6 }}
        className="mt-20 border-t border-zinc-900 pt-10"
      >
        <p className="text-xs text-zinc-600 font-medium mb-6 uppercase tracking-widest text-center">
          Trusted by modern growth teams
        </p>
        <div className="flex flex-wrap justify-center items-center gap-x-12 gap-y-8 opacity-40 grayscale">
          <span className="text-lg font-bold font-sans tracking-tight text-zinc-300">
            ACME INC.
          </span>
          <span className="text-lg font-bold font-mono tracking-tighter text-zinc-300">
            GLOBEX
          </span>
          <span className="text-lg font-semibold tracking-wide text-zinc-300">
            soylent
          </span>
          <span className="text-lg font-bold tracking-tight italic text-zinc-300">
            UMBRELLA
          </span>
          <span className="text-lg font-bold font-sans text-zinc-300">INITECH</span>
        </div>
      </motion.div>
    </section>
  );
}
