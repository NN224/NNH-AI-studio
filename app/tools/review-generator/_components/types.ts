import type { getReviewGeneratorUiCopy } from "@/lib/review-generator-ui";

export type Tone = "professional" | "friendly" | "empathetic" | "brief";
export type ReviewType = "positive" | "mixed" | "negative";

export interface GeneratedResponse {
  id: string;
  text: string;
  copied: boolean;
}

export interface ToneOption {
  value: Tone;
  label: string;
  description: string;
}

export type ReviewGeneratorUiCopy = ReturnType<typeof getReviewGeneratorUiCopy>;
