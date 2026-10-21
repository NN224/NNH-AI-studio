export type FeatureRating = "yes" | "no" | "partial" | "coming-soon" | string;

export interface Feature {
  name: string;
  nnh: FeatureRating;
  competitor: FeatureRating;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface ComparisonData {
  competitor: string;
  competitorUrl: string;
  tagline: string;
  metaDescription: string;
  heroSubtitle: string;
  features: Feature[];
  nnhPricing: string;
  competitorPricing: string;
  keyDifferences: string[];
  whoShouldChooseNnh: string;
  whoShouldChooseCompetitor: string;
  faqs: FAQItem[];
}

export const comparisons: Record<string, ComparisonData> = {
  "nnh-vs-localo": {
    competitor: "Localo",
    competitorUrl: "https://localo.com",
    tagline:
      "AI-powered local SEO with deeper GBP management vs keyword-focused local ranking tools",
    metaDescription:
      "Looking for a Localo alternative? Compare NNH AI Studio vs Localo for local SEO, GBP management, AI review responses, and multi-location support. See which tool is better for your business in 2026.",
    heroSubtitle:
      "Both tools help local businesses rank higher, but they take different approaches. See how NNH AI Studio's AI-first platform compares to Localo's keyword-focused toolkit.",
    features: [
      {
        name: "GBP Management",
        nnh: "Full dashboard with AI optimization",
        competitor: "Basic profile editing",
      },
      {
        name: "AI Review Responses",
        nnh: "AI-generated replies with brand voice learning",
        competitor: "Template-based suggestions",
      },
      {
        name: "Multi-location Support",
        nnh: "Unlimited locations on all plans",
        competitor: "Limited by plan tier",
      },
      {
        name: "Competitor Analysis",
        nnh: "Real-time tracking with change alerts",
        competitor: "Basic competitor comparison",
      },
      {
        name: "Analytics & Reporting",
        nnh: "AI-powered insights with predictions",
        competitor: "Standard ranking reports",
      },
      {
        name: "Post Scheduling",
        nnh: "AI-generated posts with scheduling",
        competitor: "Manual post creation",
      },
      {
        name: "Pricing (Starting)",
        nnh: "From $19/mo",
        competitor: "From $29/mo",
      },
      {
        name: "API Access",
        nnh: "Coming soon",
        competitor: "no",
      },
      {
        name: "Geo-Grid Rank Tracking",
        nnh: "Built-in grid tracking",
        competitor: "Keyword rank tracking only",
      },
      {
        name: "Business DNA / Brand Voice",
        nnh: "AI learns your brand personality",
        competitor: "no",
      },
    ],
    nnhPricing:
      "NNH AI Studio starts at $19/month with a free trial. All plans include AI review responses, GBP management, and competitor tracking. No credit card required to start.",
    competitorPricing:
      "Localo offers plans starting at $29/month for a single location. Higher-tier plans unlock additional keywords and competitor tracking. They offer a 7-day free trial.",
    keyDifferences: [
      "The biggest difference between NNH AI Studio and Localo lies in their approach to local SEO. NNH AI Studio is built around AI-first automation — from generating review responses that match your brand voice, to predicting ranking trends and creating optimized GBP posts. Localo, on the other hand, focuses primarily on keyword tracking and local ranking visibility, making it a solid choice for businesses that want a straightforward SEO tool without the AI layer.",
      "When it comes to multi-location management, NNH AI Studio offers unlimited locations across all plans, which is a major advantage for agencies and franchise businesses. Localo's multi-location support is more restrictive, with limits based on your subscription tier. If you manage more than a handful of locations, this pricing difference adds up quickly.",
      "NNH AI Studio also includes built-in geo-grid rank tracking, competitor change monitoring with alerts, and a unique Business DNA feature that teaches the AI your brand personality over time. These features don't have direct equivalents in Localo, making NNH the stronger choice for businesses that want an all-in-one intelligent local SEO platform rather than a traditional rank tracker.",
    ],
    whoShouldChooseNnh:
      "Choose NNH AI Studio if you want an AI-powered all-in-one platform for managing your Google Business Profile. It's ideal for businesses and agencies that need automated review responses, AI-generated posts, competitor monitoring, and predictive analytics — all in one dashboard. If you manage multiple locations or want your tools to learn your brand voice, NNH is the better fit.",
    whoShouldChooseCompetitor:
      "Choose Localo if your primary focus is local keyword rank tracking and you prefer a more traditional, straightforward SEO tool. Localo is a solid option for single-location businesses that want to monitor their local search visibility without needing AI automation. It's also a good choice if you're already familiar with keyword-centric SEO workflows and don't need review management features.",
    faqs: [
      {
        question: "Is NNH AI Studio really a good alternative to Localo?",
        answer:
          "Yes. NNH AI Studio covers everything Localo does for local SEO — keyword visibility, GBP management, and competitor insights — while adding AI-powered review responses, brand voice learning, predictive analytics, and geo-grid tracking. It's a more comprehensive solution for businesses serious about local SEO.",
      },
      {
        question: "Can I migrate from Localo to NNH AI Studio easily?",
        answer:
          "Absolutely. NNH AI Studio connects directly to your Google Business Profile, so there's no data to migrate. Simply sign up, connect your Google account, and your locations, reviews, and analytics will be available immediately.",
      },
      {
        question: "How does pricing compare between NNH AI Studio and Localo?",
        answer:
          "NNH AI Studio starts at $19/month while Localo starts at $29/month, but NNH includes unlimited locations and AI features on all plans. With Localo, you'll need higher-tier plans for multi-location support and additional features, which can make it more expensive as you scale.",
      },
      {
        question: "Does NNH AI Studio offer a free trial?",
        answer:
          "Yes! NNH AI Studio offers a free trial with no credit card required. You can explore all features including AI review responses, GBP management, and competitor tracking before committing to a paid plan.",
      },
    ],
  },

  "nnh-vs-brightlocal": {
    competitor: "BrightLocal",
    competitorUrl: "https://www.brightlocal.com",
    tagline:
      "Next-gen AI local SEO platform vs established local search marketing suite",
    metaDescription:
      "Comparing NNH AI Studio vs BrightLocal? See a detailed feature-by-feature breakdown of GBP management, AI reviews, pricing, and more. Find the best BrightLocal alternative for 2026.",
    heroSubtitle:
      "BrightLocal is a well-established local SEO suite. NNH AI Studio brings AI-first automation to the same space. Here's how they compare across features, pricing, and capabilities.",
    features: [
      {
        name: "GBP Management",
        nnh: "Full AI-optimized dashboard",
        competitor: "GBP audit and management tools",
      },
      {
        name: "AI Review Responses",
        nnh: "AI-generated with brand voice learning",
        competitor: "no",
      },
      {
        name: "Multi-location Support",
        nnh: "Unlimited locations on all plans",
        competitor: "yes",
      },
      {
        name: "Competitor Analysis",
        nnh: "Real-time tracking with change alerts",
        competitor: "Local search audit comparison",
      },
      {
        name: "Analytics & Reporting",
        nnh: "AI-powered insights with predictions",
        competitor: "Comprehensive white-label reports",
      },
      {
        name: "Post Scheduling",
        nnh: "AI-generated posts with scheduling",
        competitor: "partial",
      },
      {
        name: "Pricing (Starting)",
        nnh: "From $19/mo",
        competitor: "From $39/mo",
      },
      {
        name: "API Access",
        nnh: "Coming soon",
        competitor: "yes",
      },
      {
        name: "Citation Management",
        nnh: "no",
        competitor: "Built-in citation tracker & builder",
      },
      {
        name: "Business DNA / Brand Voice",
        nnh: "AI learns your brand personality",
        competitor: "no",
      },
    ],
    nnhPricing:
      "NNH AI Studio starts at $19/month with a free trial. Every plan includes AI review responses, GBP management, competitor tracking, and unlimited locations. Simple, transparent pricing with no hidden fees.",
    competitorPricing:
      "BrightLocal's plans start at $39/month (billed annually) for their Track plan. The Manage plan at $49/month adds GBP management features. Their Grow plan at $59/month includes citation building. Agency pricing is available for larger teams.",
    keyDifferences: [
      "BrightLocal has been a staple in the local SEO industry for years, and it shows in the breadth of their offering. They provide citation management, local search audits, white-label reporting, and a robust API — features that make them popular with SEO agencies. NNH AI Studio takes a different approach, focusing on AI-driven automation that reduces the manual work involved in local SEO management.",
      "The most significant gap between the two platforms is in AI capabilities. NNH AI Studio's AI review response system learns your brand voice over time and generates contextually appropriate replies, while BrightLocal doesn't offer AI-generated review responses at all. For businesses that receive dozens or hundreds of reviews monthly, this automation alone can save hours of work each week.",
      "Where BrightLocal excels is in its citation management and white-label reporting capabilities, which NNH AI Studio doesn't currently offer. If your workflow depends heavily on citation building and auditing, or you need branded client reports, BrightLocal remains the stronger choice for those specific needs. However, if AI automation, predictive analytics, and lower per-location costs matter more to you, NNH AI Studio delivers better value.",
    ],
    whoShouldChooseNnh:
      "Choose NNH AI Studio if you prioritize AI automation in your local SEO workflow. It's perfect for businesses and agencies that want AI-powered review management, intelligent post generation, predictive analytics, and competitive monitoring without the complexity of a traditional SEO suite. It's also more cost-effective for multi-location businesses thanks to unlimited locations on all plans.",
    whoShouldChooseCompetitor:
      "Choose BrightLocal if you need a comprehensive, established local SEO suite with citation management, white-label reporting, and API access. BrightLocal is particularly well-suited for SEO agencies that need branded reports for clients and depend on citation building as a core part of their workflow. Its longer track record also means a larger knowledge base and community support.",
    faqs: [
      {
        question: "Is NNH AI Studio a good BrightLocal alternative?",
        answer:
          "Yes, especially if you're looking for AI-powered features that BrightLocal doesn't offer. NNH AI Studio provides AI review responses, brand voice learning, geo-grid tracking, and predictive analytics. However, if you need citation management or white-label reports, BrightLocal may still be the better fit.",
      },
      {
        question: "How does NNH AI Studio's pricing compare to BrightLocal?",
        answer:
          "NNH AI Studio starts at $19/month with unlimited locations, while BrightLocal starts at $39/month with location limits. For multi-location businesses, NNH AI Studio is typically more cost-effective. Both offer free trials to test before committing.",
      },
      {
        question: "Does BrightLocal have AI features?",
        answer:
          "BrightLocal offers some automated reporting and audit features, but it doesn't have AI-generated review responses, AI post creation, or brand voice learning. These are areas where NNH AI Studio has a clear advantage.",
      },
      {
        question: "Can I use NNH AI Studio and BrightLocal together?",
        answer:
          "Yes! Some businesses use BrightLocal for citation management and reporting while using NNH AI Studio for AI-powered review management and GBP optimization. The two tools can complement each other depending on your needs.",
      },
    ],
  },

  "nnh-vs-birdeye": {
    competitor: "Birdeye",
    competitorUrl: "https://birdeye.com",
    tagline:
      "Focused AI-powered local SEO tool vs enterprise customer experience platform",
    metaDescription:
      "NNH AI Studio vs Birdeye: Compare features, pricing, and capabilities. Looking for a Birdeye alternative for local SEO? See why businesses are switching to NNH AI Studio in 2026.",
    heroSubtitle:
      "Birdeye is a broad customer experience platform covering reviews, messaging, and listings. NNH AI Studio is laser-focused on AI-powered local SEO. Here's how they stack up.",
    features: [
      {
        name: "GBP Management",
        nnh: "Full AI-optimized dashboard",
        competitor: "Listings management across directories",
      },
      {
        name: "AI Review Responses",
        nnh: "AI-generated with brand voice learning",
        competitor: "AI-assisted reply suggestions",
      },
      {
        name: "Multi-location Support",
        nnh: "Unlimited locations on all plans",
        competitor: "Enterprise pricing per location",
      },
      {
        name: "Competitor Analysis",
        nnh: "Real-time tracking with change alerts",
        competitor: "Benchmarking reports",
      },
      {
        name: "Analytics & Reporting",
        nnh: "AI-powered insights with predictions",
        competitor: "Review and reputation analytics",
      },
      {
        name: "Post Scheduling",
        nnh: "AI-generated posts with scheduling",
        competitor: "Social media posting",
      },
      {
        name: "Pricing (Starting)",
        nnh: "From $19/mo",
        competitor: "Custom pricing (est. $299+/mo)",
      },
      {
        name: "API Access",
        nnh: "Coming soon",
        competitor: "yes",
      },
      {
        name: "Messaging & Chat",
        nnh: "no",
        competitor: "Webchat, SMS, and messaging inbox",
      },
      {
        name: "Business DNA / Brand Voice",
        nnh: "AI learns your brand personality",
        competitor: "no",
      },
    ],
    nnhPricing:
      "NNH AI Studio starts at $19/month with a free trial. All plans include unlimited locations, AI review responses, competitor tracking, and predictive analytics. Transparent, affordable pricing designed for SMBs and agencies alike.",
    competitorPricing:
      "Birdeye uses custom enterprise pricing, typically starting around $299/month per location. Pricing varies based on the number of locations, features selected, and contract length. Annual contracts are usually required. This makes Birdeye significantly more expensive for most businesses.",
    keyDifferences: [
      "The fundamental difference between NNH AI Studio and Birdeye comes down to focus and pricing. NNH AI Studio is purpose-built for local SEO and Google Business Profile management with AI at its core. Birdeye is a much broader platform covering reviews, messaging, surveys, payments, and listings across multiple directories. If you need an all-in-one customer experience platform, Birdeye has more breadth. If you want deep, AI-powered local SEO specifically, NNH AI Studio is more focused and significantly more affordable.",
      "Pricing is perhaps the starkest difference. NNH AI Studio's $19/month starting price with unlimited locations makes it accessible to small businesses and agencies managing multiple clients. Birdeye's enterprise pricing model — often $299+ per location per month — puts it out of reach for many SMBs. For a business managing 5 locations, that's the difference between ~$19/month and potentially $1,500+/month.",
      "In terms of AI capabilities, NNH AI Studio's brand voice learning (Business DNA) and predictive analytics give it an edge in the intelligence department. While Birdeye offers AI-assisted review replies, NNH's system continuously learns your business personality and generates increasingly personalized responses over time. NNH also provides geo-grid rank tracking and competitor change alerts that Birdeye's platform doesn't focus on.",
    ],
    whoShouldChooseNnh:
      "Choose NNH AI Studio if you want a focused, affordable local SEO platform with cutting-edge AI capabilities. It's ideal for SMBs, local businesses, and agencies that need powerful GBP management, intelligent review responses, and competitive tracking without enterprise pricing. If local SEO is your primary concern, NNH gives you more relevant features at a fraction of the cost.",
    whoShouldChooseCompetitor:
      "Choose Birdeye if you need a comprehensive customer experience platform that goes beyond local SEO. Birdeye is a strong fit for enterprise businesses that want unified messaging (webchat, SMS, email), survey tools, payment processing, and multi-directory listing management in a single platform. If your budget supports enterprise pricing and you need these broader customer experience features, Birdeye delivers a more complete CX solution.",
    faqs: [
      {
        question: "Why is NNH AI Studio so much cheaper than Birdeye?",
        answer:
          "NNH AI Studio is focused specifically on local SEO and GBP management, which allows for lean, efficient pricing. Birdeye is a broader enterprise CX platform that includes messaging, surveys, payments, and more — features that drive up costs. If you only need local SEO tools, you're paying for features you don't use with Birdeye.",
      },
      {
        question: "Does NNH AI Studio have review management like Birdeye?",
        answer:
          "Yes! NNH AI Studio includes AI-powered review management with brand voice learning, which many users find more advanced than Birdeye's review tools. The key difference is NNH focuses specifically on Google reviews and GBP, while Birdeye covers reviews across many platforms.",
      },
      {
        question: "Can NNH AI Studio replace Birdeye for local businesses?",
        answer:
          "For local SEO and GBP management — absolutely. NNH AI Studio covers review responses, post scheduling, competitor tracking, and analytics at a fraction of the cost. However, if you depend on Birdeye's messaging, surveys, or payment features, you'd need separate tools for those.",
      },
      {
        question: "Is NNH AI Studio suitable for enterprise businesses?",
        answer:
          "Yes. NNH AI Studio supports unlimited locations and is used by agencies managing dozens of business profiles. While it doesn't have Birdeye's breadth of CX features, it provides deeper AI-powered local SEO capabilities that enterprise businesses value.",
      },
    ],
  },
};

export function getComparisonBySlug(slug: string): ComparisonData | undefined {
  return comparisons[slug];
}

export function getAllComparisonSlugs(): string[] {
  return Object.keys(comparisons);
}
