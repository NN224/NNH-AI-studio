"use client";

import { ReactNode } from "react";
import { ArrowRight, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// ============================================================================
// Section Header
// ============================================================================

interface SectionHeaderProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 mb-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="p-2 rounded-lg bg-primary/10 text-primary mt-0.5">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <div>
          <h3 className="text-base font-semibold text-white">{title}</h3>
          {description && (
            <p className="text-sm text-zinc-500 mt-0.5">{description}</p>
          )}
        </div>
      </div>
      {action && (
        <button
          onClick={action.onClick}
          className="flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors group"
        >
          {action.label}
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}
    </div>
  );
}

// ============================================================================
// Card Container
// ============================================================================

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}

export function Card({
  children,
  className,
  onClick,
  hoverable = false,
}: CardProps) {
  const Component = onClick ? "button" : "div";

  return (
    <Component
      onClick={onClick}
      className={cn(
        "rounded-xl border border-white/10 bg-zinc-900/50 p-4",
        hoverable &&
          "hover:border-primary/30 hover:bg-zinc-900/80 transition-all cursor-pointer",
        onClick && "w-full text-left",
        className,
      )}
    >
      {children}
    </Component>
  );
}

// ============================================================================
// Stat Card
// ============================================================================

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  subValue?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: "default" | "success" | "warning" | "danger" | "primary";
  onClick?: () => void;
}

const colorMap = {
  default: {
    icon: "text-zinc-400 bg-zinc-500/10",
    value: "text-white",
  },
  success: {
    icon: "text-emerald-400 bg-emerald-500/10",
    value: "text-emerald-400",
  },
  warning: {
    icon: "text-amber-400 bg-amber-500/10",
    value: "text-amber-400",
  },
  danger: {
    icon: "text-red-400 bg-red-500/10",
    value: "text-red-400",
  },
  primary: {
    icon: "text-primary bg-primary/10",
    value: "text-primary",
  },
};

export function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  trend,
  color = "default",
  onClick,
}: StatCardProps) {
  const colors = colorMap[color];

  return (
    <Card hoverable={Boolean(onClick)} onClick={onClick}>
      <div className="flex items-start justify-between">
        <div className={cn("p-2 rounded-lg", colors.icon)}>
          <Icon className="h-5 w-5" />
        </div>
        {trend && (
          <span
            className={cn(
              "text-xs font-medium px-1.5 py-0.5 rounded",
              trend.isPositive
                ? "text-emerald-400 bg-emerald-500/10"
                : "text-red-400 bg-red-500/10",
            )}
          >
            {trend.isPositive ? "+" : ""}
            {trend.value}%
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className={cn("text-2xl font-bold", colors.value)}>{value}</p>
        {subValue && <p className="text-xs text-zinc-500 mt-0.5">{subValue}</p>}
        <p className="text-xs text-zinc-400 mt-1">{label}</p>
      </div>
    </Card>
  );
}

// ============================================================================
// Info Row
// ============================================================================

interface InfoRowProps {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  status?: "complete" | "missing" | "warning";
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function InfoRow({
  icon: Icon,
  label,
  value,
  status = "complete",
  action,
}: InfoRowProps) {
  const statusColors = {
    complete: "bg-zinc-900/50",
    missing: "bg-amber-500/5 border-amber-500/20",
    warning: "bg-amber-500/5 border-amber-500/20",
  };

  const statusIcons = {
    complete: "text-emerald-500",
    missing: "text-amber-500",
    warning: "text-amber-500",
  };

  return (
    <div
      className={cn(
        "flex items-center gap-4 p-4 border-b border-white/5 last:border-0",
        statusColors[status],
      )}
    >
      {Icon && <Icon className={cn("h-4 w-4 shrink-0", statusIcons[status])} />}
      <div className="flex-1 min-w-0">
        <span className="text-xs font-medium text-zinc-500 block mb-0.5">
          {label}
        </span>
        <span className="text-sm text-white truncate block">{value}</span>
      </div>
      {action && (
        <button
          onClick={action.onClick}
          className="text-xs font-medium text-primary hover:text-primary/80 px-2 py-1 rounded bg-primary/10 hover:bg-primary/20 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

// ============================================================================
// Action Card (for quick actions)
// ============================================================================

interface ActionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
  badge?: {
    text: string;
    color: "success" | "warning" | "danger" | "primary";
  };
  points?: number;
}

const badgeColors = {
  success: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  warning: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  danger: "text-red-400 bg-red-500/10 border-red-500/20",
  primary: "text-primary bg-primary/10 border-primary/20",
};

export function ActionCard({
  icon: Icon,
  title,
  description,
  onClick,
  badge,
  points,
}: ActionCardProps) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left p-4 rounded-xl border border-white/10 bg-zinc-900/50 hover:border-primary/30 hover:bg-zinc-900/80 transition-all group"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-lg bg-white/5 text-zinc-400 group-hover:text-primary group-hover:bg-primary/10 transition-colors">
          <Icon className="h-5 w-5" />
        </div>
        {points && (
          <span className="text-xs font-mono text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
            +{points}
          </span>
        )}
        {badge && (
          <span
            className={cn(
              "text-xs px-1.5 py-0.5 rounded border",
              badgeColors[badge.color],
            )}
          >
            {badge.text}
          </span>
        )}
      </div>
      <h4 className="text-sm font-medium text-white mb-1">{title}</h4>
      <p className="text-xs text-zinc-500">{description}</p>
      <div className="flex items-center gap-1 mt-2 text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
        Fix Now <ArrowRight className="h-3 w-3" />
      </div>
    </button>
  );
}

// ============================================================================
// Empty State
// ============================================================================

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="p-4 rounded-full bg-zinc-900 mb-4">
        <Icon className="h-8 w-8 text-zinc-500" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-sm text-zinc-500 max-w-sm mb-4">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-4 py-2 text-sm font-medium text-black bg-primary hover:bg-primary/90 rounded-lg transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

// ============================================================================
// Progress Bar
// ============================================================================

interface ProgressBarProps {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  color?: "default" | "success" | "warning" | "danger" | "gradient";
  showLabel?: boolean;
  animated?: boolean;
}

export function ProgressBar({
  value,
  max = 100,
  size = "md",
  color = "default",
  showLabel = false,
  animated = true,
}: ProgressBarProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const sizeClasses = {
    sm: "h-1",
    md: "h-2",
    lg: "h-3",
  };

  const colorClasses = {
    default: "bg-zinc-400",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    danger: "bg-red-500",
    gradient: "bg-gradient-to-r from-primary via-orange-500 to-amber-500",
  };

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "flex-1 bg-zinc-800 rounded-full overflow-hidden",
          sizeClasses[size],
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700",
            colorClasses[color],
            animated && "animate-in slide-in-from-left",
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-sm font-medium text-white min-w-[3rem] text-right">
          {Math.round(percentage)}%
        </span>
      )}
    </div>
  );
}

// ============================================================================
// Loading Skeleton
// ============================================================================

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn("animate-pulse bg-zinc-800 rounded", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}
