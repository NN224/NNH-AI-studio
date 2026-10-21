"use client";

import { useState, useMemo, useCallback } from "react";
import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  ImageIcon,
  Star,
  CalendarDays,
  Rocket,
  CheckCircle2,
  Circle,
  ArrowRight,
  ArrowLeft,
  Download,
  Mail,
  ChevronDown,
  ChevronUp,
  Sparkles,
  X,
  MapPin,
  RotateCcw,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale } from "next-intl";
import {
  BusinessAutocomplete,
  type BusinessDetails,
} from "@/components/tools/business-autocomplete";
import { ExternalLink } from "lucide-react";
import { formatLocaleDate, sanitizeUrl, toSafeFilename } from "@/lib/utils";
import { getGbpAuditUiCopy } from "@/lib/gbp-audit-ui";
import { calculateScore, inspectBusiness } from "@/lib/gbp-audit/scoring";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface AuditItem {
  id: string;
  label: string;
  weight: number;
  recommendation: string;
}

interface AuditSection {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: AuditItem[];
}

interface GradeInfo {
  grade: string;
  label: string;
  color: string;
  bg: string;
  ringColor: string;
  message: string;
}

type Step = "input" | "audit" | "results";

// ═══════════════════════════════════════════════════════════════
// AUDIT DATA — 20 items across 5 categories
// ═══════════════════════════════════════════════════════════════

const AUDIT_SECTIONS: AuditSection[] = [
  {
    id: "profile-basics",
    title: "Profile Basics",
    icon: Building2,
    items: [
      {
        id: "business-name",
        label: "Business name matches your real-world business name",
        weight: 5,
        recommendation:
          "Your Google Business Profile name should exactly match your real-world business name. Avoid keyword stuffing — it violates Google's guidelines and can get your profile suspended.",
      },
      {
        id: "primary-category",
        label: "Primary business category is set and accurate",
        weight: 5,
        recommendation:
          "Choose the most specific category that describes your core business. This is the #1 ranking factor for local search. For example, use 'Italian Restaurant' instead of just 'Restaurant'.",
      },
      {
        id: "secondary-categories",
        label: "2–5 additional categories are set",
        weight: 3,
        recommendation:
          "Add 2–5 secondary categories for additional services you offer. Don't add irrelevant categories — only ones that accurately describe what you do.",
      },
      {
        id: "business-description",
        label: "Business description is complete (750 characters)",
        weight: 4,
        recommendation:
          "Write a compelling 750-character description that includes your main services, location, and unique selling points. Include relevant keywords naturally — avoid keyword stuffing.",
      },
      {
        id: "nap-consistency",
        label: "Name, Address & Phone match other listings (NAP consistency)",
        weight: 5,
        recommendation:
          "Ensure your Name, Address, and Phone (NAP) are identical across all online directories — Google, Yelp, Facebook, Apple Maps, etc. Even small differences (St. vs Street) can hurt rankings.",
      },
    ],
  },
  {
    id: "visual-content",
    title: "Visual Content",
    icon: ImageIcon,
    items: [
      {
        id: "profile-photo",
        label: "Profile photo (logo) is uploaded and high quality",
        weight: 4,
        recommendation:
          "Upload a clear, high-quality logo (250×250px minimum) as your profile photo. This appears in search results and Google Maps — make it recognizable.",
      },
      {
        id: "cover-photo",
        label: "Cover photo is set and represents your business",
        weight: 3,
        recommendation:
          "Add an attractive cover photo showing your storefront, team, or best product. This is the first visual impression customers get — make it count.",
      },
      {
        id: "photo-count",
        label: "At least 10+ business photos are uploaded",
        weight: 4,
        recommendation:
          "Businesses with 100+ photos get 520% more calls than average. Start with at least 10 quality photos and keep adding new ones regularly.",
      },
      {
        id: "photo-variety",
        label: "Photos include exterior, interior, team & products",
        weight: 3,
        recommendation:
          "Google categorizes photos automatically. Include a variety: exterior (at least 3), interior (at least 3), team photos, and product/service images for comprehensive coverage.",
      },
    ],
  },
  {
    id: "reviews-engagement",
    title: "Reviews & Engagement",
    icon: Star,
    items: [
      {
        id: "review-count",
        label: "You have 20+ Google reviews",
        weight: 4,
        recommendation:
          "Reviews are a major ranking factor. Actively ask happy customers for reviews — businesses with 40+ reviews rank significantly higher in local search results.",
      },
      {
        id: "review-rating",
        label: "Average rating is 4.0 stars or higher",
        weight: 4,
        recommendation:
          "A rating above 4.0 stars builds trust and improves click-through rates. Focus on delivering consistently great experiences and address any service issues promptly.",
      },
      {
        id: "review-responses",
        label: "You respond to ALL reviews (positive and negative)",
        weight: 5,
        recommendation:
          "Responding to every review signals an active business to Google and builds trust with potential customers. Thank positive reviewers and professionally address negative ones.",
      },
      {
        id: "qa-section",
        label: "Q&A section has pre-populated answers",
        weight: 2,
        recommendation:
          "Pre-populate your Q&A section with 5–10 common questions and detailed answers. This provides valuable info to customers and adds keyword-rich content to your profile.",
      },
    ],
  },
  {
    id: "activity-updates",
    title: "Activity & Updates",
    icon: CalendarDays,
    items: [
      {
        id: "google-posts",
        label: "You publish Google Posts at least weekly",
        weight: 4,
        recommendation:
          "Regular Google Posts signal an active business. Post updates, offers, events, and news at least once a week. Posts expire after 7 days, so consistency is key.",
      },
      {
        id: "hours-accurate",
        label: "Business hours are accurate and up to date",
        weight: 5,
        recommendation:
          "Incorrect hours frustrate customers and lead to negative reviews. Keep regular hours updated, and promptly adjust if your schedule changes.",
      },
      {
        id: "special-hours",
        label: "Special hours are set for holidays",
        weight: 3,
        recommendation:
          "Set special hours for all upcoming holidays and events. Google proactively asks for holiday hours — confirming them improves your profile completeness and trust signals.",
      },
      {
        id: "products-services",
        label: "Products or services are listed with descriptions",
        weight: 3,
        recommendation:
          "List your products and services with detailed descriptions and prices. This gives Google more context about your business and helps customers make informed decisions.",
      },
    ],
  },
  {
    id: "advanced-optimization",
    title: "Advanced Optimization",
    icon: Rocket,
    items: [
      {
        id: "attributes",
        label: "Business attributes are filled in (accessibility, amenities)",
        weight: 3,
        recommendation:
          "Complete all available attributes: accessibility features, payment methods, amenities, health & safety measures, etc. These help you appear in filtered searches.",
      },
      {
        id: "website-link",
        label: "Website link is correct and uses UTM tracking",
        weight: 4,
        recommendation:
          "Ensure your website link works and add UTM parameters (e.g., ?utm_source=google&utm_medium=gbp) to track traffic from your Google Business Profile in analytics.",
      },
      {
        id: "messaging",
        label: "Messaging feature is enabled",
        weight: 2,
        recommendation:
          "Enable messaging to let customers contact you directly from your profile. Google tracks response times — aim to respond within 24 hours to maintain the feature.",
      },
      {
        id: "booking-link",
        label: "Booking or appointment link is set up",
        weight: 2,
        recommendation:
          "If you accept appointments or reservations, add a booking link. This reduces friction and makes it easy for customers to convert directly from your profile.",
      },
    ],
  },
];

const TOTAL_ITEMS = AUDIT_SECTIONS.reduce(
  (sum, section) => sum + section.items.length,
  0,
);

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

function getGradeInfo(percentage: number): GradeInfo {
  if (percentage >= 90)
    return {
      grade: "A+",
      label: "Excellent",
      color: "text-emerald-400",
      bg: "bg-emerald-400",
      ringColor: "stroke-emerald-400",
      message:
        "Your Google Business Profile is highly optimized! Keep up the great work and maintain your regular activity.",
    };
  if (percentage >= 75)
    return {
      grade: "B+",
      label: "Good",
      color: "text-blue-400",
      bg: "bg-blue-400",
      ringColor: "stroke-blue-400",
      message:
        "Your profile is performing well but has room for improvement. Focus on the recommendations below to boost your rankings.",
    };
  if (percentage >= 60)
    return {
      grade: "C",
      label: "Fair",
      color: "text-yellow-400",
      bg: "bg-yellow-400",
      ringColor: "stroke-yellow-400",
      message:
        "Your profile needs attention. Several key areas are missing optimization. Addressing the recommendations below could significantly improve your visibility.",
    };
  return {
    grade: "D",
    label: "Needs Work",
    color: "text-red-400",
    bg: "bg-red-400",
    ringColor: "stroke-red-400",
    message:
      "Your profile has significant gaps that are likely hurting your local search visibility. Start with the high-priority recommendations below.",
  };
}

function getSectionScore(
  section: AuditSection,
  checkedItems: Set<string>,
  inspectedItems: Set<string>,
): { percentage: number | null } {
  // Same rule as the overall score: a section nobody has looked at has no
  // percentage, rather than a red zero.
  const inspectedIds = section.items
    .filter((item) => inspectedItems.has(item.id))
    .map((item) => item.id);

  return {
    percentage: calculateScore({
      passed: checkedItems,
      inspected: new Set(inspectedIds),
    }),
  };
}

// ═══════════════════════════════════════════════════════════════
// SCORE CIRCLE COMPONENT
// ═══════════════════════════════════════════════════════════════

function ScoreCircle({
  percentage,
  gradeInfo,
}: {
  percentage: number;
  gradeInfo: GradeInfo;
}): React.ReactElement {
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative w-52 h-52">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="rgb(39 39 42)"
          strokeWidth="10"
        />
        <motion.circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className={gradeInfo.ringColor}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className={`text-5xl font-bold ${gradeInfo.color}`}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
        >
          {percentage}%
        </motion.span>
        <motion.span
          className="text-zinc-400 text-sm mt-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          {gradeInfo.grade} — {gradeInfo.label}
        </motion.span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PDF GENERATION
// ═══════════════════════════════════════════════════════════════

async function generatePdfReport(
  businessName: string,
  city: string,
  checkedItems: Set<string>,
  inspectedItems: Set<string>,
  score: number,
  gradeInfo: GradeInfo,
  locale: string,
  businessDetails?: BusinessDetails | null,
): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;
  const safeGoogleMapsUrl = sanitizeUrl(businessDetails?.googleMapsUrl);
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getGbpAuditUiCopy(contentLocale);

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
  doc.text(copy.pdf.reportTitle, 20, y + 15);

  // Business info
  y = 55;
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(10);
  doc.text(`${copy.pdf.businessLabel}: ${businessName}`, 20, y);
  doc.text(`${copy.pdf.locationLabel}: ${city}`, 20, y + 6);
  doc.text(
    `${copy.pdf.dateLabel}: ${formatLocaleDate(new Date(), locale)}`,
    20,
    y + 12,
  );

  if (businessDetails !== undefined && businessDetails !== null) {
    y += 6;
    if (
      businessDetails.rating !== undefined &&
      businessDetails.rating !== null
    ) {
      doc.text(
        `${copy.pdf.ratingLabel}: ${businessDetails.rating}/5 (${businessDetails.reviewCount ?? 0} ${copy.reviewCountSuffix})`,
        20,
        y + 12,
      );
      y += 6;
    }
    if (safeGoogleMapsUrl !== null) {
      doc.setTextColor(59, 130, 246);
      doc.textWithLink(copy.viewOnGoogleMaps, 20, y + 12, {
        url: safeGoogleMapsUrl,
      });
      doc.setTextColor(60, 60, 60);
    }
  }

  // Overall Score
  y = 80;
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(20, y - 5, pageWidth - 40, 30, 3, 3, "F");
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(`${copy.pdf.overallScoreLabel}: ${score}%`, 30, y + 8);
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${copy.pdf.gradeLabel}: ${gradeInfo.grade} (${gradeInfo.label})`,
    30,
    y + 18,
  );

  // Sections
  y = 120;
  for (const section of AUDIT_SECTIONS) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    const sectionScore = getSectionScore(section, checkedItems, inspectedItems);
    const sectionLabel =
      sectionScore.percentage === null
        ? "not checked"
        : `${sectionScore.percentage}%`;

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(`${section.title} — ${sectionLabel}`, 20, y);
    y += 8;

    for (const item of section.items) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }

      const isChecked = checkedItems.has(item.id);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      if (isChecked) {
        doc.setTextColor(22, 163, 74);
        doc.text(`✓ ${item.label}`, 25, y);
      } else {
        doc.setTextColor(220, 38, 38);
        doc.text(`✗ ${item.label}`, 25, y);
        y += 5;
        doc.setTextColor(100, 100, 100);
        doc.setFontSize(8);
        const lines = doc.splitTextToSize(
          `→ ${item.recommendation}`,
          pageWidth - 55,
        );
        doc.text(lines, 30, y);
        y += lines.length * 4;
      }
      y += 6;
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
  doc.textWithLink(copy.pdf.visitLink, 20, y, {
    url: "https://nnh.ae",
  });

  doc.save(`gbp-audit-${toSafeFilename(businessName, "business")}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ANIMATION VARIANTS
// ═══════════════════════════════════════════════════════════════

const pageVariants = {
  enter: { opacity: 0, x: 30 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -30 },
};

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════

export function GbpAuditClient(): React.ReactElement {
  const locale = useLocale();
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getGbpAuditUiCopy(contentLocale);
  const [step, setStep] = useState<Step>("input");
  const [businessName, setBusinessName] = useState("");
  const [city, setCity] = useState("");
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [expandedRecommendations, setExpandedRecommendations] = useState<
    Set<string>
  >(new Set());
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState("");
  const [selectedBusiness, setSelectedBusiness] =
    useState<BusinessDetails | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [autoCheckedItems, setAutoCheckedItems] = useState<Set<string>>(
    new Set(),
  );
  // Items we actually know the answer to: detected from Google, plus anything
  // the visitor has since answered by hand.
  const [inspectedItems, setInspectedItems] = useState<Set<string>>(new Set());

  // ── Computed values ──

  const score = useMemo(
    () => calculateScore({ passed: checkedItems, inspected: inspectedItems }),
    [checkedItems, inspectedItems],
  );

  // Nothing inspected yet means no honest number to show — and certainly not
  // a failing grade the visitor has done nothing to earn.
  const hasScore = score !== null;
  const displayScore = score ?? 0;

  const gradeInfo = useMemo(() => getGradeInfo(displayScore), [displayScore]);

  // Two very different piles: things we checked and found lacking, and things
  // nobody has checked yet. Only the first pile is a criticism.
  const { missingItems, uncheckedItems } = useMemo(() => {
    const missing: Array<AuditItem & { sectionTitle: string }> = [];
    const unchecked: Array<AuditItem & { sectionTitle: string }> = [];

    for (const section of AUDIT_SECTIONS) {
      for (const item of section.items) {
        if (checkedItems.has(item.id)) continue;
        const withSection = { ...item, sectionTitle: section.title };
        if (inspectedItems.has(item.id)) missing.push(withSection);
        else unchecked.push(withSection);
      }
    }

    const byWeight = (
      a: AuditItem & { sectionTitle: string },
      b: AuditItem & { sectionTitle: string },
    ): number => b.weight - a.weight;

    return {
      missingItems: missing.sort(byWeight),
      uncheckedItems: unchecked.sort(byWeight),
    };
  }, [checkedItems, inspectedItems]);

  // What we looked at — passes and misses both count as "checked".
  const autoInspectedCount = inspectedItems.size;

  // ── Handlers ──

  const toggleItem = useCallback((id: string) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    // Touching an item is the visitor answering it, either way — so from now
    // on it counts towards the score instead of sitting in the unknown pile.
    setInspectedItems((prev) => new Set(prev).add(id));
  }, []);

  const handleStartAudit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (manualMode) {
        if (businessName.trim() && city.trim()) setStep("audit");
      } else if (selectedBusiness) {
        setStep("audit");
      }
    },
    [businessName, city, manualMode, selectedBusiness],
  );

  const handleShowResults = useCallback(() => {
    setStep("results");
  }, []);

  const handleBackToAudit = useCallback(() => {
    setStep("audit");
  }, []);

  const handleReset = useCallback(() => {
    setStep("input");
    setBusinessName("");
    setCity("");
    setCheckedItems(new Set());
    setExpandedRecommendations(new Set());
    setEmail("");
    setSelectedBusiness(null);
    setManualMode(false);
    setAutoCheckedItems(new Set());
    setInspectedItems(new Set());
  }, []);

  const handleBusinessSelect = useCallback((business: BusinessDetails) => {
    setSelectedBusiness(business);
    setBusinessName(business.name);
    setCity(business.address);

    const { passed, inspected } = inspectBusiness({
      rating: business.rating,
      reviewCount: business.reviewCount,
      photoCount: business.photoCount,
      hasHours: business.hasHours,
      website: business.website,
      categories: business.types,
    });

    setAutoCheckedItems(passed);
    setInspectedItems(inspected);
    setCheckedItems(passed);
    // The whole point of the tool: the result is ready before the visitor
    // answers anything.
    setStep("results");
  }, []);

  const handleBusinessClear = useCallback(() => {
    setSelectedBusiness(null);
    setBusinessName("");
    setCity("");
    setAutoCheckedItems(new Set());
    setInspectedItems(new Set());
    setCheckedItems(new Set());
  }, []);

  const handleDownloadPdf = useCallback(() => {
    setShowEmailModal(true);
  }, []);

  const handlePdfDownload = useCallback(
    async (skipEmail: boolean) => {
      if (!skipEmail && email.trim()) {
        // In a real implementation, you'd send this to your API
        // For now, we just proceed with the download
      }
      setShowEmailModal(false);
      await generatePdfReport(
        businessName,
        city,
        checkedItems,
        inspectedItems,
        displayScore,
        gradeInfo,
        locale,
        selectedBusiness,
      );
    },
    [
      businessName,
      city,
      checkedItems,
      inspectedItems,
      displayScore,
      gradeInfo,
      email,
      locale,
      selectedBusiness,
    ],
  );

  const toggleRecommendation = useCallback((id: string) => {
    setExpandedRecommendations((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // ═════════════════════════════════════════
  // STEP 1 — Business Info Input
  // ═════════════════════════════════════════

  if (step === "input") {
    return (
      <section className="pt-32 pb-20 px-6">
        <motion.div
          className="max-w-2xl mx-auto"
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3 }}
        >
          {/* Hero */}
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              {copy.heroBadge}
            </span>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
              {copy.heroTitle}
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-600">
                {copy.heroHighlight}
              </span>
            </h1>
            <p className="text-lg text-zinc-400 max-w-lg mx-auto leading-relaxed">
              {copy.heroDescription}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleStartAudit} className="space-y-4">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 md:p-8 space-y-4">
              {manualMode ? (
                <>
                  <div>
                    <label
                      htmlFor="business-name-input"
                      className="block text-sm font-medium text-zinc-300 mb-2"
                    >
                      {copy.businessNameLabel}
                    </label>
                    <Input
                      id="business-name-input"
                      type="text"
                      placeholder={copy.businessNamePlaceholder}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="bg-zinc-900/60 border-zinc-700 text-white placeholder:text-zinc-500 h-12"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="city-input"
                      className="block text-sm font-medium text-zinc-300 mb-2"
                    >
                      {copy.cityLabel}
                    </label>
                    <Input
                      id="city-input"
                      type="text"
                      placeholder={copy.cityPlaceholder}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="bg-zinc-900/60 border-zinc-700 text-white placeholder:text-zinc-500 h-12"
                      required
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setManualMode(false);
                      setBusinessName("");
                      setCity("");
                    }}
                    className="text-sm text-orange-400 hover:text-orange-300 transition-colors"
                  >
                    ← {copy.searchInstead}
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-2">
                      {copy.searchBusinessLabel}
                    </label>
                    <BusinessAutocomplete
                      onSelect={handleBusinessSelect}
                      onClear={handleBusinessClear}
                      selectedBusiness={selectedBusiness}
                      placeholder={copy.searchBusinessPlaceholder}
                    />
                  </div>
                  {selectedBusiness && (
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                      <div className="flex items-center gap-2 text-sm text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        <span>
                          <strong>{selectedBusiness.name}</strong>
                          {selectedBusiness.rating !== undefined &&
                            selectedBusiness.rating !== null && (
                              <> — {selectedBusiness.rating} / 5</>
                            )}
                          {selectedBusiness.reviewCount !== undefined &&
                            selectedBusiness.reviewCount !== null && (
                              <>
                                ,{" "}
                                {selectedBusiness.reviewCount.toLocaleString(
                                  locale,
                                )}{" "}
                                {copy.reviewCountSuffix}
                              </>
                            )}
                          {selectedBusiness.photoCount !== undefined &&
                            selectedBusiness.photoCount !== null &&
                            selectedBusiness.photoCount > 0 && (
                              <>
                                , {selectedBusiness.photoCount}{" "}
                                {copy.photoCountSuffix}
                              </>
                            )}
                        </span>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setManualMode(true)}
                    className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {copy.manualInstead}
                  </button>
                </>
              )}
              <Button
                type="submit"
                size="lg"
                className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-semibold text-base"
                disabled={
                  manualMode
                    ? !businessName.trim() || !city.trim()
                    : !selectedBusiness
                }
              >
                {selectedBusiness && !manualMode
                  ? `${copy.startFreeAudit} ${selectedBusiness.name}`
                  : copy.startFreeAudit}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </form>

          {/* Trust Signals */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-zinc-500">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              {copy.noSignup}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              {copy.free}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              {copy.pdfIncluded}
            </span>
          </div>
        </motion.div>
      </section>
    );
  }

  // ═════════════════════════════════════════
  // STEP 2 — Audit Checklist
  // ═════════════════════════════════════════

  if (step === "audit") {
    return (
      <section className="pt-28 pb-20 px-6">
        <motion.div
          className="max-w-3xl mx-auto"
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3 }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => setStep("input")}
              className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {copy.back}
            </button>
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <MapPin className="w-4 h-4" />
              {businessName}, {city}
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">
              {copy.auditProfileTitle}
            </h2>
            <p className="text-zinc-400 text-sm">
              {copy.auditProfileDescription}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-8 p-4 rounded-xl border border-zinc-800 bg-zinc-900/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-zinc-400">
                {checkedItems.size} / {TOTAL_ITEMS} {copy.itemsChecked}
              </span>
              <span className={`text-sm font-semibold ${gradeInfo.color}`}>
                {copy.scoreLabel}: {hasScore ? `${displayScore}%` : "—"}
              </span>
            </div>
            <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${gradeInfo.bg}`}
                initial={{ width: 0 }}
                animate={{ width: `${score}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>
          </div>

          {/* Checklist Sections */}
          <div className="space-y-4">
            {AUDIT_SECTIONS.map((section) => {
              const Icon = section.icon;
              const sectionScore = getSectionScore(
                section,
                checkedItems,
                inspectedItems,
              );
              const allChecked = section.items.every((item) =>
                checkedItems.has(item.id),
              );

              return (
                <div
                  key={section.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/30 overflow-hidden"
                >
                  {/* Section Header */}
                  <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/50">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-zinc-800/80 flex items-center justify-center">
                        <Icon className="w-4.5 h-4.5 text-zinc-400" />
                      </div>
                      <span className="font-medium text-white">
                        {section.title}
                      </span>
                    </div>
                    <span
                      className={`text-sm font-medium ${
                        allChecked
                          ? "text-emerald-400"
                          : (sectionScore.percentage ?? 0) > 0
                            ? "text-zinc-400"
                            : "text-zinc-600"
                      }`}
                    >
                      {sectionScore.percentage === null
                        ? "—"
                        : `${sectionScore.percentage}%`}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="divide-y divide-zinc-800/30">
                    {section.items.map((item) => {
                      const isChecked = checkedItems.has(item.id);
                      return (
                        <button
                          key={item.id}
                          onClick={() => toggleItem(item.id)}
                          className="w-full flex items-start gap-3 px-5 py-3.5 text-left hover:bg-zinc-800/20 transition-colors"
                        >
                          <motion.div
                            className="flex-shrink-0 mt-0.5"
                            whileTap={{ scale: 0.85 }}
                          >
                            {isChecked ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5 text-zinc-600" />
                            )}
                          </motion.div>
                          <span
                            className={`text-sm leading-relaxed ${
                              isChecked ? "text-zinc-300" : "text-zinc-400"
                            }`}
                          >
                            {item.label}
                            {item.weight >= 5 && (
                              <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-orange-500/10 text-orange-400">
                                {copy.highImpact}
                              </span>
                            )}
                            {autoCheckedItems.has(item.id) && (
                              <span
                                className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400"
                                title={copy.autoDetectedTitle}
                              >
                                {copy.autoDetected}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* CTA */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleShowResults}
              size="lg"
              className="flex-1 h-12 bg-orange-500 hover:bg-orange-600 text-white font-semibold"
            >
              {copy.viewResults}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </motion.div>
      </section>
    );
  }

  // ═════════════════════════════════════════
  // STEP 3 — Results
  // ═════════════════════════════════════════

  return (
    <section className="pt-28 pb-20 px-6">
      <motion.div
        className="max-w-3xl mx-auto"
        variants={pageVariants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration: 0.3 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={handleBackToAudit}
            className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {copy.editAnswers}
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Start Over
          </button>
        </div>

        {selectedBusiness && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5 mb-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-white">
                  {selectedBusiness.name}
                </h3>
                <p className="text-sm text-zinc-400 mt-0.5">
                  {selectedBusiness.address}
                </p>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {selectedBusiness.rating !== undefined &&
                    selectedBusiness.rating !== null && (
                      <span className="flex items-center gap-1 text-sm">
                        <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                        <span className="text-yellow-400 font-medium">
                          {selectedBusiness.rating}
                        </span>
                      </span>
                    )}
                  {selectedBusiness.reviewCount !== undefined &&
                    selectedBusiness.reviewCount !== null && (
                      <span className="text-sm text-zinc-500">
                        {selectedBusiness.reviewCount.toLocaleString(locale)}{" "}
                        {copy.reviewCountSuffix}
                      </span>
                    )}
                </div>
              </div>
              {selectedBusiness.googleMapsUrl !== undefined &&
                selectedBusiness.googleMapsUrl !== null &&
                selectedBusiness.googleMapsUrl !== "" && (
                  <a
                    href={selectedBusiness.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-sm text-orange-400 hover:text-orange-300 transition-colors flex-shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {copy.viewOnGoogleMaps}
                  </a>
                )}
            </div>
          </div>
        )}

        {/* Score Card */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 md:p-10 text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-6">
            {copy.resultsTitlePrefix}{" "}
            <span className="text-orange-400">{businessName}</span>
          </h2>

          {hasScore && (
            <div className="flex justify-center mb-6">
              <ScoreCircle percentage={displayScore} gradeInfo={gradeInfo} />
            </div>
          )}

          <motion.p
            className="text-zinc-400 max-w-lg mx-auto leading-relaxed"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
          >
            {!hasScore
              ? copy.nothingCheckedYet
              : autoInspectedCount < TOTAL_ITEMS
                ? // A grade drawn from a third of the checklist cannot claim
                  // the whole profile is excellent.
                  copy.partialResultMessage
                    .replace("{done}", String(autoInspectedCount))
                    .replace("{total}", String(TOTAL_ITEMS))
                : gradeInfo.message}
          </motion.p>
        </div>

        {/* Section Breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
          {AUDIT_SECTIONS.map((section, index) => {
            const Icon = section.icon;
            const sectionScore = getSectionScore(
              section,
              checkedItems,
              inspectedItems,
            );
            return (
              <motion.div
                key={section.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4 text-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
              >
                <Icon className="w-5 h-5 text-zinc-500 mx-auto mb-2" />
                <div
                  className={`text-lg font-bold ${
                    sectionScore.percentage === null
                      ? "text-zinc-600"
                      : sectionScore.percentage >= 80
                        ? "text-emerald-400"
                        : sectionScore.percentage >= 60
                          ? "text-yellow-400"
                          : "text-red-400"
                  }`}
                >
                  {sectionScore.percentage === null
                    ? "—"
                    : `${sectionScore.percentage}%`}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5 leading-tight">
                  {section.title}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Recommendations */}
        {missingItems.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
              <h3 className="text-lg font-semibold text-white">
                {copy.topRecommendations} ({missingItems.length})
              </h3>
            </div>
            <div className="space-y-2">
              {missingItems.map((item, index) => (
                <motion.div
                  key={item.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/30 overflow-hidden"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + index * 0.05 }}
                >
                  <button
                    onClick={() => toggleRecommendation(item.id)}
                    className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-zinc-800/20 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${
                          item.weight >= 5
                            ? "bg-red-400"
                            : item.weight >= 4
                              ? "bg-orange-400"
                              : "bg-yellow-400"
                        }`}
                      />
                      <span className="text-sm text-zinc-300">
                        {item.label}
                      </span>
                    </div>
                    {expandedRecommendations.has(item.id) ? (
                      <ChevronUp className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                    )}
                  </button>
                  <AnimatePresence>
                    {expandedRecommendations.has(item.id) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 pt-0">
                          <div className="flex items-start gap-2 text-sm text-zinc-400 bg-zinc-800/30 rounded-lg p-3">
                            <TrendingUp className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                            <p className="leading-relaxed">
                              {item.recommendation}
                            </p>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-[11px] text-zinc-600">
                              {copy.categoryLabel}: {item.sectionTitle}
                            </span>
                            <span className="text-[11px] text-zinc-600">•</span>
                            <span
                              className={`text-[11px] ${
                                item.weight >= 5
                                  ? "text-red-400"
                                  : item.weight >= 4
                                    ? "text-orange-400"
                                    : "text-yellow-400"
                              }`}
                            >
                              {item.weight >= 5
                                ? copy.highPriority
                                : item.weight >= 4
                                  ? copy.mediumPriority
                                  : copy.lowPriority}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Not checked yet — owner-only items, framed as an offer not a failing grade */}
        {uncheckedItems.length > 0 && (
          <div className="mb-8 rounded-xl border border-zinc-800 bg-zinc-900/20 p-5">
            <div className="flex items-center gap-2 mb-2">
              <Circle className="w-4 h-4 text-zinc-500" />
              <h3 className="text-sm font-semibold text-zinc-300">
                {copy.notCheckedTitle.replace(
                  "{count}",
                  String(uncheckedItems.length),
                )}
              </h3>
            </div>
            <p className="text-sm text-zinc-500 leading-relaxed mb-4">
              {copy.notCheckedBody}
            </p>
            <ul className="space-y-1.5 mb-4">
              {uncheckedItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-2 text-xs text-zinc-500"
                >
                  <Circle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
            <Button
              onClick={handleBackToAudit}
              size="sm"
              variant="outline"
              className="border-zinc-700 hover:border-orange-500/40 text-white"
            >
              {copy.answerYourself}
            </Button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mb-12">
          <Button
            onClick={handleDownloadPdf}
            size="lg"
            variant="outline"
            className="flex-1 h-12 border-zinc-700 hover:border-orange-500/40 text-white"
          >
            <Download className="w-4 h-4 mr-2" />
            {copy.downloadPdf}
          </Button>
          <Button
            onClick={handleBackToAudit}
            size="lg"
            variant="outline"
            className="flex-1 h-12 border-zinc-700 hover:border-zinc-600 text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {copy.editAnswers}
          </Button>
        </div>

        {/* CTA Section */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-orange-500/5 to-transparent p-8 md:p-10 text-center">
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

        {/* Email Collection Modal */}
        <AnimatePresence>
          {showEmailModal && (
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-white">
                    {copy.downloadReport}
                  </h4>
                  <button
                    onClick={() => setShowEmailModal(false)}
                    className="text-zinc-500 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm text-zinc-400 mb-4">
                  {copy.downloadReportDescription}
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-zinc-500" />
                    <Input
                      type="email"
                      placeholder={copy.emailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-zinc-800/60 border-zinc-700 text-white placeholder:text-zinc-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => void handlePdfDownload(false)}
                      className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      {email.trim() ? copy.submitAndDownload : copy.downloadPdf}
                    </Button>
                    {!email.trim() && (
                      <Button
                        onClick={() => void handlePdfDownload(true)}
                        variant="ghost"
                        className="text-zinc-400 hover:text-white"
                      >
                        {copy.skip}
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
