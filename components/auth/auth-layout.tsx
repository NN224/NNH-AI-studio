"use client";

import { ReactNode, useState } from "react";
import { motion } from "framer-motion";
import { Bot, Check } from "lucide-react";
import { useTranslations } from "next-intl";

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
      {/* Left Side: Forms */}
      <div className="relative z-10 flex flex-col justify-center items-center w-full h-full bg-black border-r border-zinc-900">
        {/* Mobile Mesh Background */}
        <div className="absolute inset-0 pointer-events-none lg:hidden opacity-20">
          <div className="absolute top-[-20%] left-[-20%] w-[50%] h-[50%] rounded-full bg-primary blur-[100px]" />
        </div>

        <div className="w-full max-w-md px-8 py-10 relative z-20">
          {children}
        </div>
      </div>

      {/* Right Side: Visuals & Social Proof */}
      <RightSideVisuals />
    </div>
  );
}

function RightSideVisuals() {
  const t = useTranslations("auth");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  return (
    <div className="hidden lg:flex relative flex-col justify-center items-center w-full h-full bg-gradient-to-br from-black via-zinc-950 to-zinc-900 overflow-hidden">
      {/* Mesh gradient background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-0 top-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,107,0,0.12)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[500px] w-[500px] translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.08)_0%,transparent_70%)] blur-3xl" />
      </div>

      {/* Grid Pattern */}
      <div
        className="opacity-[0.03] z-0 absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }}
      />

      {/* AI Stats Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="relative z-10 w-[420px] rounded-2xl p-6 shadow-2xl border border-white/5"
        style={{
          background: "rgba(24, 24, 27, 0.4)",
          backdropFilter: "blur(12px)",
        }}
      >
        <StatsCard
          hoveredDay={hoveredDay}
          setHoveredDay={setHoveredDay}
          t={t}
        />
      </motion.div>

      {/* Social Proof */}
      <SocialProof t={t} />
    </div>
  );
}

function StatsCard({
  hoveredDay,
  setHoveredDay,
  t,
}: {
  hoveredDay: number | null;
  setHoveredDay: (day: number | null) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: any;
}) {
  const days = [
    {
      name: t("day_mon"),
      height: 40,
      value: 234,
      growth: "+12%",
      color: "bg-zinc-700",
    },
    {
      name: t("day_tue"),
      height: 60,
      value: 456,
      growth: "+35%",
      color: "bg-zinc-600",
    },
    {
      name: t("day_wed"),
      height: 45,
      value: 312,
      growth: "+8%",
      color: "bg-zinc-700",
    },
    {
      name: t("day_thu"),
      height: 75,
      value: 678,
      growth: "+67%",
      color: "bg-zinc-600",
    },
    {
      name: t("day_fri"),
      height: 90,
      value: 892,
      growth: "+128%",
      color: "bg-primary",
    },
  ];

  return (
    <>
      {/* AI Feature Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-primary">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-white">NNH AI Studio</h3>
            <p className="text-xs text-zinc-500">{t("local_seo_assistant")}</p>
          </div>
        </div>
        <span className="px-2 py-1 rounded-full bg-green-500/10 text-green-500 text-[10px] font-medium border border-green-500/20 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          {t("active")}
        </span>
      </div>

      {/* Interactive Graph */}
      <div className="space-y-3 mb-6">
        <div className="flex justify-between items-end h-32 gap-1.5 px-2">
          {days.map((day, index) => (
            <div
              key={day.name}
              className="relative w-full h-full group flex items-end"
              onMouseEnter={() => setHoveredDay(index)}
              onMouseLeave={() => setHoveredDay(null)}
            >
              <motion.div
                className={`w-full rounded-t-md transition-all duration-300 min-h-[4px] ${
                  index === days.length - 1
                    ? "bg-gradient-to-t from-primary to-orange-400 shadow-[0_0_20px_rgba(255,107,0,0.5)]"
                    : hoveredDay === index
                      ? "bg-gradient-to-t from-primary/80 to-primary/60"
                      : day.color
                } ${hoveredDay === index ? "scale-105" : ""}`}
                initial={{ height: 0 }}
                animate={{ height: `${day.height}%` }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.1,
                  ease: "easeOut",
                }}
              />

              {/* Tooltip */}
              {hoveredDay === index && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute -top-12 left-1/2 -translate-x-1/2 bg-zinc-900 text-xs py-2 px-3 rounded-lg border border-zinc-700/50 text-white whitespace-nowrap z-50 shadow-xl"
                >
                  <div className="text-[10px] text-zinc-400 mb-0.5">
                    {day.name}
                  </div>
                  <div className="font-bold text-primary text-sm">
                    {day.growth}
                  </div>
                  <div className="text-[10px] text-zinc-300">
                    {day.value} {t("visits")}
                  </div>
                  {/* Arrow */}
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-zinc-900 border-r border-b border-zinc-700/50 rotate-45" />
                </motion.div>
              )}

              {/* Day Label */}
              <div className="absolute -bottom-5 left-0 right-0 text-center">
                <span className="text-[9px] text-zinc-600">{day.name}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-zinc-500 px-1 mt-6">
          <span>{t("traffic_analysis")}</span>
          <span>{t("last_7_days")}</span>
        </div>
      </div>

      {/* Feature Checklist */}
      <div className="space-y-2">
        {[
          t("feature_gbp_audit"),
          t("feature_review_management"),
          t("feature_ai_content"),
          t("feature_competitor_intel"),
        ].map((feature, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.2 + index * 0.1 }}
            className="flex items-center gap-3 p-2 rounded-md hover:bg-white/5 transition-colors cursor-pointer"
          >
            <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center">
              <Check className="h-3 w-3" />
            </div>
            <span className="text-xs text-zinc-300">{feature}</span>
          </motion.div>
        ))}
      </div>
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function SocialProof({ t }: { t: any }) {
  const avatars = [
    "https://i.pravatar.cc/100?img=33",
    "https://i.pravatar.cc/100?img=47",
    "https://i.pravatar.cc/100?img=12",
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="absolute bottom-10 z-10 w-[380px] text-center"
    >
      <div className="flex justify-center -space-x-2 mb-4">
        {avatars.map((src, index) => (
          <img
            key={index}
            src={src}
            alt="User"
            className="w-8 h-8 rounded-full border-2 border-black"
          />
        ))}
        <div className="w-8 h-8 rounded-full border-2 border-black bg-zinc-800 text-[10px] text-white flex items-center justify-center font-medium">
          +2k
        </div>
      </div>
      <p className="text-sm font-medium text-white mb-1">
        "{t("testimonial_quote")}"
      </p>
      <p className="text-xs text-zinc-500">{t("trusted_by_agencies")}</p>
    </motion.div>
  );
}
