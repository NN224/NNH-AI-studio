"use client";

import type React from "react";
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
}: SectionHeaderProps): React.JSX.Element {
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
          {description !== null &&
            description !== undefined &&
            description !== "" && (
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
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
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
}: CardProps): React.JSX.Element {
  const Component = onClick ? "button" : "div";

  return (
    <Component
      onClick={onClick}
      className={cn(
        "rounded-xl border border-border bg-zinc-900/50 p-4",
        hoverable &&
          "hover:border-primary/30 hover:bg-zinc-900/80 transition-all cursor-pointer",
        onClick && "w-full text-start",
        className,
      )}
    >
      {children}
    </Component>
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
}: EmptyStateProps): React.JSX.Element {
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
// Loading Skeleton
// ============================================================================

interface SkeletonProps {
  className?: string;
}

function Skeleton({ className }: SkeletonProps): React.JSX.Element {
  return <div className={cn("animate-pulse bg-zinc-800 rounded", className)} />;
}

export function PageSkeleton(): React.JSX.Element {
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
