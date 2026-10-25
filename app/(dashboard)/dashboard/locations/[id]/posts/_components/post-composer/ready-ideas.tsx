"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  READY_POST_IDEAS,
  fillReadyPostIdea,
  type IdeaLanguage,
  type ReadyPostIdea,
} from "@/lib/posts/ready-post-ideas";

interface ReadyIdeasProps {
  language: IdeaLanguage;
  businessName: string;
  onUse: (idea: ReadyPostIdea, filledText: string) => void;
}

/** Built-in post ideas: free, no AI quota. One click fills text, type and button. */
export function ReadyIdeas({
  language,
  businessName,
  onUse,
}: ReadyIdeasProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold text-foreground">
          {t("ideas_title")}
        </span>
        <span className="text-muted-foreground">· {t("ideas_built_in")}</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {READY_POST_IDEAS.map((idea) => {
          const text = fillReadyPostIdea(idea.content[language], businessName);
          return (
            <Button
              key={idea.id}
              type="button"
              variant="outline"
              size="auto"
              dir={language === "ar" ? "rtl" : "ltr"}
              onClick={() => onUse(idea, text)}
              className="w-56 shrink-0 flex-col items-start gap-1 whitespace-normal p-3 text-start"
            >
              <span className="text-xs font-semibold">
                {idea.title[language]}
              </span>
              <span className="line-clamp-2 text-xs font-normal text-muted-foreground">
                {text}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
