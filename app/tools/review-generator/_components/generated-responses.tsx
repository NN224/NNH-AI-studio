"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Check, Copy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReviewGeneratorCtaCard } from "./review-generator-cta-card";
import type { GeneratedResponse, ReviewGeneratorUiCopy } from "./types";

interface GeneratedResponsesProps {
  responses: GeneratedResponse[];
  copy: ReviewGeneratorUiCopy;
  failedCopyId: string | null;
  onCopy: (id: string, text: string) => Promise<void>;
  onReset: () => void;
}

export function GeneratedResponses({
  responses,
  copy,
  failedCopyId,
  onCopy,
  onReset,
}: GeneratedResponsesProps): React.ReactElement {
  return (
    <motion.div
      className="mt-8 space-y-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-ui-12">
          {copy.generatedResponses}
        </h3>
        <Button
          onClick={onReset}
          variant="ghost"
          size="auto"
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3.5" />
          {copy.startOver}
        </Button>
      </div>

      {responses.map((response, index) => (
        <motion.div
          key={response.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card size="compact" className="p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <span className="text-xs font-medium text-ui-6">
                {copy.variation} {index + 1}
              </span>
              <Button
                onClick={() =>
                  void onCopy(response.id, response.text)
                }
                variant="ghost"
                size="auto"
                className={`flex items-center gap-1.5 text-muted-foreground hover:text-foreground ${
                  response.copied
                    ? "text-emerald-400"
                    : failedCopyId === response.id
                      ? "text-red-400"
                      : ""
                }`}
              >
                {response.copied ? (
                  <>
                    <Check className="size-3.5" />
                    {copy.copied}
                  </>
                ) : failedCopyId === response.id ? (
                  <>
                    <Copy className="size-3.5" />
                    {copy.copyFailed}
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    {copy.copy}
                  </>
                )}
              </Button>
            </div>
            <p className="text-sm text-ui-8 leading-relaxed whitespace-pre-wrap">
              {response.text}
            </p>
          </Card>
        </motion.div>
      ))}

      {/* CTA */}
      <ReviewGeneratorCtaCard copy={copy} />
    </motion.div>
  );
}
