// app/(dashboard)/dashboard/locations/[id]/insights/_components/index.ts
// Barrel file for Insights components

// Layout Components
export { InsightsHeader, type Period } from "./insights-header";
export { SectionTabs, type InsightsSection } from "./section-tabs";
export { StatsCards } from "./stats-cards";

// Performance Tab Components
export { PerformanceSection, PerformanceChart } from "./performance";

// Rank Tracking Tab Components
export {
  RankTrackingSection,
  GeoGridCard,
  KeywordsTable,
} from "./rank-tracking";

// Competitors Tab Components
export { CompetitorsSection } from "./competitors";
