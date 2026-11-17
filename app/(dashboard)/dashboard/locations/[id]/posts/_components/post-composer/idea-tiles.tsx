"use client";

import { useState } from "react";
import {
  CalendarHeart,
  Camera,
  Clock,
  Heart,
  type LucideIcon,
  PartyPopper,
  Sparkles,
  Tag,
  Ticket,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import type { PendingSuggestionItem } from "@/app/data/posts";
import {
  READY_POST_IDEAS,
  fillReadyPostIdea,
  type IdeaLanguage,
  type ReadyPostIdea,
} from "@/lib/posts/ready-post-ideas";

// One look per built-in idea, in the order of READY_POST_IDEAS.
const IDEA_LOOKS: ReadonlyArray<{ icon: LucideIcon; tone: IconChipTone }> = [
  { icon: CalendarHeart, tone: "info" },
  { icon: Heart, tone: "danger" },
  { icon: Sparkles, tone: "brand" },
  { icon: Ticket, tone: "success" },
  { icon: Clock, tone: "info" },
  { icon: Tag, tone: "warning" },
  { icon: PartyPopper, tone: "brand" },
  { icon: Camera, tone: "success" },
];

interface IdeaTilesProps {
  suggestions: PendingSuggestionItem[];
  language: IdeaLanguage;
  businessName: string;
  onUseSuggestion: (suggestion: PendingSuggestionItem) => void;
  onUseIdea: (idea: ReadyPostIdea, filledText: string) => void;
}

/** One grid: the weekly AI suggestion first (recommended), then the free built-in ideas. */
export function IdeaTiles({
  suggestions,
  language,
  businessName,
  onUseSuggestion,
  onUseIdea,
}: IdeaTilesProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const [first, ...others] = suggestions;
  // Four ideas are enough to start from; the rest stay one click away.
  const [showAll, setShowAll] = useState(false);
  const ideas = showAll ? READY_POST_IDEAS : READY_POST_IDEAS.slice(0, 4);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {first && (
        <Card
          size="compact"
          className="gap-3 border-primary/25 bg-primary/5 p-5 sm:col-span-2"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold text-brand">
            <IconChip icon={Sparkles} tone="brand" size="sm" />
            <span>{t("suggested_for_you")}</span>
          </div>
          <p dir="auto" className="line-clamp-3 text-base leading-relaxed">
            {first.content}
          </p>
          <Button
            type="button"
            variant="soft"
            size="sm"
            className="w-fit"
            onClick={() => onUseSuggestion(first)}
          >
            {t("ready_use")}
          </Button>
        </Card>
      )}
      {others.map((suggestion) => (
        <Button
          key={suggestion.id}
          type="button"
          variant="outline"
          size="auto"
          onClick={() => onUseSuggestion(suggestion)}
          className="flex-col items-start gap-1 whitespace-normal p-3 text-start"
        >
          <span className="text-xs font-semibold">
            {t("suggested_for_you")}
          </span>
          <span
            dir="auto"
            className="line-clamp-2 text-xs font-normal text-muted-foreground"
          >
            {suggestion.content}
          </span>
        </Button>
      ))}
      {ideas.map((idea, index) => {
        const text = fillReadyPostIdea(idea.content[language], businessName);
        const look = IDEA_LOOKS[index % IDEA_LOOKS.length];
        return (
          <Button
            key={idea.id}
            type="button"
            variant="outline"
            size="auto"
            dir={language === "ar" ? "rtl" : "ltr"}
            onClick={() => onUseIdea(idea, text)}
            className="items-start justify-start gap-3 whitespace-normal p-4 text-start"
          >
            <IconChip icon={look.icon} tone={look.tone} size="sm" />
            <span className="min-w-0 space-y-1">
              <span className="block text-sm font-semibold">
                {idea.title[language]}
              </span>
              <span className="line-clamp-2 block text-sm font-normal text-muted-foreground">
                {text}
              </span>
            </span>
          </Button>
        );
      })}
      {READY_POST_IDEAS.length > 4 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={showAll}
          onClick={() => setShowAll((value) => !value)}
          className="w-fit sm:col-span-2"
        >
          {t(showAll ? "ideas_less" : "ideas_more")}
        </Button>
      )}
    </div>
  );
}
