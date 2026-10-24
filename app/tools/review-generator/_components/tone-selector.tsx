"use client";

import type React from "react";
import { Button } from "@/components/ui/button";
import type { Tone, ToneOption } from "./types";

interface ToneSelectorProps {
  label: string;
  toneOptions: ToneOption[];
  tone: Tone;
  onToneChange: (tone: Tone) => void;
}

export function ToneSelector({
  label,
  toneOptions,
  tone,
  onToneChange,
}: ToneSelectorProps): React.ReactElement {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-3">
        {label}
      </label>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {toneOptions.map((t) => (
          <Button
            key={t.value}
            onClick={() => {
              onToneChange(t.value);
            }}
            variant="outline"
            size="auto"
            aria-pressed={tone === t.value}
            className="text-left px-3 py-2.5 whitespace-normal"
          >
            <div className="text-sm font-medium">{t.label}</div>
            <div className="text-caption opacity-70">{t.description}</div>
          </Button>
        ))}
      </div>
    </div>
  );
}
