export interface AlternativeFeature {
  name: string;
  description: string;
}

export interface AlternativeData {
  tool: string;
  toolUrl: string;
  metaTitle: string;
  metaDescription: string;
  heroTitle: string;
  heroSubtitle: string;
  whySwitch: string[];
  topFeatures: AlternativeFeature[];
  pricingComparison: string;
  ctaText: string;
}

export const alternatives: Record<string, AlternativeData> = {
  "localo-alternative": {
    tool: "Localo",
    toolUrl: "https://localo.com",
    metaTitle:
      "Best Localo Alternative in 2026 — NNH AI Studio | AI-Powered Local SEO",
    metaDescription:
      "Looking for a Localo alternative? NNH AI Studio offers AI review responses, brand voice learning, geo-grid tracking, and unlimited locations. Try free — no credit card required.",
    heroTitle: "The Best Localo Alternative for Local SEO in 2026",
    heroSubtitle:
      "NNH AI Studio gives you everything Localo offers — plus AI-powered review responses, brand voice learning, competitor alerts, and predictive analytics. All starting at $19/month.",
    whySwitch: [
      "If you've been using Localo and feel limited by its keyword-focused approach, NNH AI Studio is built to go further. While Localo helps you track local rankings and optimize your GBP listing, NNH AI Studio wraps those capabilities in an AI-first layer that automates the most time-consuming parts of local SEO management.",
      "The biggest advantage of switching is NNH AI Studio's AI review response system. Instead of manually responding to every review or using templates, the AI learns your brand voice and generates personalized replies in seconds. Combined with AI-generated GBP posts and predictive analytics, you get a tool that doesn't just track your local SEO — it actively improves it.",
      "NNH AI Studio also includes unlimited locations on all plans, geo-grid rank tracking, and real-time competitor monitoring with change alerts. These features either cost extra or aren't available at all with Localo, making NNH a more complete solution at a similar price point.",
    ],
    topFeatures: [
      {
        name: "AI Review Responses",
        description:
          "Generate personalized review replies that match your brand voice. The AI learns from your business DNA and improves over time.",
      },
      {
        name: "Geo-Grid Rank Tracking",
        description:
          "Track your local rankings across a geographic grid to understand exactly where you rank in your service area — not just for a single point.",
      },
      {
        name: "Competitor Change Alerts",
        description:
          "Get notified when competitors update their GBP listings, change hours, add new photos, or receive important reviews.",
      },
      {
        name: "AI-Powered Post Generation",
        description:
          "Create and schedule optimized Google Business Profile posts with AI assistance. Keep your profile active without the manual effort.",
      },
      {
        name: "Predictive Analytics",
        description:
          "See where your local rankings are heading with AI-powered predictions and actionable recommendations.",
      },
      {
        name: "Unlimited Locations",
        description:
          "Manage all your business locations from one dashboard without per-location fees. Perfect for agencies and multi-location businesses.",
      },
    ],
    pricingComparison:
      "NNH AI Studio starts at $19/month while Localo starts at $29/month, but NNH includes unlimited locations and AI features on every plan. With Localo, multi-location support and advanced features require upgrading to higher-priced plans.",
    ctaText: "Switch from Localo to NNH AI Studio",
  },

  "brightlocal-alternative": {
    tool: "BrightLocal",
    toolUrl: "https://www.brightlocal.com",
    metaTitle:
      "Best BrightLocal Alternative in 2026 — NNH AI Studio | AI Local SEO",
    metaDescription:
      "Looking for a BrightLocal alternative? NNH AI Studio offers AI review responses, unlimited locations, brand voice learning, and predictive analytics from $19/mo. Try free today.",
    heroTitle: "The Best BrightLocal Alternative for 2026",
    heroSubtitle:
      "Get AI-powered review responses, predictive analytics, and unlimited locations — all at a lower price than BrightLocal. No citation tracking, but smarter local SEO.",
    whySwitch: [
      "BrightLocal is one of the most established names in local SEO, and for good reason — their citation management, white-label reporting, and local search audits have served agencies well for years. But if you're finding that you spend more time configuring reports than actually improving your local presence, NNH AI Studio offers a more intelligent, automated approach.",
      "NNH AI Studio replaces manual workflows with AI automation. Instead of crafting review responses one by one, AI generates them in your brand voice. Instead of manually creating GBP posts, AI suggests and schedules optimized content. Instead of reading through analytics dashboards, AI surfaces insights and predictions proactively. The result is less time managing tools and more time growing your business.",
      "The pricing advantage is also worth noting: NNH AI Studio starts at $19/month with unlimited locations, while BrightLocal's comparable features start at $39/month with per-location limits. However, if citation management and white-label reporting are essential to your workflow, you may want to keep BrightLocal for those specific needs alongside NNH AI Studio.",
    ],
    topFeatures: [
      {
        name: "AI Review Responses",
        description:
          "BrightLocal doesn't offer AI review replies. NNH AI Studio generates brand-voice-matched responses for every review automatically.",
      },
      {
        name: "Business DNA (Brand Voice)",
        description:
          "A unique feature that teaches the AI your business personality, tone, and values — making all AI-generated content feel authentically yours.",
      },
      {
        name: "Predictive Analytics",
        description:
          "Go beyond historical reports. NNH AI Studio predicts where your local rankings are heading and recommends actions to improve.",
      },
      {
        name: "Unlimited Locations",
        description:
          "No per-location fees. Manage 1 or 100 locations on any plan. BrightLocal charges more as you add locations.",
      },
      {
        name: "Geo-Grid Tracking",
        description:
          "Visualize your rankings across a geographic grid instead of a single search point. Understand your true local visibility.",
      },
      {
        name: "Competitor Monitoring",
        description:
          "Real-time alerts when competitors change their GBP listings. BrightLocal offers competitor audits but not ongoing monitoring.",
      },
    ],
    pricingComparison:
      "NNH AI Studio starts at $19/month with unlimited locations. BrightLocal starts at $39/month for their Track plan, with Manage at $49/month and Grow at $59/month. For comparable features across multiple locations, NNH is typically 30-50% less expensive.",
    ctaText: "Switch from BrightLocal to NNH AI Studio",
  },

  "birdeye-alternative": {
    tool: "Birdeye",
    toolUrl: "https://birdeye.com",
    metaTitle:
      "Best Birdeye Alternative in 2026 — NNH AI Studio | Affordable Local SEO",
    metaDescription:
      "Looking for an affordable Birdeye alternative? NNH AI Studio delivers AI review responses, GBP management, and local SEO from $19/mo — not $299/mo. Try free today.",
    heroTitle: "The Best Birdeye Alternative That Won't Break the Bank",
    heroSubtitle:
      "Get powerful AI-driven local SEO and review management starting at $19/month — not $299+/month. NNH AI Studio delivers the local SEO features you need without the enterprise price tag.",
    whySwitch: [
      "Birdeye is a powerful customer experience platform, but for many local businesses, it's overkill. If you're paying $299+ per month primarily for review management and local SEO features, you're likely subsidizing messaging, survey, and payment tools you don't use. NNH AI Studio gives you focused local SEO power at a tenth of the price.",
      "NNH AI Studio's AI capabilities actually surpass Birdeye in the local SEO space. While Birdeye offers AI-assisted review suggestions, NNH AI Studio's Business DNA feature learns your brand personality over time and generates increasingly personalized responses. Add geo-grid rank tracking, competitor change alerts, and predictive analytics, and you get a more intelligent local SEO platform.",
      "The cost savings are substantial. A business managing 5 locations could save $1,000+ per month by switching from Birdeye to NNH AI Studio — while gaining access to AI features Birdeye doesn't offer. For SMBs and agencies watching their budget, this makes NNH AI Studio the clear choice for local SEO specifically.",
    ],
    topFeatures: [
      {
        name: "90% Lower Starting Price",
        description:
          "NNH AI Studio starts at $19/month with unlimited locations. Birdeye's custom pricing typically starts at $299+/month per location.",
      },
      {
        name: "AI Brand Voice Learning",
        description:
          "NNH AI Studio's Business DNA learns your unique brand personality, generating review responses and posts that sound authentically you.",
      },
      {
        name: "Geo-Grid Rank Tracking",
        description:
          "Track local rankings across a geographic grid — a feature Birdeye doesn't offer. See exactly where you rank in every part of your service area.",
      },
      {
        name: "Competitor Change Alerts",
        description:
          "Real-time notifications when competitors update their profiles. Stay ahead without constant manual monitoring.",
      },
      {
        name: "AI-Powered Post Scheduling",
        description:
          "Generate and schedule optimized GBP posts with AI. Keep your profile fresh and engaging without the manual effort.",
      },
      {
        name: "Predictive Analytics",
        description:
          "AI-driven predictions about your local ranking trajectory with actionable recommendations to improve performance.",
      },
    ],
    pricingComparison:
      "NNH AI Studio starts at $19/month with unlimited locations and all AI features included. Birdeye uses custom enterprise pricing that typically starts at $299+/month per location with annual contract requirements. For local SEO specifically, NNH AI Studio delivers more at a fraction of the cost.",
    ctaText: "Switch from Birdeye to NNH AI Studio",
  },
};

export function getAlternativeBySlug(
  slug: string,
): AlternativeData | undefined {
  return alternatives[slug];
}

export function getAllAlternativeSlugs(): string[] {
  return Object.keys(alternatives);
}
