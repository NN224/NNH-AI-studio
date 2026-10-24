"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Check, ExternalLink, Pencil, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { SocialPlatform } from "./social-platforms";

const MotionCard = motion.create(Card);

interface PlatformRowProps {
  platform: SocialPlatform;
  url: string | null | undefined;
  isEditing: boolean;
  inputValue: string;
  disabled?: boolean;
  onInputChange: (value: string) => void;
  onSave: (platformId: string) => void;
  onCancel: () => void;
  onStartEdit: (platformId: string) => void;
  onRemove: (platformId: string) => void;
}

export function PlatformRow({
  platform,
  url,
  isEditing,
  inputValue,
  disabled,
  onInputChange,
  onSave,
  onCancel,
  onStartEdit,
  onRemove,
}: PlatformRowProps): React.JSX.Element {
  const t = useTranslations("socialProfiles");
  const tProfile = useTranslations("profile");
  const tSettings = useTranslations("settings");
  const Icon = platform.icon;

  return (
    <MotionCard
      key={platform.id}
      layout
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      size="compact"
      className="flex-row items-center gap-3 p-3 min-w-0 overflow-hidden"
    >
      {/* Platform Icon */}
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ui-1",
          platform.color,
        )}
      >
        <Icon className="h-4 w-4" />
      </div>

      {isEditing ? (
        /* Edit Mode */
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <Input
            value={inputValue}
            onChange={(e) => {
              onInputChange(e.target.value);
            }}
            placeholder={platform.placeholder}
            aria-label={platform.name}
            className="flex-1 min-w-0"
            disabled={disabled}
            autoFocus
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => onSave(platform.id)}
            disabled={disabled}
            aria-label={tProfile("save_changes")}
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => void onCancel()}
            disabled={disabled}
            aria-label={tProfile("cancel")}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        /* Display Mode */
        <>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ui-8">{platform.name}</p>
            <p className="truncate text-xs text-ui-6">{url}</p>
          </div>
          <div className="flex items-center gap-1">
            {url !== null && url !== undefined && url !== "" ? (
              <Button type="button" size="icon-sm" variant="ghost" asChild>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={platform.name}
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            ) : null}
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={() => onStartEdit(platform.id)}
              disabled={disabled === true}
              aria-label={t("edit")}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={() => {
                onRemove(platform.id);
              }}
              disabled={disabled}
              aria-label={tSettings("remove")}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </>
      )}
    </MotionCard>
  );
}
