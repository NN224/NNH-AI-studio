export type PosterStyle = "modern" | "elegant" | "minimal";

// Poster Design Styles
export const posterStyles: Record<
  PosterStyle,
  {
    name: string;
    bg: string;
    accent: string;
    qrBg: string;
    qrFg: string;
    textPrimary: string;
    textSecondary: string;
    borderColor: string;
  }
> = {
  modern: {
    name: "style_modern",
    bg: "#09090b",
    accent: "#FF6B00",
    qrBg: "#ffffff",
    qrFg: "#FF6B00",
    textPrimary: "#ffffff",
    textSecondary: "#52525b",
    borderColor: "#27272a",
  },
  elegant: {
    name: "style_elegant",
    bg: "#0a0a0a",
    accent: "#FFD700",
    qrBg: "#ffffff",
    qrFg: "#B8860B",
    textPrimary: "#ffffff",
    textSecondary: "#6b7280",
    borderColor: "#374151",
  },
  minimal: {
    name: "style_minimal",
    bg: "#ffffff",
    accent: "#2563eb",
    qrBg: "#f3f4f6",
    qrFg: "#2563eb",
    textPrimary: "#18181b",
    textSecondary: "#71717a",
    borderColor: "#e5e7eb",
  },
};
