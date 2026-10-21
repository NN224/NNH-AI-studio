"use client";

import type React from "react";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  Star,
  Sparkles,
  CheckCircle2,
  Edit3,
  Check,
  ShieldCheck,
  Clock,
  Loader2,
  ChevronRight,
  Info,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";

type FilterType = "all" | "needs_reply" | "replied" | "low_rating";
type ToneType = "warm" | "professional" | "short";

interface PreparedReplies {
  warm: string;
  professional: string;
  short: string;
}

interface DemoReview {
  id: string;
  author: string;
  rating: number;
  dateKey: string;
  text: string;
  replied: boolean;
  replyText?: string;
  replies?: PreparedReplies;
}

const INITIAL_REVIEWS: DemoReview[] = [
  {
    id: "rev-1",
    author: "Fatima Al Suwaidi",
    rating: 5,
    dateKey: "date_2_days_ago",
    text: "أجواء رائعة وإطلالة خيالية على برج خليفة! The truffle hummus and mocktails were out of this world. Definitely coming back with friends!",
    replied: false,
    replies: {
      warm: "شكراً جزيلاً فاطمة! سعدنا جداً بإعجابكِ بإطلالة برج خليفة والترفل حمص والموكتيلات. يسعدنا دائماً استقبالكم ونتطلع لرؤيتكِ أنتِ وأصدقائكِ قريباً في زيتونة لاونج!",
      professional: "شكراً لكِ فاطمة على تقييمكِ الكريم. يسعدنا أن تجربتكِ مع أطباقنا وإطلالة البرج كانت ممتازة. نتطلع للترحيب بكِ مجدداً في زيتونة لاونج.",
      short: "شكراً فاطمة! نسعد دائماً بزيارتكِ ونتطلع للترحيب بكِ وبأصدقائكِ مجدداً!",
    },
  },
  {
    id: "rev-2",
    author: "Rashid Al Mansoori",
    rating: 5,
    dateKey: "date_5_days_ago",
    text: "مكان هادئ وراقي جداً في داون تاون، الخدمة ممتازة من الطاقم والقهوة المختصة عندهم مضبوطة 10/10.",
    replied: true,
    replyText:
      "أهلاً راشد، نسعد دائماً بخدمتكم وتوفير تجربة استثنائية لكم في داون تاون دبي. شكراً لكلماتك الطيبة ونتمنى رؤيتك قريباً!",
  },
  {
    id: "rev-3",
    author: "James Wilson",
    rating: 4,
    dateKey: "date_1_week_ago",
    text: "Fantastic sunset spot with incredible Burj views. Service was attentive, though valet took about 15 minutes during peak Friday hours. Shisha and mezze platter were top quality.",
    replied: false,
    replies: {
      warm: "Thank you so much, James! We're thrilled you loved the sunset views and mezze platter. We truly apologize for the valet delay on Friday—we've added staff to ensure swift arrivals and departures during peak times. Looking forward to welcoming you back soon!",
      professional: "Thank you for the constructive feedback, James. We are pleased you appreciated the Burj views and our mezze. We have addressed the valet turnaround with our operations team to ensure a seamless experience. We look forward to your next visit.",
      short: "Thanks James! Glad you enjoyed the views and food. We've reinforced our valet team for peak hours and hope to see you again soon.",
    },
  },
  {
    id: "rev-4",
    author: "Kareem Haddad",
    rating: 2,
    dateKey: "date_3_days_ago",
    text: "The terrace view is great, but we waited 40 minutes for our main courses and two drinks were served warm. Expected much better for Downtown Dubai pricing.",
    replied: false,
    replies: {
      warm: "Dear Kareem, we are genuinely sorry for this disappointing experience. Waiting 40 minutes and receiving warm drinks falls well short of our standards at Zaytouna Lounge. We want to make this right—please reach out to our management at gm@zaytounalounge.ae so we can invite you back for the hospitality you deserve.",
      professional: "Hello Kareem, thank you for bringing this to our attention. We sincerely apologize for the delay in your main courses and the drink service issues. Our terrace management has addressed this directly with the kitchen and bar teams. Please contact us so we can personally ensure your next visit meets the highest standard.",
      short: "Dear Kareem, please accept our sincere apologies for the delays and service lapses. Please contact our manager at gm@zaytounalounge.ae so we can make this right for you.",
    },
  },
  {
    id: "rev-5",
    author: "Noor Al Marzooqi",
    rating: 5,
    dateKey: "date_2_weeks_ago",
    text: "Best shisha lounge in Downtown! The outdoor terrace heating made our evening so cozy even in the breeze. Moroccan mint tea was perfection.",
    replied: true,
    replyText:
      "Thank you Noor! We're so glad you enjoyed our heated terrace and the Moroccan mint tea. We look forward to welcoming you back for another cozy evening soon!",
  },
];

function StarRating({ rating }: { rating: number }): React.JSX.Element {
  const t = useTranslations("landing_demo.reviews");
  return (
    <div className="flex items-center gap-0.5" aria-label={t("rating_aria", { rating })}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-3.5 w-3.5 ${
            star <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-muted text-muted-foreground/30"
          }`}
        />
      ))}
    </div>
  );
}

export function ReviewsPanel(): React.JSX.Element {
  const t = useTranslations("landing_demo.reviews");

  const [reviews, setReviews] = useState<DemoReview[]>(INITIAL_REVIEWS);
  const [selectedId, setSelectedId] = useState<string>("rev-1");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [selectedTone, setSelectedTone] = useState<ToneType>("warm");

  // AI draft interaction state for the current review
  const [isThinking, setIsThinking] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typedChars, setTypedChars] = useState(0);
  const [draftText, setDraftText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Computed counts for filters
  const counts = useMemo(() => {
    return {
      all: reviews.length,
      needs_reply: reviews.filter((r) => !r.replied).length,
      replied: reviews.filter((r) => r.replied).length,
      low_rating: reviews.filter((r) => r.rating <= 3).length,
    };
  }, [reviews]);

  // Filtered reviews list
  const filteredReviews = useMemo(() => {
    switch (activeFilter) {
      case "needs_reply":
        return reviews.filter((r) => !r.replied);
      case "replied":
        return reviews.filter((r) => r.replied);
      case "low_rating":
        return reviews.filter((r) => r.rating <= 3);
      case "all":
      default:
        return reviews;
    }
  }, [reviews, activeFilter]);

  const selectedReview = useMemo(() => {
    return (
      reviews.find((r) => r.id === selectedId) ||
      filteredReviews[0] ||
      reviews[0]
    );
  }, [reviews, selectedId, filteredReviews]);

  // Reset or initialize state when selected review changes
  const clearTypingTimer = (): void => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  };

  const handleSelectReview = (id: string): void => {
    clearTypingTimer();
    setSelectedId(id);
    setIsThinking(false);
    setIsTyping(false);
    setTypedChars(0);
    setDraftText("");
    setIsEditing(false);
  };

  // Tone swap effect: update draft text if user changes tone after draft was generated
  const handleToneChange = (newTone: ToneType): void => {
    setSelectedTone(newTone);
    if (draftText && selectedReview?.replies && !isThinking) {
      const full = selectedReview.replies[newTone];
      setDraftText(full);
      setTypedChars(full.length);
      setIsTyping(false);
    }
  };

  // Generate reply handler
  const handleGenerateReply = (): void => {
    if (!selectedReview?.replies) return;
    clearTypingTimer();
    setIsThinking(true);
    setIsTyping(false);
    setTypedChars(0);
    setIsEditing(false);

    const fullReply = selectedReview.replies[selectedTone];

    // Thinking state ~1s
    setTimeout(() => {
      setIsThinking(false);
      setDraftText(fullReply);
      setIsTyping(true);
      setTypedChars(1);

      let currentLength = 1;
      typingTimerRef.current = setInterval(() => {
        currentLength += 1;
        setTypedChars(currentLength);
        if (currentLength >= fullReply.length) {
          clearTypingTimer();
          setIsTyping(false);
        }
      }, 15);
    }, 950);
  };

  // Skip typing on click
  const handleSkipTyping = (): void => {
    if (isTyping && draftText) {
      clearTypingTimer();
      setTypedChars(draftText.length);
      setIsTyping(false);
    }
  };

  // Approve & Publish handler
  const handleApproveAndPublish = (): void => {
    if (!selectedReview) return;
    setIsPublishing(true);

    setTimeout(() => {
      const finalReply = draftText || selectedReview.replies?.[selectedTone] || "";
      setReviews((prev) =>
        prev.map((r) =>
          r.id === selectedReview.id
            ? { ...r, replied: true, replyText: finalReply }
            : r
        )
      );
      setIsPublishing(false);
      setShowToast(true);

      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = setTimeout(() => {
        setShowToast(false);
      }, 2000);
    }, 700);
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearTypingTimer();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const filterTabs: Array<{ id: FilterType; labelKey: string; count: number }> = [
    { id: "all", labelKey: "filter_all", count: counts.all },
    { id: "needs_reply", labelKey: "filter_needs_reply", count: counts.needs_reply },
    { id: "replied", labelKey: "filter_replied", count: counts.replied },
    { id: "low_rating", labelKey: "filter_low_rating", count: counts.low_rating },
  ];

  const toneOptions: Array<{ id: ToneType; labelKey: string }> = [
    { id: "warm", labelKey: "tone_warm" },
    { id: "professional", labelKey: "tone_professional" },
    { id: "short", labelKey: "tone_short" },
  ];

  const displayedText = isTyping
    ? draftText.slice(0, typedChars)
    : draftText;

  return (
    <div className="relative flex flex-col md:flex-row h-full w-full bg-card rounded-xl border border-border overflow-hidden select-none">
      {/* Toast confirmation */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            className="absolute top-3 end-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium shadow-lg shadow-emerald-950/20"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
            <span>{t("reply_published_toast")}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Column 1: Reviews List & Filter Chips */}
      <div className="w-full md:w-[42%] md:max-w-xs lg:max-w-sm flex flex-col border-b md:border-b-0 md:border-e border-border h-full overflow-hidden shrink-0 bg-muted/10">
        {/* Filter bar */}
        <div className="p-3 border-b border-border bg-card/60">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none" role="tablist">
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? "bg-primary text-white shadow-xs"
                      : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{t(tab.labelKey)}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isActive ? "bg-white/20 text-white" : "bg-background/80 text-foreground"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable list of reviews */}
        <div className="flex-1 overflow-y-auto divide-y divide-border/60 p-2 space-y-1.5">
          {filteredReviews.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              {t("select_prompt")}
            </div>
          ) : (
            filteredReviews.map((rev) => {
              const isSelected = selectedReview?.id === rev.id;
              return (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => handleSelectReview(rev.id)}
                  className={`w-full text-start p-3 rounded-lg border transition-all flex flex-col gap-1.5 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected
                      ? "bg-card border-primary/40 shadow-xs border-s-4 border-s-primary"
                      : "bg-card/40 hover:bg-card border-transparent hover:border-border"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-foreground truncate">
                      {rev.author}
                    </span>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {t(rev.dateKey)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <StarRating rating={rev.rating} />
                    {rev.replied ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <Check className="h-3 w-3" />
                        {t("badge_replied")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="h-3 w-3" />
                        {t("badge_needs_reply")}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mt-0.5">
                    {rev.text}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Column 2: Review Detail & AI Reply Action Area */}
      <div className="flex-1 flex flex-col h-full overflow-y-auto p-4 md:p-6 bg-card/40">
        {selectedReview ? (
          <div className="flex flex-col gap-4 max-w-xl">
            {/* Customer review card */}
            <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
              <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-border/60">
                <div>
                  <h4 className="font-semibold text-sm text-foreground">
                    {selectedReview.author}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    <StarRating rating={selectedReview.rating} />
                    <span className="text-xs text-muted-foreground">
                      • {t(selectedReview.dateKey)}
                    </span>
                  </div>
                </div>

                {selectedReview.replied ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t("published_to_google")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    <Clock className="h-3.5 w-3.5" />
                    {t("badge_needs_reply")}
                  </span>
                )}
              </div>

              <p className="text-xs md:text-sm text-foreground/90 leading-relaxed">
                {selectedReview.text}
              </p>
            </div>

            {/* Replied state: show published reply */}
            {selectedReview.replied ? (
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{t("venue_reply_label")}</span>
                  </div>
                  <span className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 font-medium">
                    {t("published_to_google")}
                  </span>
                </div>
                <p className="text-xs md:text-sm text-foreground/90 leading-relaxed">
                  {selectedReview.replyText}
                </p>
              </div>
            ) : (
              /* Waiting state: AI reply generator */
              <div className="flex flex-col gap-3">
                {/* Tone selector */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("tone_label")}
                  </span>
                  <div className="flex items-center gap-1">
                    {toneOptions.map((tone) => (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => handleToneChange(tone.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          selectedTone === tone.id
                            ? "bg-foreground/10 text-foreground font-semibold border border-foreground/20"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        }`}
                      >
                        {t(tone.labelKey)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* If draft hasn't been generated yet */}
                {!isThinking && !draftText ? (
                  <div className="p-6 rounded-xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center text-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">
                        {t("select_prompt")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateReply}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-all shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t("generate_reply")}</span>
                    </button>
                  </div>
                ) : null}

                {/* Thinking / generating state */}
                {isThinking ? (
                  <div className="p-5 rounded-xl border border-primary/20 bg-primary/5 flex items-center gap-3">
                    <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                    <span className="text-xs font-medium text-foreground">
                      {t("generating_reply")}
                    </span>
                  </div>
                ) : null}

                {/* Typing / Draft box */}
                {!isThinking && draftText ? (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl border border-border bg-card space-y-2 relative">
                      <div className="flex items-center justify-between pb-1 border-b border-border/60">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                          <Sparkles className="h-3.5 w-3.5 text-primary" />
                          <span>{t("ai_draft_label")}</span>
                        </div>
                        {isTyping && (
                          <button
                            type="button"
                            onClick={handleSkipTyping}
                            className="text-[11px] text-primary hover:underline font-medium"
                          >
                            {t("skip_typing_hint")}
                          </button>
                        )}
                      </div>

                      {isEditing ? (
                        <textarea
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          rows={4}
                          className="w-full p-2 text-xs md:text-sm bg-background border border-border rounded-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary resize-y"
                        />
                      ) : (
                        <div
                          onClick={handleSkipTyping}
                          className={`text-xs md:text-sm text-foreground/90 leading-relaxed cursor-pointer select-text ${
                            isTyping ? "relative" : ""
                          }`}
                        >
                          {displayedText}
                          {isTyping && (
                            <span className="inline-block w-1.5 h-3.5 bg-primary ms-0.5 animate-pulse align-middle" />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Actions: Edit & Approve */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditing(!isEditing)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {isEditing ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>{t("done_editing")}</span>
                          </>
                        ) : (
                          <>
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>{t("edit")}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isPublishing || isTyping}
                        onClick={handleApproveAndPublish}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-all shadow-xs disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      >
                        {isPublishing ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>{t("publishing")}</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{t("approve_and_publish")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Assurance note */}
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>{t("approval_note")}</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
            {t("select_prompt")}
          </div>
        )}
      </div>
    </div>
  );
}
