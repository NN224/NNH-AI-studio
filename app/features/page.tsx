import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  Zap,
  MessageSquare,
  BarChart3,
  MapPin,
  Star,
  Shield,
  Clock,
  Users,
  TrendingUp,
  Camera,
  Calendar,
  Bell,
  ArrowRight,
  Check,
  ArrowLeft,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Features - AI-Powered Local SEO Tools",
  description:
    "Discover all NNH AI Studio features: AI review responses, rank tracking, competitor analysis, multi-location management, and more.",
  keywords: [
    "Local SEO features",
    "AI review response",
    "Google Business Profile management",
    "Rank tracking",
    "Competitor analysis",
  ],
};

const mainFeatures = [
  {
    icon: Zap,
    title: "Real-time Rank Tracking",
    description:
      "Track your Google Maps rankings from multiple geographic points. See exactly how you rank for local searches from every corner of your service area.",
    benefits: [
      "Hyper-local 10x10 grid tracking",
      "Daily position updates",
      "Historical rank data",
      "Competitor movement alerts",
    ],
    color: "bg-primary/10 text-primary",
  },
  {
    icon: MessageSquare,
    title: "AI Review Responses",
    description:
      "Generate human-like, personalized responses to customer reviews in seconds. Maintain your brand voice while saving hours every week.",
    benefits: [
      "Context-aware responses",
      "Custom tone settings",
      "Multi-language support",
      "One-click publishing",
    ],
    color: "bg-blue-500/10 text-blue-400",
  },
  {
    icon: BarChart3,
    title: "Competitor Intelligence",
    description:
      "Monitor your competitors' rankings, reviews, and profile changes. Stay ahead with actionable insights and alerts.",
    benefits: [
      "Track unlimited competitors",
      "Review sentiment analysis",
      "Ranking comparisons",
      "Strategy recommendations",
    ],
    color: "bg-green-500/10 text-green-400",
  },
  {
    icon: MapPin,
    title: "Multi-Location Management",
    description:
      "Manage all your business locations from one dashboard. Bulk edit hours, photos, and descriptions across 100+ locations instantly.",
    benefits: [
      "Centralized dashboard",
      "Bulk editing tools",
      "Location groups",
      "Role-based access",
    ],
    color: "bg-purple-500/10 text-purple-400",
  },
];

const additionalFeatures = [
  {
    icon: Star,
    title: "Review Monitoring",
    description: "Get instant alerts for new reviews across all platforms.",
  },
  {
    icon: Camera,
    title: "Photo Management",
    description: "Upload, organize, and optimize photos for all locations.",
  },
  {
    icon: Calendar,
    title: "Post Scheduling",
    description: "Schedule Google Posts weeks in advance with AI suggestions.",
  },
  {
    icon: TrendingUp,
    title: "Analytics Dashboard",
    description: "Track views, clicks, calls, and direction requests.",
  },
  {
    icon: Bell,
    title: "Smart Alerts",
    description: "Get notified of profile changes, new reviews, and rank drops.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Invite team members with customizable permissions.",
  },
  {
    icon: Shield,
    title: "Spam Protection",
    description: "Automatically detect and flag fake competitor listings.",
  },
  {
    icon: Clock,
    title: "Hours Management",
    description: "Update business hours across all locations in one click.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#020202] text-zinc-300">
      {/* Header */}
      <header className="border-b border-zinc-900">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/nnh-logo.png" alt="NNH AI Studio" width={24} height={24} />
            <span className="text-white font-medium text-sm">NNH AI Studio</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-6">
          Features
        </span>
        <h1 className="text-4xl md:text-5xl font-semibold text-white mb-6 tracking-tight">
          Everything you need to
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-300">
            dominate local search
          </span>
        </h1>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto mb-10">
          Powerful AI tools designed for multi-location businesses. Save time,
          improve rankings, and grow your local presence.
        </p>
        <div className="flex justify-center gap-4">
          <Link
            href="/signup"
            className="h-11 px-7 rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-all shadow-[0_0_20px_rgba(255,107,0,0.3)] inline-flex items-center gap-2"
          >
            Start Free Trial
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/pricing"
            className="h-11 px-7 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white text-sm font-medium transition-all inline-flex items-center"
          >
            View Pricing
          </Link>
        </div>
      </section>

      {/* Main Features */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-2 gap-8">
          {mainFeatures.map((feature) => (
            <div
              key={feature.title}
              className="p-8 rounded-2xl bg-zinc-900/30 border border-zinc-800 hover:border-zinc-700 transition-all"
            >
              <div
                className={`w-12 h-12 rounded-xl ${feature.color} flex items-center justify-center mb-6`}
              >
                <feature.icon className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-3">
                {feature.title}
              </h2>
              <p className="text-zinc-400 mb-6 leading-relaxed">
                {feature.description}
              </p>
              <ul className="space-y-2">
                {feature.benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-center gap-3 text-sm text-zinc-300"
                  >
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Additional Features Grid */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <h2 className="text-2xl font-semibold text-white mb-8 text-center">
          And much more...
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {additionalFeatures.map((feature) => (
            <div
              key={feature.title}
              className="p-5 rounded-xl bg-zinc-900/20 border border-zinc-800/50 hover:border-zinc-700 transition-all"
            >
              <feature.icon className="w-5 h-5 text-zinc-500 mb-3" />
              <h3 className="text-sm font-medium text-white mb-1">
                {feature.title}
              </h3>
              <p className="text-xs text-zinc-500">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-20 text-center">
        <div className="p-10 rounded-2xl bg-gradient-to-b from-primary/10 to-zinc-900/50 border border-primary/20">
          <h2 className="text-2xl font-semibold text-white mb-4">
            Ready to get started?
          </h2>
          <p className="text-zinc-400 mb-8">
            Try all features free for 7 days. No credit card required.
          </p>
          <Link
            href="/signup"
            className="h-11 px-8 rounded-full bg-white text-black hover:bg-zinc-200 text-sm font-medium transition-all inline-flex items-center gap-2"
          >
            Start Free Trial
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-6xl mx-auto px-6 flex justify-between items-center text-xs text-zinc-600">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link href="/pricing" className="hover:text-white transition-colors">
              Pricing
            </Link>
            <Link href="/contact" className="hover:text-white transition-colors">
              Contact
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
