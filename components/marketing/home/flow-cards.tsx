import type React from "react";
import { getTranslations } from "next-intl/server";
import { Check, Star } from "lucide-react";

function FlowCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <li className="rounded-md border border-border bg-card">
      <p className="border-b border-border px-4 py-2 text-xs font-medium tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="px-4 py-3 text-sm leading-relaxed">{children}</div>
    </li>
  );
}

/** The product moment as three thin cards: review in, drafted reply, published after approval. */
export async function FlowCards(): Promise<React.ReactElement> {
  const t = await getTranslations("home_v3.flow");
  return (
    <ol className="flex w-full max-w-md flex-col gap-3">
      <FlowCard label={t("review_label")}>
        <p
          className="mb-1 flex items-center gap-1 text-primary"
          role="img"
          aria-label={t("stars_label")}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <Star
              key={i}
              className={
                i < 2 ? "size-3.5 fill-current" : "size-3.5 text-border"
              }
              aria-hidden="true"
            />
          ))}
        </p>
        <p className="text-foreground">{t("review_text")}</p>
      </FlowCard>
      <FlowCard label={t("draft_label")}>
        <p className="rounded-sm border border-primary/30 bg-primary/5 p-3 text-foreground">
          {t("draft_text")}
        </p>
      </FlowCard>
      <FlowCard label={t("published_label")}>
        <p className="flex items-center gap-2 text-foreground">
          <span
            aria-hidden="true"
            className="flex size-5 items-center justify-center rounded-full bg-success-bg text-primary-foreground"
          >
            <Check className="size-3" />
          </span>
          {t("published_text")}
        </p>
      </FlowCard>
    </ol>
  );
}
