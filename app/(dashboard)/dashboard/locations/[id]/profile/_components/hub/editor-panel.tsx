"use client";

import type React from "react";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { SectionKey } from "./sections";

interface EditorPanelProps {
  section: SectionKey;
  onClose: () => void;
  children: React.ReactNode;
}

/** The existing editor, opened inline under the place card. */
export function EditorPanel({
  section,
  onClose,
  children,
}: EditorPanelProps): React.JSX.Element {
  const t = useTranslations("profile_page");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);
  return (
    <div ref={ref} className="scroll-mt-6">
      <Card size="compact" className="w-full max-w-xl space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            {t(`sections.${section}`)}
          </h3>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <X aria-hidden="true" />
            {t("close_editor")}
          </Button>
        </div>
        {children}
      </Card>
    </div>
  );
}
