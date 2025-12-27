"use client";

import { motion } from "framer-motion";
import { Rocket, Zap, Bug, AlertTriangle } from "lucide-react";
import type { ChangelogEntry, ChangeType } from "@/config/changelog";

interface TimelineItemProps {
  entry: ChangelogEntry;
  index: number;
  isLast: boolean;
}

const typeConfig: Record<ChangeType, { icon: typeof Rocket; color: string; label: string }> = {
  new: { icon: Rocket, color: "text-emerald-400", label: "New" },
  improved: { icon: Zap, color: "text-blue-400", label: "Improved" },
  fix: { icon: Bug, color: "text-amber-400", label: "Fixed" },
  breaking: { icon: AlertTriangle, color: "text-red-400", label: "Breaking" },
};

export function TimelineItem({ entry, index, isLast }: TimelineItemProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className={`relative grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4 md:gap-8 py-12 ${
        !isLast ? "border-b border-zinc-900" : ""
      }`}
    >
      {/* Left: Meta */}
      <div className="flex md:flex-col items-center md:items-start gap-3">
        {/* Version */}
        <span
          className={`font-mono text-sm font-medium ${
            entry.isCurrent
              ? "text-primary"
              : entry.isComingSoon
                ? "text-purple-400"
                : "text-zinc-400"
          }`}
        >
          {entry.version}
        </span>

        {/* Date */}
        <span className="text-sm text-zinc-600">{entry.date}</span>

        {/* Status Badge */}
        {entry.isCurrent && (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-primary/10 text-primary">
            Latest
          </span>
        )}
        {entry.isComingSoon && (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-purple-500/10 text-purple-400">
            Soon
          </span>
        )}
      </div>

      {/* Right: Content */}
      <div>
        {/* Codename as Title */}
        <h2 className="text-xl font-semibold text-white mb-6">{entry.codename}</h2>

        {/* Changes */}
        <ul className="space-y-4">
          {entry.changes.map((change, changeIndex) => {
            const config = typeConfig[change.type];
            const Icon = config.icon;
            return (
              <li key={changeIndex} className="flex gap-3">
                <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${config.color}`} />
                <div>
                  <p className="text-sm text-zinc-200">
                    <span className={`font-medium ${config.color}`}>{config.label}:</span>{" "}
                    {change.title}
                  </p>
                  {change.description && (
                    <p className="text-sm text-zinc-500 mt-1">{change.description}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </motion.article>
  );
}
