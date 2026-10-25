"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Sparkles,
  Save,
  Mic,
  BookOpen,
  MessageCircle,
  Shield,
} from "lucide-react";
import type { BusinessDNA } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useBrandDnaForm } from "./use-brand-dna-form";
import { VoiceTab } from "./voice-tab";
import { BusinessTab } from "./business-tab";
import { FaqTab } from "./faq-tab";
import { GuardrailsTab } from "./guardrails-tab";

interface BrandDNAEditorProps {
  locationId: string;
  initialDna?: BusinessDNA | null;
  onSaved?: (dna: BusinessDNA) => void;
}

export function BrandDNAEditor({
  locationId,
  initialDna,
  onSaved,
}: BrandDNAEditorProps): React.JSX.Element {
  const t = useTranslations("brandDna");
  const [activeTab, setActiveTab] = useState("voice");
  const [faqCount, setFaqCount] = useState(0);

  const {
    form,
    dnaId,
    isPending,
    showRegenerateDialog,
    setShowRegenerateDialog,
    handleDnaCreated,
    handleDialogConfirm,
    handleDialogCancel,
    handleSubmit,
  } = useBrandDnaForm({
    locationId,
    initialDna,
    onSaved,
    setActiveTab,
  });

  const aiExplanation = t.has("ai_explanation")
    ? t("ai_explanation")
    : "Used by the AI when it writes your review replies, posts and assistant answers. Nothing here is published on Google.";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted border border-border text-foreground shadow-xs">
            <Sparkles className="size-6 text-brand" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t("title")}</h2>
            <p className="text-muted-foreground">{t("description")}</p>
          </div>
        </div>
        <Button
          type="submit"
          isLoading={isPending}
          loadingText={t("saving")}
          size="lg"
          className="self-start sm:self-auto"
        >
          <Save className="me-2 size-4" />
          <span>{t("save_all_changes")}</span>
        </Button>
      </div>

      {/* AI Explanation Banner */}
      <Card
        size="compact"
        className="flex-row items-center gap-2.5 bg-muted/40 text-sm text-muted-foreground"
      >
        <Sparkles className="size-4 shrink-0 text-primary" />
        <span>{aiExplanation}</span>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto gap-1 p-1">
          <TabsTrigger
            value="voice"
            className="flex items-center justify-center gap-2 py-2"
          >
            <Mic className="size-4 me-1.5" />
            <span>{t("tab_voice")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="business"
            className="flex items-center justify-center gap-2 py-2"
          >
            <BookOpen className="size-4 me-1.5" />
            <span>{t("tab_knowledge")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="faq"
            className="flex items-center justify-center gap-2 py-2"
          >
            <MessageCircle className="size-4 me-1.5" />
            <span>{t("tab_faq")}</span>
            {faqCount > 0 && (
              <Badge variant="secondary" className="ms-1.5 h-5 px-1.5 text-xs">
                {faqCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="guardrails"
            className="flex items-center justify-center gap-2 py-2"
          >
            <Shield className="size-4 me-1.5" />
            <span>{t("tab_rules")}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="voice" className="mt-6 space-y-4">
          <VoiceTab form={form} />
        </TabsContent>

        <TabsContent value="business" className="mt-6 space-y-4">
          <BusinessTab form={form} />
        </TabsContent>

        <TabsContent value="faq" className="mt-6 space-y-4">
          <FaqTab
            locationId={locationId}
            dnaId={dnaId}
            onDnaCreated={handleDnaCreated}
            onFaqCountChange={setFaqCount}
          />
        </TabsContent>

        <TabsContent value="guardrails" className="mt-6 space-y-4">
          <GuardrailsTab form={form} />
        </TabsContent>
      </Tabs>

      {/* KB Regeneration Confirmation Dialog */}
      <AlertDialog
        open={showRegenerateDialog}
        onOpenChange={setShowRegenerateDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("dialog_update_kb_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("dialog_update_kb_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => void handleDialogCancel()}>
              {t("dialog_no_just_save")}
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDialogConfirm()}>
              {t("dialog_yes_regenerate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
