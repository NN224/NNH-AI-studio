"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Globe,
  Settings,
  Star,
  MapPin,
  FileText,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  Download,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale } from "next-intl";
import {
  formatSeoChecklistTemplate,
  getSeoChecklistUiCopy,
} from "@/lib/seo-checklist-ui";
import { formatLocaleDate } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface ChecklistItem {
  id: string;
  label: string;
  howTo: string;
}

interface ChecklistCategory {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: ChecklistItem[];
}

// ═══════════════════════════════════════════════════════════════
// CHECKLIST DATA — 50 items across 6 categories
// ═══════════════════════════════════════════════════════════════

const CHECKLIST_CATEGORIES: ChecklistCategory[] = [
  {
    id: "gbp",
    title: "Google Business Profile",
    icon: Building2,
    items: [
      {
        id: "gbp-claim",
        label: "Claim and verify your Google Business Profile",
        howTo:
          "Go to business.google.com, search for your business, and follow the verification process. Verification can be done via postcard, phone, email, or video depending on your business type.",
      },
      {
        id: "gbp-info",
        label: "Complete all business information fields",
        howTo:
          "Fill in every field: business name, address, phone, website, hours, description, and attributes. Completeness signals to Google that your listing is trustworthy.",
      },
      {
        id: "gbp-primary-cat",
        label: "Set the most specific primary category",
        howTo:
          "Choose the most specific category that describes your core business. This is the #1 ranking factor for local search. Avoid generic categories when specific ones exist.",
      },
      {
        id: "gbp-secondary-cat",
        label: "Add 2-5 relevant secondary categories",
        howTo:
          "Add categories for additional services you offer. Don't add irrelevant categories — this can hurt rankings. Review competitor categories for ideas.",
      },
      {
        id: "gbp-description",
        label: "Write a keyword-rich 750-character description",
        howTo:
          "Include your main services, location, unique selling points, and relevant keywords naturally. Don't keyword stuff. Focus on what makes your business special.",
      },
      {
        id: "gbp-photos",
        label: "Upload 10+ high-quality business photos",
        howTo:
          "Include exterior (3+), interior (3+), team photos, product/service photos, and action shots. Businesses with 100+ photos get 520% more calls. Update monthly.",
      },
      {
        id: "gbp-posts",
        label: "Publish Google Posts at least weekly",
        howTo:
          "Share updates, offers, events, and news. Posts expire after 7 days, so post weekly. Include a call-to-action and an image in every post.",
      },
      {
        id: "gbp-qa",
        label: "Pre-populate Q&A with common questions",
        howTo:
          "Add 5-10 frequently asked questions with detailed answers. You can ask and answer your own questions. Monitor for new questions and respond promptly.",
      },
      {
        id: "gbp-messaging",
        label: "Enable messaging and respond within 24 hours",
        howTo:
          "Turn on messaging in your GBP dashboard. Set up auto-responses for common queries. Aim for sub-24-hour response times to maintain the feature.",
      },
      {
        id: "gbp-products",
        label: "Add products or services with descriptions and prices",
        howTo:
          "List your key products/services with descriptions, prices, and photos. This gives Google more content to match with search queries and helps customers.",
      },
    ],
  },
  {
    id: "onpage",
    title: "On-Page SEO",
    icon: Globe,
    items: [
      {
        id: "onpage-titles",
        label: "Include city/area name in title tags",
        howTo:
          "Add your primary location to page titles, e.g., 'Best Pizza in Dubai | Joe's Pizza'. Keep titles under 60 characters and make each page title unique.",
      },
      {
        id: "onpage-meta",
        label: "Write unique meta descriptions for each page",
        howTo:
          "Include your location and a compelling call-to-action. Keep under 155 characters. Each page should have a unique meta description that accurately describes the content.",
      },
      {
        id: "onpage-h1",
        label: "Use H1 tags with local keywords",
        howTo:
          "Each page should have exactly one H1 tag that includes your location and primary keyword. Example: 'Professional Plumbing Services in Dubai Marina'.",
      },
      {
        id: "onpage-nap",
        label: "Display NAP (Name, Address, Phone) on every page",
        howTo:
          "Add your business name, address, and phone number to the header or footer of every page. Ensure it matches your GBP listing exactly — character for character.",
      },
      {
        id: "onpage-schema",
        label: "Add LocalBusiness schema markup",
        howTo:
          "Implement Schema.org LocalBusiness structured data on your homepage. Include name, address, phone, hours, geo coordinates, and business type. Test with Google's Rich Results Test.",
      },
      {
        id: "onpage-mobile",
        label: "Ensure fully mobile-friendly design",
        howTo:
          "Test with Google's Mobile-Friendly Test. Ensure tap targets are large enough, text is readable without zooming, and no horizontal scrolling is needed.",
      },
      {
        id: "onpage-speed",
        label: "Achieve page load speed under 3 seconds",
        howTo:
          "Optimize images (WebP format), minify CSS/JS, enable browser caching, use a CDN, and lazy load below-fold content. Test with Google PageSpeed Insights.",
      },
      {
        id: "onpage-links",
        label: "Build internal linking structure",
        howTo:
          "Link related pages to each other using descriptive anchor text. Create a logical site structure with category pages linking to individual service/product pages.",
      },
      {
        id: "onpage-local-content",
        label: "Create location-specific content",
        howTo:
          "Write content that references local landmarks, events, neighborhoods, and community involvement. This helps Google understand your local relevance.",
      },
      {
        id: "onpage-contact",
        label: "Have a detailed contact page with embedded map",
        howTo:
          "Include full NAP, embedded Google Map, driving directions, parking info, public transit options, and a contact form. Add LocalBusiness schema to this page.",
      },
    ],
  },
  {
    id: "technical",
    title: "Technical SEO",
    icon: Settings,
    items: [
      {
        id: "tech-ssl",
        label: "Install SSL certificate (HTTPS)",
        howTo:
          "Ensure your site uses HTTPS everywhere. Get a free SSL certificate from Let's Encrypt or your hosting provider. Redirect all HTTP URLs to HTTPS.",
      },
      {
        id: "tech-responsive",
        label: "Fully responsive across all devices",
        howTo:
          "Test on multiple screen sizes: mobile, tablet, desktop. Use responsive design frameworks. Ensure images scale properly and navigation works on touch devices.",
      },
      {
        id: "tech-pagespeed",
        label: "Pass Core Web Vitals (LCP, FID, CLS)",
        howTo:
          "LCP under 2.5s, FID under 100ms, CLS under 0.1. Optimize largest contentful paint with image optimization and server response times. Minimize layout shifts.",
      },
      {
        id: "tech-sitemap",
        label: "Submit XML sitemap to Google Search Console",
        howTo:
          "Generate an XML sitemap with all important pages. Submit it via Google Search Console. Keep it updated as you add/remove pages. Ensure no broken URLs.",
      },
      {
        id: "tech-robots",
        label: "Configure robots.txt correctly",
        howTo:
          "Allow search engines to crawl important pages. Block admin, login, and duplicate content pages. Don't accidentally block CSS/JS files needed for rendering.",
      },
      {
        id: "tech-broken",
        label: "Fix all broken links (404 errors)",
        howTo:
          "Use Google Search Console or tools like Screaming Frog to find broken links. Set up 301 redirects for moved pages. Fix or remove internal links to deleted pages.",
      },
      {
        id: "tech-structured",
        label: "Implement structured data for all relevant content",
        howTo:
          "Add schema markup for: LocalBusiness, Product, Service, FAQ, Review, Event, and BreadcrumbList. Test with Google's Rich Results Test tool.",
      },
      {
        id: "tech-cwv",
        label: "Optimize images (WebP, lazy loading, alt text)",
        howTo:
          "Convert images to WebP format. Add descriptive alt text with local keywords. Implement lazy loading for below-fold images. Set explicit width/height to prevent CLS.",
      },
    ],
  },
  {
    id: "reviews",
    title: "Reviews & Reputation",
    icon: Star,
    items: [
      {
        id: "rev-count",
        label: "Maintain 20+ Google reviews",
        howTo:
          "Ask satisfied customers for reviews via email, SMS, or in-person. Make it easy with a direct review link. Aim for a steady flow of new reviews rather than large batches.",
      },
      {
        id: "rev-rating",
        label: "Maintain 4.0+ star average rating",
        howTo:
          "Focus on delivering great customer experiences. Address negative feedback quickly. Don't incentivize reviews — it violates Google's policies.",
      },
      {
        id: "rev-respond",
        label: "Respond to ALL reviews within 48 hours",
        howTo:
          "Thank positive reviewers specifically. For negative reviews: apologize, acknowledge the issue, offer to resolve offline. Keep responses professional and personalized.",
      },
      {
        id: "rev-strategy",
        label: "Implement a review generation strategy",
        howTo:
          "Create a systematic process: follow up with customers post-purchase, use email/SMS automation, train staff to ask for reviews, and create review request cards or QR codes.",
      },
      {
        id: "rev-monitor",
        label: "Monitor brand mentions across the web",
        howTo:
          "Set up Google Alerts for your business name. Monitor social media mentions. Use tools like Mention or Brand24 to track online conversations about your business.",
      },
      {
        id: "rev-negative",
        label: "Have a process for handling negative reviews",
        howTo:
          "Respond within 24 hours. Acknowledge the issue, apologize sincerely, take the conversation offline. Follow up to resolve. Never argue publicly.",
      },
      {
        id: "rev-widgets",
        label: "Display reviews/testimonials on your website",
        howTo:
          "Embed Google reviews on your homepage and service pages. Use a reviews widget or manually curate testimonials. Include reviewer names and star ratings for credibility.",
      },
      {
        id: "rev-diversify",
        label: "Get reviews on multiple platforms",
        howTo:
          "Don't rely only on Google. Get reviews on Yelp, Facebook, industry-specific sites (TripAdvisor, Healthgrades, etc.), and your website. Diversity signals trust.",
      },
    ],
  },
  {
    id: "citations",
    title: "Citations & Directories",
    icon: MapPin,
    items: [
      {
        id: "cit-nap",
        label: "Ensure 100% NAP consistency across all listings",
        howTo:
          "Audit all online listings for your exact business name, address, and phone number. Even small differences (St. vs Street, Suite vs Ste) can hurt rankings.",
      },
      {
        id: "cit-top20",
        label: "List on top 20 general directories",
        howTo:
          "Submit to: Google, Bing Places, Apple Maps, Yelp, Facebook, Yellow Pages, BBB, Foursquare, Hotfrog, Manta, Angi, MapQuest, and more. Keep all listings updated.",
      },
      {
        id: "cit-industry",
        label: "List on industry-specific directories",
        howTo:
          "Find directories specific to your industry (e.g., TripAdvisor for hospitality, Healthgrades for medical, Avvo for legal). These carry extra authority for local search.",
      },
      {
        id: "cit-local",
        label: "Join local chamber of commerce and business groups",
        howTo:
          "Get listed on your local chamber of commerce website. Join local business associations. These provide authoritative local backlinks and citations.",
      },
      {
        id: "cit-aggregators",
        label: "Submit to data aggregators",
        howTo:
          "Submit your business data to major aggregators like Data Axle, Localeze, Foursquare, and Factual. These feed data to hundreds of smaller directories.",
      },
      {
        id: "cit-duplicates",
        label: "Find and remove duplicate listings",
        howTo:
          "Search for your business on Google Maps and major directories. Claim and merge or delete any duplicate listings. Duplicates confuse Google and split your ranking power.",
      },
      {
        id: "cit-monitor",
        label: "Monitor listings for accuracy quarterly",
        howTo:
          "Set a quarterly reminder to check all listings. Use tools like Moz Local or BrightLocal to monitor changes. Update immediately if you change address, phone, or hours.",
      },
    ],
  },
  {
    id: "content",
    title: "Content & Blog",
    icon: FileText,
    items: [
      {
        id: "content-blog",
        label: "Publish local blog posts at least monthly",
        howTo:
          "Write about local events, industry news, community involvement, and helpful tips. Include local keywords naturally. Aim for 800+ words per post with images.",
      },
      {
        id: "content-city",
        label: "Create city/neighborhood landing pages",
        howTo:
          "If you serve multiple areas, create unique pages for each with specific content about that area. Include local landmarks, driving directions, and area-specific services.",
      },
      {
        id: "content-service",
        label: "Create detailed service area pages",
        howTo:
          "Create a page for each major service with local keywords, pricing, FAQs, testimonials, and before/after photos. Link these from your main services page.",
      },
      {
        id: "content-cases",
        label: "Publish local case studies or success stories",
        howTo:
          "Share real customer success stories (with permission). Include the problem, solution, and results. Mention the customer's location and specific services used.",
      },
      {
        id: "content-events",
        label: "Cover local events and community involvement",
        howTo:
          "Blog about local events you sponsor, attend, or host. Share community involvement stories. This builds local relevance and creates natural local backlinks.",
      },
      {
        id: "content-faq",
        label: "Build a comprehensive FAQ page",
        howTo:
          "Answer 15-20 common customer questions. Use FAQPage schema markup. Include location-specific questions. Keep answers concise but thorough.",
      },
      {
        id: "content-video",
        label: "Create video content (tours, testimonials, how-tos)",
        howTo:
          "Film business tours, customer testimonials, and how-to guides. Upload to YouTube with local keywords in titles/descriptions. Embed on your website.",
      },
    ],
  },
];

const TOTAL_ITEMS = CHECKLIST_CATEGORIES.reduce(
  (sum, cat) => sum + cat.items.length,
  0,
);

const STORAGE_KEY = "nnh-seo-checklist";

// ═══════════════════════════════════════════════════════════════
// PDF GENERATION
// ═══════════════════════════════════════════════════════════════

async function generateChecklistPdf(
  checkedItems: Set<string>,
  locale: string,
): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getSeoChecklistUiCopy(contentLocale);

  // Header
  doc.setFillColor(15, 15, 15);
  doc.rect(0, 0, pageWidth, 45, "F");
  doc.setTextColor(255, 107, 0);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("NNH AI Studio", 20, y + 5);
  doc.setTextColor(200, 200, 200);
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(copy.pdf.title, 20, y + 15);

  // Date and progress
  y = 55;
  const totalChecked = checkedItems.size;
  const percentage = Math.round((totalChecked / TOTAL_ITEMS) * 100);
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(10);
  doc.text(
    `${copy.pdf.dateLabel}: ${formatLocaleDate(new Date(), locale)}`,
    20,
    y,
  );
  doc.text(
    `${copy.pdf.progressLabel}: ${totalChecked}/${TOTAL_ITEMS} (${percentage}%)`,
    20,
    y + 6,
  );

  // Overall score box
  y = 75;
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(20, y - 5, pageWidth - 40, 20, 3, 3, "F");
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(`${copy.pdf.overallProgressLabel}: ${percentage}%`, 30, y + 7);

  // Sections
  y = 100;
  for (const category of CHECKLIST_CATEGORIES) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    const catChecked = category.items.filter((item) =>
      checkedItems.has(item.id),
    ).length;
    const catPct = Math.round((catChecked / category.items.length) * 100);

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(
      `${category.title} — ${catPct}% (${catChecked}/${category.items.length})`,
      20,
      y,
    );
    y += 8;

    for (const item of category.items) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }

      const isChecked = checkedItems.has(item.id);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      if (isChecked) {
        doc.setTextColor(22, 163, 74);
        const lines = doc.splitTextToSize(`✓ ${item.label}`, pageWidth - 50);
        doc.text(lines, 25, y);
        y += lines.length * 5;
      } else {
        doc.setTextColor(220, 38, 38);
        const lines = doc.splitTextToSize(`✗ ${item.label}`, pageWidth - 50);
        doc.text(lines, 25, y);
        y += lines.length * 5;
      }
      y += 2;
    }
    y += 6;
  }

  // Footer CTA
  if (y > 240) {
    doc.addPage();
    y = 20;
  }
  y += 10;
  doc.setDrawColor(255, 107, 0);
  doc.setLineWidth(0.5);
  doc.line(20, y, pageWidth - 20, y);
  y += 10;
  doc.setTextColor(255, 107, 0);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(copy.pdf.automateTitle, 20, y);
  y += 7;
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(copy.pdf.automateDescription, 20, y);
  y += 6;
  doc.setTextColor(59, 130, 246);
  doc.textWithLink(copy.pdf.visitLink, 20, y, { url: "https://nnh.ae" });

  doc.save(copy.pdf.fileName);
}

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════

export function SeoChecklistClient(): React.ReactElement {
  const locale = useLocale();
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getSeoChecklistUiCopy(contentLocale);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    new Set(),
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null && saved !== "") {
        const parsed = JSON.parse(saved) as string[];
        setCheckedItems(new Set(parsed));
      }
    } catch {
      // Ignore parse errors
    }
    setIsHydrated(true);
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...checkedItems]));
  }, [checkedItems, isHydrated]);

  const overallProgress = useMemo(
    () => Math.round((checkedItems.size / TOTAL_ITEMS) * 100),
    [checkedItems],
  );

  const toggleItem = useCallback((id: string) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleHowTo = useCallback((id: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleCategory = useCallback((id: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setCheckedItems(new Set());
    setExpandedItems(new Set());
    setShowResetConfirm(false);
  }, []);

  const handleExportPdf = useCallback(() => {
    void generateChecklistPdf(checkedItems, locale);
  }, [checkedItems, locale]);

  const progressColor = useMemo(() => {
    if (overallProgress >= 66) return "bg-emerald-500";
    if (overallProgress >= 33) return "bg-yellow-500";
    return "bg-red-500";
  }, [overallProgress]);

  const progressTextColor = useMemo(() => {
    if (overallProgress >= 66) return "text-emerald-400";
    if (overallProgress >= 33) return "text-yellow-400";
    return "text-red-400";
  }, [overallProgress]);

  return (
    <section className="pt-32 pb-20 px-6">
      <motion.div
        className="max-w-3xl mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Hero */}
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            {formatSeoChecklistTemplate(copy.heroBadge, { count: TOTAL_ITEMS })}
          </span>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            {copy.heroTitle}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-600">
              {copy.heroHighlight}
            </span>
          </h1>
          <p className="text-lg text-zinc-400 max-w-lg mx-auto leading-relaxed">
            {formatSeoChecklistTemplate(copy.heroDescription, {
              count: TOTAL_ITEMS,
            })}
          </p>
        </div>

        {/* Overall Progress */}
        <div className="mb-8 p-5 rounded-xl border border-zinc-800 bg-zinc-900/30">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-white">
              {copy.overallProgress}
            </span>
            <span className={`text-sm font-bold ${progressTextColor}`}>
              {checkedItems.size} / {TOTAL_ITEMS} ({overallProgress}%)
            </span>
          </div>
          <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${progressColor}`}
              initial={{ width: 0 }}
              animate={{ width: `${overallProgress}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
          <div className="flex items-center justify-between mt-3">
            <div className="flex gap-2">
              <Button
                onClick={handleExportPdf}
                variant="outline"
                size="sm"
                className="border-zinc-700 text-zinc-300 hover:border-orange-500/40 text-xs h-8"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                {copy.exportPdf}
              </Button>
              <Button
                onClick={() => {
                  setShowResetConfirm(true);
                }}
                variant="ghost"
                size="sm"
                className="text-zinc-500 hover:text-red-400 text-xs h-8"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                {copy.reset}
              </Button>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-4">
          {CHECKLIST_CATEGORIES.map((category) => {
            const Icon = category.icon;
            const catChecked = category.items.filter((item) =>
              checkedItems.has(item.id),
            ).length;
            const catPct = Math.round(
              (catChecked / category.items.length) * 100,
            );
            const isCollapsed = collapsedCategories.has(category.id);
            const catColor =
              catPct >= 66
                ? "text-emerald-400"
                : catPct >= 33
                  ? "text-yellow-400"
                  : catPct > 0
                    ? "text-red-400"
                    : "text-zinc-600";

            return (
              <div
                key={category.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/30 overflow-hidden"
              >
                {/* Category Header */}
                <button
                  onClick={() => toggleCategory(category.id)}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-zinc-800/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-zinc-800/80 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-zinc-400" />
                    </div>
                    <div className="text-left">
                      <span className="font-medium text-white block">
                        {category.title}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {formatSeoChecklistTemplate(copy.completed, {
                          done: catChecked,
                          total: category.items.length,
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium ${catColor}`}>
                      {catPct}%
                    </span>
                    {isCollapsed ? (
                      <ChevronDown className="w-4 h-4 text-zinc-500" />
                    ) : (
                      <ChevronUp className="w-4 h-4 text-zinc-500" />
                    )}
                  </div>
                </button>

                {/* Category Progress Bar */}
                <div className="px-5 pb-1">
                  <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${
                        catPct >= 66
                          ? "bg-emerald-500"
                          : catPct >= 33
                            ? "bg-yellow-500"
                            : "bg-red-500"
                      }`}
                      animate={{ width: `${catPct}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>

                {/* Items */}
                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="divide-y divide-zinc-800/30">
                        {category.items.map((item) => {
                          const isChecked = checkedItems.has(item.id);
                          const isExpanded = expandedItems.has(item.id);

                          return (
                            <div key={item.id}>
                              <div className="flex items-start gap-3 px-5 py-3.5">
                                <button
                                  onClick={() => {
                                    toggleItem(item.id);
                                  }}
                                  className="flex-shrink-0 mt-0.5"
                                >
                                  <motion.div whileTap={{ scale: 0.85 }}>
                                    {isChecked ? (
                                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                    ) : (
                                      <Circle className="w-5 h-5 text-zinc-600" />
                                    )}
                                  </motion.div>
                                </button>
                                <div className="flex-1 min-w-0">
                                  <button
                                    onClick={() => toggleItem(item.id)}
                                    className="text-left"
                                  >
                                    <span
                                      className={`text-sm leading-relaxed ${
                                        isChecked
                                          ? "text-zinc-300 line-through decoration-zinc-600"
                                          : "text-zinc-400"
                                      }`}
                                    >
                                      {item.label}
                                    </span>
                                  </button>
                                </div>
                                <button
                                  onClick={() => {
                                    toggleHowTo(item.id);
                                  }}
                                  className="flex-shrink-0 text-zinc-600 hover:text-zinc-400 transition-colors"
                                  title={copy.howTo}
                                >
                                  <Info className="w-4 h-4" />
                                </button>
                              </div>
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mx-5 mb-3 p-3 bg-zinc-800/30 rounded-lg">
                                      <p className="text-xs text-zinc-400 leading-relaxed">
                                        <span className="text-orange-400 font-medium">
                                          {copy.howToPrefix}
                                        </span>{" "}
                                        {item.howTo}
                                      </p>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* CTA Section */}
        <div className="mt-12 rounded-2xl border border-border bg-gradient-to-br from-orange-500/5 to-transparent p-8 md:p-10 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-orange-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">
            {copy.ctaTitle}
          </h3>
          <p className="text-zinc-400 max-w-lg mx-auto mb-6 leading-relaxed">
            {copy.ctaDescription}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/signup">
              <Button
                size="lg"
                className="h-12 px-8 bg-orange-500 hover:bg-orange-600 text-white font-semibold"
              >
                {copy.ctaPrimary}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/features">
              <Button
                size="lg"
                variant="ghost"
                className="h-12 px-8 text-zinc-400 hover:text-white"
              >
                {copy.ctaSecondary}
              </Button>
            </Link>
          </div>
        </div>

        {/* Reset Confirmation Modal */}
        <AnimatePresence>
          {showResetConfirm && (
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
              >
                <h4 className="text-lg font-semibold text-white mb-2">
                  {copy.resetTitle}
                </h4>
                <p className="text-sm text-zinc-400 mb-4">
                  {copy.resetDescription}
                </p>
                <div className="flex gap-2">
                  <Button
                    onClick={handleReset}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white"
                  >
                    {copy.resetAll}
                  </Button>
                  <Button
                    onClick={() => {
                      setShowResetConfirm(false);
                    }}
                    variant="ghost"
                    className="flex-1 text-zinc-400 hover:text-white"
                  >
                    {copy.cancel}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
