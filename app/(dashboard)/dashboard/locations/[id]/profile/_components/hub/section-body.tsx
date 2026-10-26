import type React from "react";
import type { ProfileGap } from "@/lib/profile/completeness";
import { GapCard } from "./gap-card";
import { AttributeFocusContext, attributeFocusOf, GapMarks } from "./gap-marks";
import { FIELD_SECTION, type SectionKey } from "./sections";

interface SectionBodyProps {
  section: SectionKey;
  gaps: readonly ProfileGap[];
  /** The gap whose button opened this editor, if any. */
  focusGap: string | null;
  onFix: (gap: ProfileGap) => void;
  children: React.ReactNode;
}

/** An opened section: one warning row per gap inside it, then the editor with its fields marked. */
export function SectionBody({
  section,
  gaps,
  focusGap,
  onFix,
  children,
}: SectionBodyProps): React.JSX.Element {
  const own = gaps.filter((g) => FIELD_SECTION[g.field] === section);
  return (
    <div className="space-y-3">
      {own.map((gap) => (
        <GapCard key={gap.id} gap={gap} onFix={onFix} />
      ))}
      <AttributeFocusContext.Provider value={attributeFocusOf(focusGap)}>
        <GapMarks gaps={own} focusGap={focusGap}>
          {children}
        </GapMarks>
      </AttributeFocusContext.Provider>
    </div>
  );
}
