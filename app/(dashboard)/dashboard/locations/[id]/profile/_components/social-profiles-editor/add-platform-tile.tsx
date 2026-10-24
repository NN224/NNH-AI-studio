"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SocialPlatform } from "./social-platforms";

const MotionCard = motion.create(Card);

interface AddPlatformTileProps {
  platform: SocialPlatform;
  isAdding: boolean;
  inputValue: string;
  disabled?: boolean;
  onInputChange: (value: string) => void;
  onSave: (platformId: string) => void;
  onCancel: () => void;
  onStartEdit: (platformId: string) => void;
}

export function AddPlatformTile({
  platform,
  isAdding,
  inputValue,
  disabled,
  onInputChange,
  onSave,
  onCancel,
  onStartEdit,
}: AddPlatformTileProps): React.JSX.Element {
  const t = useTranslations("socialProfiles");
  const tProfile = useTranslations("profile");
  const Icon = platform.icon;

  if (isAdding) {
    return (
      <MotionCard
        initial={{ width: 40 }}
        animate={{ width: "100%" }}
        size="compact"
        className="flex-row items-center gap-2 p-2 min-w-0 overflow-hidden"
      >
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ui-1",
            platform.color,
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <Input
          variant="bare"
          value={inputValue}
          onChange={(e) => {
            onInputChange(e.target.value);
          }}
          placeholder={platform.placeholder}
          aria-label={platform.name}
          className="h-8 flex-1 p-0 text-sm"
          disabled={disabled}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === "Enter") onSave(platform.id);
            if (e.key === "Escape") onCancel();
          }}
        />
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={() => onSave(platform.id)}
          disabled={disabled}
          aria-label={tProfile("save_changes")}
        >
          <Check className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={() => void onCancel()}
          aria-label={tProfile("cancel")}
        >
          <X className="h-4 w-4" />
        </Button>
      </MotionCard>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      onClick={() => onStartEdit(platform.id)}
      disabled={disabled}
      aria-label={`${t("add_profile")}: ${platform.name}`}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}
