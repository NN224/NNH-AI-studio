"use client";

import { useTranslations } from "next-intl";
import type { UseFormReturn } from "react-hook-form";
import { Mic } from "lucide-react";
import { BRAND_DNA_LIMITS } from "@/lib/brand-dna/limits";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FormValues } from "./types";

interface VoiceTabProps {
  form: UseFormReturn<FormValues>;
}

export function VoiceTab({ form }: VoiceTabProps): React.JSX.Element {
  const t = useTranslations("brandDna");
  const signatureValue = form.watch("signature") ?? "";

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="size-5 text-purple-500" />
          <span>{t("voice_tone_style")}</span>
        </CardTitle>
        <CardDescription>{t("voice_tone_desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>{t("primary_tone")}</Label>
            <Select
              value={form.watch("voiceTone")}
              onValueChange={(val: FormValues["voiceTone"]) =>
                form.setValue("voiceTone", val, { shouldDirty: true })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <CustomSelectContent>
                <SelectItem value="formal">{t("tone_formal")}</SelectItem>
                <SelectItem value="friendly">{t("tone_friendly")}</SelectItem>
                <SelectItem value="casual">{t("tone_casual")}</SelectItem>
                <SelectItem value="empathetic">{t("tone_empathetic")}</SelectItem>
                <SelectItem value="witty">{t("tone_witty")}</SelectItem>
              </CustomSelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t("language_style")}</Label>
            <Select
              value={form.watch("languageStyle")}
              onValueChange={(val: FormValues["languageStyle"]) =>
                form.setValue("languageStyle", val, { shouldDirty: true })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <CustomSelectContent>
                <SelectItem value="direct">{t("style_direct")}</SelectItem>
                <SelectItem value="modern">{t("style_modern")}</SelectItem>
                <SelectItem value="traditional">{t("style_traditional")}</SelectItem>
              </CustomSelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border p-4 bg-muted/30">
          <div className="space-y-0.5">
            <Label className="text-base">{t("use_emojis")}</Label>
            <p className="text-sm text-muted-foreground">{t("use_emojis_desc")}</p>
          </div>
          <Switch
            checked={form.watch("useEmojis")}
            onCheckedChange={(val) =>
              form.setValue("useEmojis", val, { shouldDirty: true })
            }
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>{t("signature")}</Label>
            <span className="text-xs text-muted-foreground tabular-nums">
              {signatureValue.length} / {BRAND_DNA_LIMITS.signature}
            </span>
          </div>
          <Textarea
            placeholder={t("signature_placeholder")}
            className="min-h-[80px] resize-none"
            maxLength={BRAND_DNA_LIMITS.signature}
            {...form.register("signature")}
          />
          <p className="text-xs text-muted-foreground">{t("signature_desc")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
