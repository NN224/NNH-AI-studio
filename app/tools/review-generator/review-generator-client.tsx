"use client";

import { useState, useMemo, useCallback } from "react";
import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  Copy,
  Check,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale } from "next-intl";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import {
  generateArabicReviewResponses,
  getArabicKeywordPhrase,
  getReviewGeneratorStarLabel,
  getReviewGeneratorToneOptions,
  getReviewGeneratorUiCopy,
} from "@/lib/review-generator-ui";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

type Tone = "professional" | "friendly" | "empathetic" | "brief";
type ReviewType = "positive" | "mixed" | "negative";

interface GeneratedResponse {
  id: string;
  text: string;
  copied: boolean;
}

// ═══════════════════════════════════════════════════════════════
// KEYWORD DETECTION
// ═══════════════════════════════════════════════════════════════

const KEYWORD_MAP: Record<string, string[]> = {
  food: [
    "food",
    "meal",
    "dish",
    "menu",
    "taste",
    "delicious",
    "flavor",
    "cuisine",
    "appetizer",
    "dessert",
    "lunch",
    "dinner",
    "breakfast",
  ],
  service: [
    "service",
    "server",
    "waiter",
    "waitress",
    "host",
    "attentive",
    "helpful",
    "rude",
    "slow service",
    "fast service",
  ],
  staff: [
    "staff",
    "team",
    "employee",
    "manager",
    "friendly staff",
    "professional",
    "courteous",
    "rude staff",
  ],
  price: [
    "price",
    "expensive",
    "cheap",
    "affordable",
    "overpriced",
    "value",
    "worth",
    "cost",
    "bill",
    "pricing",
  ],
  location: [
    "location",
    "area",
    "neighborhood",
    "convenient",
    "accessible",
    "parking",
    "hard to find",
  ],
  wait: [
    "wait",
    "waiting",
    "long wait",
    "quick",
    "reservation",
    "queue",
    "line",
    "busy",
  ],
  quality: [
    "quality",
    "excellent",
    "poor",
    "outstanding",
    "mediocre",
    "amazing",
    "terrible",
    "great quality",
  ],
  clean: [
    "clean",
    "dirty",
    "hygiene",
    "sanitary",
    "spotless",
    "messy",
    "tidy",
    "neat",
  ],
  ambiance: [
    "ambiance",
    "atmosphere",
    "vibe",
    "decor",
    "music",
    "cozy",
    "comfortable",
    "noisy",
    "quiet",
    "lighting",
  ],
  delivery: [
    "delivery",
    "takeout",
    "pickup",
    "courier",
    "packaging",
    "order arrived",
  ],
  experience: [
    "experience",
    "visit",
    "trip",
    "time",
    "enjoyed",
    "disappointed",
    "impressed",
    "overall",
  ],
};

function detectKeywords(text: string): string[] {
  const lowerText = text.toLowerCase();
  const detected: string[] = [];

  for (const [category, keywords] of Object.entries(KEYWORD_MAP)) {
    if (keywords.some((kw) => lowerText.includes(kw))) {
      detected.push(category);
    }
  }

  return detected.length > 0 ? detected : ["experience"];
}

function getReviewType(stars: number): ReviewType {
  if (stars >= 4) return "positive";
  if (stars >= 3) return "mixed";
  return "negative";
}

// ═══════════════════════════════════════════════════════════════
// RESPONSE TEMPLATES
// ═══════════════════════════════════════════════════════════════

function generateKeywordPhrase(
  keywords: string[],
  type: ReviewType,
  locale: "en" | "ar",
): string {
  if (locale === "ar") {
    return getArabicKeywordPhrase(keywords, type);
  }

  const phrases: Record<string, Record<ReviewType, string>> = {
    food: {
      positive: "your kind words about our food",
      mixed: "your feedback about our food",
      negative: "your experience with our food",
    },
    service: {
      positive: "your appreciation of our service",
      mixed: "your feedback on our service",
      negative: "the service issues you experienced",
    },
    staff: {
      positive: "your lovely comments about our team",
      mixed: "your feedback about our staff",
      negative: "your experience with our staff",
    },
    price: {
      positive: "recognizing the value we offer",
      mixed: "your thoughts on our pricing",
      negative: "your concerns about our pricing",
    },
    location: {
      positive: "glad you found our location convenient",
      mixed: "your comments about our location",
      negative: "the inconvenience with our location",
    },
    wait: {
      positive: "glad the service was quick",
      mixed: "your patience during the wait",
      negative: "the wait time you experienced",
    },
    quality: {
      positive: "your recognition of our quality standards",
      mixed: "your feedback on the quality",
      negative: "the quality issues you encountered",
    },
    clean: {
      positive: "noticing our commitment to cleanliness",
      mixed: "your feedback on our cleanliness",
      negative: "the cleanliness concerns you raised",
    },
    ambiance: {
      positive: "enjoying our atmosphere",
      mixed: "your thoughts on the ambiance",
      negative: "your experience with the atmosphere",
    },
    delivery: {
      positive: "your positive delivery experience",
      mixed: "your feedback on the delivery",
      negative: "the delivery issues you experienced",
    },
    experience: {
      positive: "sharing your wonderful experience",
      mixed: "taking the time to share your feedback",
      negative: "sharing your experience with us",
    },
  };

  const topKeywords = keywords.slice(0, 2);
  return topKeywords
    .map((kw) => phrases[kw]?.[type] ?? phrases.experience[type])
    .join(" and ");
}

interface TemplateContext {
  stars: number;
  reviewType: ReviewType;
  keywords: string[];
  businessName: string;
  tone: Tone;
  keywordPhrase: string;
}

function generatePositiveResponses(ctx: TemplateContext): string[] {
  const { businessName, keywordPhrase, tone } = ctx;
  const biz = businessName || "our business";

  if (tone === "brief") {
    return [
      `Thank you so much for the wonderful review! We're thrilled to hear about ${keywordPhrase}. We look forward to seeing you again at ${biz}!`,
      `Thanks for the amazing feedback! So glad you enjoyed your experience. See you next time at ${biz}! 😊`,
      `We really appreciate your kind review! Thank you for choosing ${biz} — can't wait to welcome you back!`,
    ];
  }

  if (tone === "friendly") {
    return [
      `Wow, thank you so much for this wonderful review! 😊 We're absolutely thrilled to hear about ${keywordPhrase}. Our team works hard every day to make sure our guests have an amazing experience, and reviews like yours make it all worthwhile. We can't wait to welcome you back to ${biz} soon!`,
      `This made our day! 🎉 Thank you for ${keywordPhrase} — it really means the world to our team. We're so happy you chose ${biz} and had such a great time. Come back soon — we'll make sure your next visit is even better!`,
      `Thank you for the fantastic review! We're so glad you had a great experience at ${biz}. Hearing about ${keywordPhrase} puts a big smile on our faces. We truly appreciate your support and look forward to seeing you again soon! 🙌`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `Thank you sincerely for taking the time to share such a thoughtful review. We're deeply grateful for ${keywordPhrase}. It means so much to know that our efforts resonate with our guests. We look forward to welcoming you back to ${biz} and continuing to provide you with excellent experiences.`,
      `Your kind words truly warm our hearts. Thank you for ${keywordPhrase} — we understand how important each visit is, and we're honored that ${biz} made a positive impression on you. We'd love to see you again soon and create more wonderful memories together.`,
      `We're genuinely touched by your generous review. Hearing about ${keywordPhrase} reminds us why we do what we do. Every guest at ${biz} is like family, and we're so grateful you felt that warmth. We look forward to your next visit!`,
    ];
  }

  // Professional (default)
  return [
    `Thank you for your excellent review. We greatly appreciate ${keywordPhrase}. At ${biz}, we are committed to delivering outstanding experiences for every guest. We look forward to serving you again in the near future.`,
    `We sincerely appreciate your positive feedback. Thank you for recognizing ${keywordPhrase}. Your satisfaction is our top priority at ${biz}, and we are delighted to know we met your expectations. We welcome your return visit.`,
    `Thank you for choosing ${biz} and for sharing your experience. We are pleased to hear about ${keywordPhrase}. Our team strives for excellence in everything we do, and your review is a testament to that commitment. We hope to see you again soon.`,
  ];
}

function generateMixedResponses(ctx: TemplateContext): string[] {
  const { businessName, keywordPhrase, tone } = ctx;
  const biz = businessName || "our business";

  if (tone === "brief") {
    return [
      `Thank you for your feedback! We appreciate ${keywordPhrase}. We're always looking to improve and would love to make your next visit to ${biz} even better.`,
      `Thanks for sharing your thoughts. We value ${keywordPhrase} and take all feedback seriously. We'd love another chance to exceed your expectations at ${biz}.`,
      `We appreciate your honest review! Thank you for ${keywordPhrase}. We're committed to improving and hope to welcome you back to ${biz} soon.`,
    ];
  }

  if (tone === "friendly") {
    return [
      `Thank you for your honest feedback! We really appreciate ${keywordPhrase}. We're glad some aspects of your visit stood out, and we take your suggestions to heart. We'd love another chance to give you a 5-star experience at ${biz}! 😊`,
      `Thanks so much for taking the time to share this! We're happy to hear about the positives, and we genuinely appreciate ${keywordPhrase}. We're already working on the areas you mentioned. Hope to see you again at ${biz} soon!`,
      `We really value your feedback! Thank you for ${keywordPhrase}. Every review helps us grow, and we're committed to making ${biz} even better. We'd love to welcome you back and show you the improvements!`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `Thank you for sharing your candid feedback. We truly appreciate ${keywordPhrase}, and we understand there's room for improvement. Your experience matters deeply to us at ${biz}, and we're taking your comments to heart. We hope you'll give us the opportunity to provide you with an even better visit next time.`,
      `We sincerely appreciate your thoughtful review. Thank you for ${keywordPhrase}. We understand that not every aspect met your expectations, and that's something we take seriously. At ${biz}, we're always striving to do better, and your insights help us on that journey.`,
      `Your feedback means a lot to us. We're grateful for ${keywordPhrase} and acknowledge the areas where we fell short. At ${biz}, every guest's experience is important, and we're committed to addressing your concerns. We hope to earn your full satisfaction next time.`,
    ];
  }

  // Professional
  return [
    `Thank you for your detailed feedback. We appreciate ${keywordPhrase} and value your candid assessment. At ${biz}, we are committed to continuous improvement. We have noted your comments and will work to enhance those areas. We would welcome the opportunity to serve you again.`,
    `We appreciate you sharing your experience with ${biz}. Thank you for ${keywordPhrase}. We take all feedback seriously and will use your insights to improve our operations. We invite you to visit us again and experience the enhancements we are implementing.`,
    `Thank you for your review. We are pleased to hear about the positive aspects and take note of ${keywordPhrase}. At ${biz}, we strive for excellence in all areas and appreciate your constructive feedback. We look forward to delivering an improved experience on your next visit.`,
  ];
}

function generateNegativeResponses(ctx: TemplateContext): string[] {
  const { businessName, keywordPhrase, tone } = ctx;
  const biz = businessName || "our business";

  if (tone === "brief") {
    return [
      `We're sorry about ${keywordPhrase}. This doesn't reflect our standards at ${biz}. Please reach out to us directly so we can make things right.`,
      `Thank you for your feedback. We sincerely apologize for ${keywordPhrase}. We'd like the chance to resolve this — please contact us at ${biz}.`,
      `We apologize for your experience. Your feedback about ${keywordPhrase} is taken very seriously. Please reach out so we can address your concerns directly.`,
    ];
  }

  if (tone === "friendly") {
    return [
      `We're really sorry to hear about ${keywordPhrase}. This definitely isn't the experience we want for our guests at ${biz}. We'd truly love the chance to make it right — could you reach out to us directly? We want to fix this and hopefully earn back your trust. 🙏`,
      `Oh no, we're so sorry about this! Thank you for letting us know about ${keywordPhrase}. Your feedback helps us improve, and we take it seriously at ${biz}. Please give us a chance to make it up to you — we'd love to hear from you directly!`,
      `Thank you for being honest with us. We're genuinely sorry about ${keywordPhrase}, and that's not what ${biz} is about. We really care about every guest's experience and want to make things right. Please don't hesitate to reach out to us!`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `We are deeply sorry to hear about ${keywordPhrase}. We understand how frustrating and disappointing this must have been, and we want you to know that your experience does not reflect the standards we hold at ${biz}. We take full responsibility and would genuinely appreciate the opportunity to make things right. Please reach out to us directly so we can address your concerns personally.`,
      `Thank you for sharing your experience, and we sincerely apologize for ${keywordPhrase}. We understand how important your time and trust are, and it pains us to know we fell short. At ${biz}, every guest deserves an exceptional experience. We would be grateful for the chance to restore your confidence in us — please feel free to contact us at your convenience.`,
      `Your feedback deeply concerns us, and we want to sincerely apologize for ${keywordPhrase}. We can only imagine how disappointing this was. At ${biz}, we hold ourselves to the highest standards, and we clearly missed the mark. We want to make things right and learn from this. Please reach out to us directly — we truly care about resolving this.`,
    ];
  }

  // Professional
  return [
    `Thank you for bringing this to our attention. We sincerely apologize for ${keywordPhrase}. At ${biz}, we hold ourselves to high standards, and your experience does not meet those expectations. We would appreciate the opportunity to discuss this further and resolve your concerns. Please contact us directly at your earliest convenience.`,
    `We regret to learn about ${keywordPhrase}. Please accept our sincere apologies. At ${biz}, customer satisfaction is paramount, and we take your feedback very seriously. We have escalated your concerns internally and would welcome the chance to make this right. Please reach out to us directly.`,
    `Your feedback is important to us, and we apologize for ${keywordPhrase}. This experience does not represent the level of service we aim to provide at ${biz}. We are reviewing our processes to prevent similar situations. We would be grateful for the opportunity to address your concerns personally — please do not hesitate to contact us.`,
  ];
}

function generateResponses(
  locale: "en" | "ar",
  stars: number,
  reviewText: string,
  businessName: string,
  tone: Tone,
): GeneratedResponse[] {
  const keywords = detectKeywords(reviewText);
  const reviewType = getReviewType(stars);
  const keywordPhrase = generateKeywordPhrase(keywords, reviewType, locale);

  const ctx: TemplateContext = {
    stars,
    reviewType,
    keywords,
    businessName,
    tone,
    keywordPhrase,
  };

  let texts: string[];
  if (locale === "ar") {
    texts = generateArabicReviewResponses({
      tone,
      reviewType,
      keywordPhrase,
      businessName,
    });
  } else if (reviewType === "positive") {
    texts = generatePositiveResponses(ctx);
  } else if (reviewType === "mixed") {
    texts = generateMixedResponses(ctx);
  } else {
    texts = generateNegativeResponses(ctx);
  }

  return texts.map((text, i) => ({
    id: `response-${i}`,
    text,
    copied: false,
  }));
}

// ═══════════════════════════════════════════════════════════════
// TONE OPTIONS
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// ANIMATION VARIANTS
// ═══════════════════════════════════════════════════════════════

const pageVariants = {
  enter: { opacity: 0, y: 20 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════

export function ReviewGeneratorClient(): React.ReactElement {
  const locale = useLocale();
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getReviewGeneratorUiCopy(contentLocale);
  const toneOptions = getReviewGeneratorToneOptions(contentLocale);
  const [stars, setStars] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [responses, setResponses] = useState<GeneratedResponse[]>([]);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [failedCopyId, setFailedCopyId] = useState<string | null>(null);

  const canGenerate = useMemo(
    () => reviewText.trim().length >= 10,
    [reviewText],
  );

  const handleGenerate = useCallback(() => {
    if (!canGenerate) return;
    const generated = generateResponses(
      contentLocale,
      stars,
      reviewText,
      businessName,
      tone,
    );
    setResponses(generated);
    setHasGenerated(true);
  }, [stars, reviewText, businessName, tone, canGenerate, contentLocale]);

  const handleCopy = useCallback(async (id: string, text: string) => {
    const copied = await copyTextToClipboard(text);

    if (!copied) {
      setFailedCopyId(id);
      setTimeout(() => {
        setFailedCopyId((current) => (current === id ? null : current));
      }, 2500);
      return;
    }

    setFailedCopyId((current) => (current === id ? null : current));
    setResponses((prev) =>
      prev.map((r) => (r.id === id ? { ...r, copied: true } : r)),
    );
    setTimeout(() => {
      setResponses((prev) =>
        prev.map((r) => (r.id === id ? { ...r, copied: false } : r)),
      );
    }, 2000);
  }, []);

  const handleReset = useCallback(() => {
    setStars(5);
    setReviewText("");
    setBusinessName("");
    setTone("professional");
    setResponses([]);
    setHasGenerated(false);
    setFailedCopyId(null);
  }, []);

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

        {/* Input Form */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 md:p-8 space-y-6">
          {/* Star Rating */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-3">
              {copy.reviewRating}
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setStars(s)}
                  onMouseEnter={() => setHoveredStar(s)}
                  onMouseLeave={() => setHoveredStar(0)}
                  className="p-0.5 transition-transform hover:scale-110"
                  aria-label={`${s} ${getReviewGeneratorStarLabel(s, contentLocale)}`}
                >
                  <Star
                    className={`w-8 h-8 ${
                      s <= (hoveredStar || stars)
                        ? "fill-yellow-400 text-yellow-400"
                        : "fill-zinc-700 text-zinc-700"
                    } transition-colors`}
                  />
                </button>
              ))}
              <span className="ml-3 text-sm text-zinc-400">
                {stars} {getReviewGeneratorStarLabel(stars, contentLocale)}
              </span>
            </div>
          </div>

          {/* Review Text */}
          <div>
            <label
              htmlFor="review-text"
              className="block text-sm font-medium text-zinc-300 mb-2"
            >
              {copy.reviewTextLabel}
            </label>
            <textarea
              id="review-text"
              placeholder={copy.reviewTextPlaceholder}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              className="w-full rounded-lg bg-zinc-900/60 border border-zinc-700 text-white placeholder:text-zinc-500 px-4 py-3 text-sm focus:outline-none focus:border-orange-500/40 focus:ring-1 focus:ring-orange-500/20 resize-none"
            />
            {reviewText.length > 0 && reviewText.trim().length < 10 && (
              <p className="text-xs text-zinc-500 mt-1">
                {copy.minCharactersError}
              </p>
            )}
          </div>

          {/* Business Name (optional) */}
          <div>
            <label
              htmlFor="biz-name"
              className="block text-sm font-medium text-zinc-300 mb-2"
            >
              {copy.businessNameLabel}{" "}
              <span className="text-zinc-500 font-normal">
                ({copy.optional})
              </span>
            </label>
            <input
              id="biz-name"
              type="text"
              placeholder={copy.businessNamePlaceholder}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-lg bg-zinc-900/60 border border-zinc-700 text-white placeholder:text-zinc-500 px-4 py-3 h-12 text-sm focus:outline-none focus:border-orange-500/40 focus:ring-1 focus:ring-orange-500/20"
            />
          </div>

          {/* Tone Selector */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-3">
              {copy.responseTone}
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {toneOptions.map((t) => (
                <button
                  key={t.value}
                  onClick={() => {
                    setTone(t.value);
                  }}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-all ${
                    tone === t.value
                      ? "border-orange-500/50 bg-orange-500/10 text-orange-400"
                      : "border-zinc-800 bg-zinc-900/30 text-zinc-400 hover:border-zinc-700 hover:text-zinc-300"
                  }`}
                >
                  <div className="text-sm font-medium">{t.label}</div>
                  <div className="text-[11px] opacity-70">{t.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={!canGenerate}
            size="lg"
            className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            {copy.generateResponses}
          </Button>
        </div>

        {/* Trust Signals */}
        {!hasGenerated && (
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
              {copy.instantResults}
            </span>
          </div>
        )}

        {/* Generated Responses */}
        <AnimatePresence>
          {hasGenerated && responses.length > 0 && (
            <motion.div
              className="mt-8 space-y-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">
                  {copy.generatedResponses}
                </h3>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {copy.startOver}
                </button>
              </div>

              {responses.map((response, index) => (
                <motion.div
                  key={response.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="text-xs font-medium text-zinc-500">
                      {copy.variation} {index + 1}
                    </span>
                    <button
                      onClick={() =>
                        void handleCopy(response.id, response.text)
                      }
                      className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                        response.copied
                          ? "text-emerald-400"
                          : failedCopyId === response.id
                            ? "text-red-400"
                            : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      {response.copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          {copy.copied}
                        </>
                      ) : failedCopyId === response.id ? (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          {copy.copyFailed}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          {copy.copy}
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {response.text}
                  </p>
                </motion.div>
              ))}

              {/* CTA */}
              <div className="mt-8 rounded-2xl border border-border bg-gradient-to-br from-orange-500/5 to-transparent p-8 md:p-10 text-center">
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
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
