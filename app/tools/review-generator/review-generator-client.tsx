"use client";

import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { useState, useMemo, useCallback } from "react";
import type React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale } from "next-intl";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import {
  getReviewGeneratorToneOptions,
  getReviewGeneratorUiCopy,
} from "@/lib/review-generator-ui";
import { GeneratedResponses } from "./_components/generated-responses";
import { pageVariants } from "./_components/page-variants";
import { ReviewGeneratorHero } from "./_components/review-generator-hero";
import { ReviewGeneratorInputForm } from "./_components/review-generator-input-form";
import { ReviewGeneratorTrustSignals } from "./_components/review-generator-trust-signals";
import { generateResponses } from "./_components/response-templates";
import type { GeneratedResponse, Tone } from "./_components/types";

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
    <>
      <ReviewGeneratorHero copy={copy} />
      <SectionFrame className="py-12 lg:py-16">
        <motion.div
          className="max-w-2xl mx-auto"
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3 }}
        >
          {/* Input Form */}
          <ReviewGeneratorInputForm
            copy={copy}
            toneOptions={toneOptions}
            locale={contentLocale}
            stars={stars}
            hoveredStar={hoveredStar}
            reviewText={reviewText}
            businessName={businessName}
            tone={tone}
            canGenerate={canGenerate}
            onStarsChange={setStars}
            onHoverStar={setHoveredStar}
            onReviewTextChange={setReviewText}
            onBusinessNameChange={setBusinessName}
            onToneChange={setTone}
            onGenerate={handleGenerate}
          />

          {/* Trust Signals */}
          {!hasGenerated && <ReviewGeneratorTrustSignals copy={copy} />}

          {/* Generated Responses */}
          <AnimatePresence>
            {hasGenerated && responses.length > 0 && (
              <GeneratedResponses
                responses={responses}
                copy={copy}
                failedCopyId={failedCopyId}
                onCopy={handleCopy}
                onReset={handleReset}
              />
            )}
          </AnimatePresence>
        </motion.div>
      </SectionFrame>
    </>
  );
}
