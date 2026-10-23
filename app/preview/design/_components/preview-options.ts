export type ThemeId = "current" | "paper" | "glass" | "night";

interface ThemeOption {
  id: ThemeId;
  name: string;
  summary: string;
}

/** The three candidates (styles/tokens/themes.css) plus the live look for comparison. */
export const THEMES: ThemeOption[] = [
  { id: "current", name: "Current", summary: "What nnh.ae looks like today." },
  { id: "paper", name: "Paper", summary: "Cool light: crisp white, hairline borders, tighter corners." },
  { id: "glass", name: "Glass", summary: "Paper colours with frosted cards and metallic pill buttons." },
  { id: "night", name: "Night", summary: "Refined dark: charcoal surfaces, softer contrast steps." },
];

export const CANDIDATES = THEMES.filter((t) => t.id !== "current");

interface ScreenOption {
  id: string;
  name: string;
  path: string;
}

export function getScreens(locationId: string | null): ScreenOption[] {
  const base: ScreenOption[] = [
    { id: "kit", name: "Components", path: "/preview/design/kit" },
    { id: "home", name: "Home", path: "/" },
    { id: "pricing", name: "Pricing", path: "/pricing" },
    { id: "locations", name: "Locations", path: "/dashboard/locations" },
  ];
  if (!locationId) return base;
  const loc = `/dashboard/locations/${locationId}`;
  return [
    ...base,
    { id: "overview", name: "Overview", path: `${loc}/overview` },
    { id: "reviews", name: "Reviews", path: `${loc}/reviews` },
    { id: "insights", name: "Performance", path: `${loc}/insights` },
    { id: "profile", name: "Profile", path: `${loc}/profile` },
  ];
}

/** Adds ?theme= so the page applies the candidate before paint (see app/layout.tsx). */
export function themedUrl(path: string, theme: ThemeId): string {
  return theme === "current" ? path : `${path}${path.includes("?") ? "&" : "?"}theme=${theme}`;
}
