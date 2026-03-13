// app/onboarding/types.ts
// Shared types for onboarding components

export interface TerminalLog {
  text: string;
  type:
    | "info"
    | "success"
    | "error"
    | "command"
    | "result"
    | "header"
    | "divider"
    | "stats";
  timestamp?: string;
  id?: string; // For updateable lines
}

export interface SyncProgress {
  step:
    | "connecting"
    | "locations"
    | "reviews"
    | "media"
    | "finalizing"
    | "complete";
  locationsCount: number;
  reviewsCount: number;
  mediaCount: number;
  progress: number;
}

export type BusinessTypeId =
  | "medical"
  | "restaurant"
  | "retail"
  | "services"
  | "other";

export interface BusinessTypeConfig {
  id: BusinessTypeId;
  icon: React.ComponentType<{ className?: string }>;
  labelKey: string;
  descKey: string;
  color: string;
}

export type OnboardingStep = "welcome" | "select-type" | "connect-google";

export type SyncStepId =
  | "connecting"
  | "locations"
  | "reviews"
  | "media"
  | "complete";

export type StepStatus = "complete" | "active" | "pending";

export interface SyncStepConfig {
  id: SyncStepId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}
