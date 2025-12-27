export type ChangeType = "new" | "improved" | "fix" | "breaking";

export interface ChangelogItem {
  type: ChangeType;
  title: string;
  description?: string;
}

export interface ChangelogEntry {
  version: string;
  codename: string;
  date: string;
  isCurrent?: boolean;
  isComingSoon?: boolean;
  changes: ChangelogItem[];
}

export const changelogData: ChangelogEntry[] = [
  {
    version: "v1.0.0",
    codename: "The Multi-Platform Expansion",
    date: "Coming Q2 2025",
    isComingSoon: true,
    changes: [
      {
        type: "new",
        title: "Mobile App (iOS & Android)",
        description: "Reply to reviews and check analytics on the go.",
      },
      {
        type: "new",
        title: "Competitor Rank Tracking",
        description: "Monitor competitor rankings across local search grids.",
      },
      {
        type: "improved",
        title: "White-label Agency Dashboard",
        description: "Custom branding for agencies managing client locations.",
      },
      {
        type: "new",
        title: "Advanced Analytics & Reports",
        description: "Detailed performance reports with PDF export and scheduled emails.",
      },
    ],
  },
  {
    version: "v0.9.0-beta",
    codename: "The Sync Engine Overhaul",
    date: "Dec 28, 2024",
    isCurrent: true,
    changes: [
      {
        type: "new",
        title: "Profile Score System",
        description:
          "SEO-weighted profile completion scoring with detailed field-by-field breakdown.",
      },
      {
        type: "new",
        title: "Enhanced Onboarding Terminal",
        description:
          "Premium terminal UI with ASCII art, progress bars, and live stats during sync.",
      },
      {
        type: "new",
        title: "Avatar Upload System",
        description:
          "Profile photo upload with Supabase Storage integration and automatic sync to navbar.",
      },
      {
        type: "improved",
        title: "Smart Polling Onboarding Flow",
        description:
          "Advanced onboarding that prevents empty dashboards by intelligently polling for data availability.",
      },
      {
        type: "improved",
        title: "Inngest v3 Background Jobs",
        description:
          "Migrated all background jobs to Inngest v3 for 100% reliability and better observability.",
      },
      {
        type: "fix",
        title: "RLS Database Permissions",
        description:
          "Solved Row Level Security permission issues for background workers accessing user data.",
      },
      {
        type: "fix",
        title: "Last Synced Display",
        description:
          "Fixed 'Never' showing for last sync time in Settings connection card.",
      },
      {
        type: "new",
        title: "Global Sync Orchestrator",
        description:
          "New orchestration system to manage multi-location updates with automatic retry and conflict resolution.",
      },
    ],
  },
  {
    version: "v0.8.5",
    codename: "AI Intelligence Layer",
    date: "Dec 20, 2024",
    changes: [
      {
        type: "new",
        title: "AI Review Reply Agent",
        description:
          "Auto-draft personalized responses to reviews based on sentiment analysis and business context.",
      },
      {
        type: "new",
        title: "Business Description Generator",
        description:
          "Generate SEO-optimized business descriptions using GPT-4 with category-aware prompts.",
      },
      {
        type: "improved",
        title: "Review Sentiment Analysis",
        description:
          "Enhanced sentiment detection accuracy with multi-language support and context awareness.",
      },
      {
        type: "improved",
        title: "AI Response Templates",
        description:
          "Customizable templates for different review types (positive, neutral, negative).",
      },
    ],
  },
  {
    version: "v0.8.0",
    codename: "Foundation",
    date: "Dec 10, 2024",
    changes: [
      {
        type: "new",
        title: "Google Business Profile Integration",
        description:
          "Complete OAuth integration with Google Business Profile API for location management.",
      },
      {
        type: "new",
        title: "Multi-location Dashboard",
        description:
          "Beautiful Bento Grid design for managing multiple business locations at a glance.",
      },
      {
        type: "new",
        title: "Secure Authentication",
        description:
          "Enterprise-grade authentication with Supabase and Row Level Security (RLS) policies.",
      },
      {
        type: "new",
        title: "Review Management System",
        description:
          "Centralized inbox for all reviews with filtering, sorting, and quick actions.",
      },
      {
        type: "new",
        title: "Hours & Attributes Editor",
        description:
          "Bulk edit business hours and attributes across all locations simultaneously.",
      },
    ],
  },
  {
    version: "v0.7.0",
    codename: "The Dark Theme",
    date: "Nov 28, 2024",
    changes: [
      {
        type: "new",
        title: "Pure Black Theme Design System",
        description:
          "Custom dark theme with electric orange accents optimized for OLED displays.",
      },
      {
        type: "new",
        title: "Shadcn/UI Component Library",
        description:
          "Integrated and customized 40+ components from shadcn/ui for consistent UX.",
      },
      {
        type: "improved",
        title: "Mobile Responsive Layouts",
        description: "Complete mobile-first redesign with touch-optimized interactions.",
      },
    ],
  },
];

// Helper function
export function getLatestVersion(): ChangelogEntry | undefined {
  return changelogData.find((entry) => entry.isCurrent);
}
