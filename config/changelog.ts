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
  // ============================================================================
  // v1.0.0-beta - AI Intelligence & Predictive Analytics (Current)
  // ============================================================================
  {
    version: "v1.0.0-beta",
    codename: "AI Intelligence & Predictive Analytics",
    date: "Jan 15, 2026",
    isCurrent: true,
    changes: [
      {
        type: "new",
        title: "Predictive Analytics Engine",
        description:
          "AI-powered predictions for rating trends, review surges, and business performance forecasts with 7-90 day timeframes.",
      },
      {
        type: "new",
        title: "Historical Metrics Tracking",
        description:
          "Daily snapshot system recording rating, review count, sentiment scores, and response metrics for trend analysis.",
      },
      {
        type: "new",
        title: "Competitive Intelligence System",
        description:
          "Automated competitor monitoring with change detection, gap analysis, and strategic insights generation.",
      },
      {
        type: "new",
        title: "Competitor Change Alerts",
        description:
          "Real-time notifications when competitors change ratings, add reviews, update hours, or modify services.",
      },
      {
        type: "new",
        title: "Advanced Notification System",
        description:
          "Multi-channel notifications (in-app + email) with priority levels, quiet hours, and daily digest support.",
      },
      {
        type: "new",
        title: "Notification Preferences",
        description:
          "Granular control over notification types, locations, and delivery methods with per-location settings.",
      },
      {
        type: "new",
        title: "Improvement Plans Tracker",
        description:
          "Track and manage action plans for addressing review patterns and business improvement initiatives.",
      },
      {
        type: "new",
        title: "Semantic Search Engine",
        description:
          "AI-powered semantic search across reviews and knowledge base using vector embeddings and cosine similarity.",
      },
      {
        type: "new",
        title: "Embeddings Management System",
        description:
          "Automatic vector embedding generation for reviews and knowledge base with batch processing and caching.",
      },
      {
        type: "new",
        title: "Knowledge Base Auto-Generation",
        description:
          "Automatic FAQ generation based on business type with smart templates and Google data integration.",
      },
      {
        type: "new",
        title: "Knowledge Base Regeneration",
        description:
          "Trigger knowledge base regeneration via Inngest for updating AI responses with latest business information.",
      },
      {
        type: "new",
        title: "Review Pattern Analysis",
        description:
          "AI identifies recurring themes, top complaints, strengths, and patterns from reviews with emoji mapping.",
      },
      {
        type: "new",
        title: "Autonomous Agent System",
        description:
          "Self-monitoring AI agent that runs every 15 minutes, detects anomalies, and suggests actions automatically.",
      },
      {
        type: "new",
        title: "Anomaly Detection Monitors",
        description:
          "Real-time monitoring for rating drops, negative review surges, and unusual activity patterns.",
      },
      {
        type: "new",
        title: "Action Auto-Execution",
        description:
          "Automatic execution of approved agent actions without manual intervention for instant responses.",
      },
      {
        type: "new",
        title: "Performance Metrics Dashboard",
        description:
          "Google Business Profile Performance API integration showing views, actions, and trend analysis.",
      },
      {
        type: "new",
        title: "Agent Analytics Dashboard",
        description:
          "Comprehensive analytics tracking interaction metrics, satisfaction rates, tool usage, and conversion rates.",
      },
      {
        type: "new",
        title: "Self-Learning System",
        description:
          "AI automatically learns from user feedback, extracting successful patterns and improving responses over time.",
      },
      {
        type: "new",
        title: "Interaction Tracking",
        description:
          "Detailed tracking of AI agent interactions, response times, approvals, and user satisfaction scores.",
      },
      {
        type: "new",
        title: "Optimization Suggestions Engine",
        description:
          "AI-powered suggestions for improving satisfaction rates, response times, and overall agent performance.",
      },
      {
        type: "new",
        title: "Media Library System",
        description:
          "Complete media management with upload to Google Business Profile, Supabase storage, and category organization.",
      },
      {
        type: "new",
        title: "Logo & Cover Image Management",
        description:
          "Direct upload and management of profile logos and cover images with automatic Google sync.",
      },
      {
        type: "new",
        title: "SEO Keyword Rank Tracker",
        description:
          "Track keyword rankings across locations with DataForSEO integration, history tracking, and bulk refresh.",
      },
      {
        type: "new",
        title: "Brand DNA Version History",
        description:
          "Complete version history for Brand DNA configurations allowing rollback to previous settings.",
      },
      {
        type: "new",
        title: "Extended Brand DNA Fields",
        description:
          "Enhanced DNA system with refund policies, booking policies, emergency contacts, and restricted topics.",
      },
      {
        type: "new",
        title: "Google Places Autocomplete",
        description:
          "Smart location search with Google Places API integration and fallback suggestions for UAE/SA regions.",
      },
      {
        type: "new",
        title: "Owner Diagnostics Dashboard",
        description:
          "Comprehensive system diagnostics including AI, database, security, performance, and sync monitoring.",
      },
      {
        type: "new",
        title: "API Health Monitoring",
        description:
          "Real-time health checks for database, auth services, and external API connections.",
      },
      {
        type: "improved",
        title: "Semantic Context in Review Replies",
        description:
          "AI review replies now use semantic search to include context from similar reviews and knowledge base.",
      },
      {
        type: "improved",
        title: "Enhanced Chat History",
        description:
          "Expandable sidebar with chat filtering, deletion, and location-based organization.",
      },
      {
        type: "improved",
        title: "Search Caching System",
        description:
          "Intelligent caching for semantic search queries with 1-hour expiration and automatic cleanup.",
      },
      {
        type: "fix",
        title: "Embedding Generation Batching",
        description:
          "Optimized batch processing for embeddings with proper error handling and retry mechanisms.",
      },
    ],
  },
  // ============================================================================
  // v0.9.8-beta - Polish & Automation
  // ============================================================================
  {
    version: "v0.9.8-beta",
    codename: "Polish & Automation",
    date: "Dec 30, 2025",
    isCurrent: false,
    changes: [
      {
        type: "new",
        title: "Auto-Reply Rules Engine",
        description:
          "Configure automatic replies with delay-based posting to prevent rate limits.",
      },
      {
        type: "new",
        title: "Review Pattern Analysis",
        description:
          "AI identifies recurring themes, top issues, and strengths from your reviews.",
      },
      {
        type: "new",
        title: "Urgent Alerts System",
        description:
          "Get alerts for negative reviews and unreplied comments requiring attention.",
      },
      {
        type: "improved",
        title: "Redesigned Location Cards",
        description:
          "Cleaner cards with cover image, logo, ratings, hours status, and quick action buttons.",
      },
      {
        type: "improved",
        title: "Streamlined Navigation",
        description:
          "Reorganized sidebar with Owner Tools section for admin features.",
      },
      {
        type: "improved",
        title: "Unified List/Map View",
        description:
          "Replaced Split view with cleaner List/Map toggle for better usability.",
      },
      {
        type: "improved",
        title: "Chat History Sidebar",
        description:
          "Expandable chat history with new chat, deletion, and location filtering.",
      },
      {
        type: "improved",
        title: "Approval Dialog System",
        description:
          "Preview and edit AI-generated content before publishing to Google.",
      },
      {
        type: "fix",
        title: "Gemini Empty Message Error",
        description:
          "Fixed 400 errors by filtering empty messages before sending to AI.",
      },
      {
        type: "fix",
        title: "Business DNA Auto-Creation",
        description:
          "DNA and Knowledge Base now created for all locations automatically.",
      },
    ],
  },
  // ============================================================================
  // v0.9.7-beta - Content & Knowledge
  // ============================================================================
  {
    version: "v0.9.7-beta",
    codename: "Content & Knowledge",
    date: "Dec 30, 2025",
    changes: [
      {
        type: "new",
        title: "Embedding Management",
        description:
          "Generate and manage vector embeddings for reviews and knowledge base entries.",
      },
      {
        type: "new",
        title: "Semantic Search Page",
        description:
          "Search reviews and knowledge base using AI-powered semantic understanding.",
      },
      {
        type: "new",
        title: "Semantic Review Search",
        description:
          "AI-powered search through reviews using vector embeddings and cosine similarity.",
      },
      {
        type: "new",
        title: "Media Library",
        description:
          "Dedicated page for managing photos, logos, and cover images per location.",
      },
      {
        type: "new",
        title: "Media Sync from Google",
        description:
          "Automatic synchronization of media assets from Google Business Profile.",
      },
      {
        type: "new",
        title: "Knowledge Base System",
        description:
          "FAQ-style Q&A entries with categories, usage tracking, and confidence scoring.",
      },
      {
        type: "new",
        title: "Enhanced Brand DNA",
        description:
          "Refund policy, booking policy, emergency contacts, discount rules, and restricted topics.",
      },
    ],
  },
  // ============================================================================
  // v0.9.6-beta - Analytics & SEO
  // ============================================================================
  {
    version: "v0.9.6-beta",
    codename: "Analytics & SEO",
    date: "Dec 29, 2025",
    changes: [
      {
        type: "new",
        title: "Analytics Dashboard",
        description:
          "Track AI Agent performance, response times, engagement levels, and optimization suggestions.",
      },
      {
        type: "new",
        title: "System Health Dashboard",
        description:
          "Monitor database, auth, AI services, Google API, and background job status in real-time.",
      },
      {
        type: "new",
        title: "Interaction Analytics Tracking",
        description:
          "Track tool executions, user approvals, knowledge base usage, and satisfaction scores.",
      },
      {
        type: "new",
        title: "Keyword Rank Tracker",
        description:
          "Track keyword rankings across locations with history, sparklines, and bulk refresh.",
      },
      {
        type: "new",
        title: "Per-Location Rank Tracking",
        description:
          "Add and track keywords for individual locations with ranking history.",
      },
    ],
  },
  // ============================================================================
  // v0.9.5-beta - AI Agent Core
  // ============================================================================
  {
    version: "v0.9.5-beta",
    codename: "The AI Agent",
    date: "Dec 29, 2025",
    changes: [
      {
        type: "new",
        title: "AI Agent with 11 Powerful Tools",
        description:
          "Full-featured AI assistant with tools for reviews, replies, posts, analytics, and business updates.",
      },
      {
        type: "new",
        title: "Auto-Generate Review Replies",
        description:
          "AI generates personalized replies using your Brand DNA voice and knowledge base.",
      },
      {
        type: "new",
        title: "Create Google Posts via AI",
        description:
          "Ask the AI to create promotional posts with call-to-action buttons.",
      },
      {
        type: "new",
        title: "AI Provider Fallback System",
        description:
          "Primary Gemini 2.0 Flash with automatic fallback to Claude Haiku on failures.",
      },
      {
        type: "fix",
        title: "Infinite Sync Loop",
        description:
          "Smart sync detection using timestamp comparison prevents unnecessary syncs.",
      },
      {
        type: "fix",
        title: "Token Expiry Handling",
        description:
          "Automatic detection of expired OAuth tokens with reconnect flow.",
      },
    ],
  },
  // ============================================================================
  // v0.9.0-beta - The Sync Engine Overhaul
  // ============================================================================
  {
    version: "v0.9.0-beta",
    codename: "The Sync Engine Overhaul",
    date: "Dec 28, 2025",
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
  // ============================================================================
  // v0.8.5 - AI Intelligence Layer
  // ============================================================================
  {
    version: "v0.8.5",
    codename: "AI Intelligence Layer",
    date: "Dec 20, 2025",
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
  // ============================================================================
  // v0.8.0 - Foundation
  // ============================================================================
  {
    version: "v0.8.0",
    codename: "Foundation",
    date: "Dec 10, 2025",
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
  // ============================================================================
  // v0.7.0 - The Dark Theme
  // ============================================================================
  {
    version: "v0.7.0",
    codename: "The Dark Theme",
    date: "Nov 28, 2025",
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
        description:
          "Complete mobile-first redesign with touch-optimized interactions.",
      },
    ],
  },
  // ============================================================================
  // v0.6.0 - Location Management
  // ============================================================================
  {
    version: "v0.6.0",
    codename: "Location Management",
    date: "Nov 20, 2025",
    changes: [
      {
        type: "new",
        title: "Location CRUD Operations",
        description:
          "Create, read, update, and delete business locations with full data persistence.",
      },
      {
        type: "new",
        title: "Location Details Page",
        description:
          "Dedicated page for each location with all business information and quick actions.",
      },
      {
        type: "new",
        title: "Basic Map Integration",
        description:
          "Interactive map view showing all business locations with markers.",
      },
      {
        type: "new",
        title: "Location Search & Filter",
        description:
          "Search locations by name and filter by status or category.",
      },
    ],
  },
  // ============================================================================
  // v0.5.0 - Google API Integration
  // ============================================================================
  {
    version: "v0.5.0",
    codename: "Google Connection",
    date: "Nov 12, 2025",
    changes: [
      {
        type: "new",
        title: "Google OAuth Setup",
        description:
          "OAuth 2.0 flow for connecting Google Business Profile accounts securely.",
      },
      {
        type: "new",
        title: "GBP API Integration",
        description:
          "Initial integration with Google Business Profile API for fetching location data.",
      },
      {
        type: "new",
        title: "Token Management",
        description:
          "Secure storage and automatic refresh of Google OAuth tokens.",
      },
      {
        type: "new",
        title: "Account Selector",
        description:
          "UI for selecting which Google account and business to connect.",
      },
    ],
  },
  // ============================================================================
  // v0.4.0 - Core UI Components
  // ============================================================================
  {
    version: "v0.4.0",
    codename: "UI Foundation",
    date: "Nov 5, 2025",
    changes: [
      {
        type: "new",
        title: "Dashboard Layout",
        description:
          "Main application layout with sidebar navigation and header.",
      },
      {
        type: "new",
        title: "Basic Navigation",
        description:
          "Sidebar with navigation links to all main sections of the app.",
      },
      {
        type: "new",
        title: "Loading States",
        description: "Skeleton loaders and spinners for async operations.",
      },
      {
        type: "new",
        title: "Toast Notifications",
        description: "Success, error, and info notifications using Sonner.",
      },
    ],
  },
  // ============================================================================
  // v0.3.0 - Database Design
  // ============================================================================
  {
    version: "v0.3.0",
    codename: "Data Layer",
    date: "Oct 28, 2025",
    changes: [
      {
        type: "new",
        title: "Drizzle ORM Setup",
        description:
          "Type-safe database operations with Drizzle ORM and PostgreSQL.",
      },
      {
        type: "new",
        title: "Database Schema",
        description: "Core tables for users, locations, reviews, and settings.",
      },
      {
        type: "new",
        title: "Row Level Security",
        description:
          "RLS policies ensuring users can only access their own data.",
      },
      {
        type: "new",
        title: "Database Migrations",
        description: "Automated migration system for schema changes.",
      },
    ],
  },
  // ============================================================================
  // v0.2.0 - Authentication
  // ============================================================================
  {
    version: "v0.2.0",
    codename: "Auth System",
    date: "Oct 20, 2025",
    changes: [
      {
        type: "new",
        title: "Supabase Auth Integration",
        description:
          "User authentication with email/password and OAuth providers.",
      },
      {
        type: "new",
        title: "Login & Signup Pages",
        description:
          "Clean authentication forms with validation and error handling.",
      },
      {
        type: "new",
        title: "Protected Routes",
        description:
          "Middleware to protect dashboard routes from unauthenticated access.",
      },
      {
        type: "new",
        title: "Session Management",
        description: "Automatic session refresh and logout functionality.",
      },
    ],
  },
  // ============================================================================
  // v0.1.0 - Project Genesis
  // ============================================================================
  {
    version: "v0.1.0",
    codename: "Genesis",
    date: "Oct 15, 2025",
    changes: [
      {
        type: "new",
        title: "Project Initialization",
        description:
          "Next.js 14 with App Router, TypeScript, and Tailwind CSS setup.",
      },
      {
        type: "new",
        title: "Development Environment",
        description:
          "ESLint, Prettier, and TypeScript strict mode configuration.",
      },
      {
        type: "new",
        title: "Project Structure",
        description:
          "Organized folder structure following Next.js best practices.",
      },
      {
        type: "new",
        title: "Git Repository",
        description:
          "Version control setup with conventional commit standards.",
      },
    ],
  },
];

// Helper function
export function getLatestVersion(): ChangelogEntry | undefined {
  return changelogData.find((entry) => entry.isCurrent);
}
