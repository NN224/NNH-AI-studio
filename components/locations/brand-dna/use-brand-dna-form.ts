"use client";

import { useState, useCallback, type Dispatch, type SetStateAction } from "react";
import { useForm, type UseFormReturn, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { BusinessDNA } from "@/lib/db/schema";
import { saveBrandDnaAction } from "@/app/actions/brand-dna";
import { regenerateKnowledgeBase } from "@/app/actions/knowledge-base";
import { useServerAction } from "@/hooks/use-server-action";
import { logError } from "@/lib/logger";
import {
  formSchema,
  type FormValues,
  type KnowledgeEntry,
  FIELD_TO_TAB,
} from "./types";

export { formSchema, type FormValues, type KnowledgeEntry, FIELD_TO_TAB };

interface UseBrandDnaFormOptions {
  locationId: string;
  initialDna?: BusinessDNA | null;
  onSaved?: (dna: BusinessDNA) => void;
  setActiveTab: Dispatch<SetStateAction<string>>;
}

export interface UseBrandDnaFormReturn {
  form: UseFormReturn<FormValues>;
  dnaId: string | null;
  hasDnaId: boolean;
  isPending: boolean;
  showRegenerateDialog: boolean;
  setShowRegenerateDialog: Dispatch<SetStateAction<boolean>>;
  setDnaId: Dispatch<SetStateAction<string | null>>;
  handleDnaCreated: (newDnaId: string, businessType?: string) => void;
  handleDialogConfirm: () => Promise<void>;
  handleDialogCancel: () => Promise<void>;
  handleSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
}

export function useBrandDnaForm({
  locationId,
  initialDna,
  onSaved,
  setActiveTab,
}: UseBrandDnaFormOptions): UseBrandDnaFormReturn {
  const t = useTranslations("brandDna");
  const [brandDNA, setBrandDNA] = useState<BusinessDNA | null>(initialDna ?? null);
  const [dnaId, setDnaId] = useState<string | null>(initialDna?.id ?? null);
  const hasDnaId = Boolean(dnaId && dnaId.trim() !== "");
  const isNew = !hasDnaId;

  const [showRegenerateDialog, setShowRegenerateDialog] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<FormValues | null>(null);
  const initialBusinessType = brandDNA?.businessType ?? "";

  const { execute: executeSaveDna, isPending } = useServerAction(saveBrandDnaAction, {
    showSuccessToast: false,
    showErrorToast: true,
  });

  const defaultValues: FormValues = {
    voiceTone: initialDna?.voiceTone ?? "friendly",
    languageStyle: initialDna?.languageStyle ?? "modern",
    useEmojis: initialDna?.useEmojis ?? true,
    signature: initialDna?.signature ?? "",
    businessType: initialDna?.businessType ?? "",
    keyServices: initialDna?.keyServices ?? [],
    contactPhone: initialDna?.contactPhone ?? "",
    contactEmail: initialDna?.contactEmail ?? "",
    refundPolicy: initialDna?.refundPolicy ?? "",
    bookingPolicy: initialDna?.bookingPolicy ?? "",
    knowledgeBase: initialDna?.knowledgeBase ?? "",
    neverMention: initialDna?.neverMention ?? [],
    allowDiscountOffers: initialDna?.allowDiscountOffers ?? false,
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const handleDnaCreated = useCallback(
    (newDnaId: string, businessType?: string): void => {
      setDnaId(newDnaId);
      setBrandDNA((prev) =>
        prev
          ? { ...prev, id: newDnaId }
          : ({
              id: newDnaId,
              locationId,
              businessType: businessType ?? "",
            } as unknown as BusinessDNA),
      );
    },
    [locationId],
  );

  const performSave = async (
    data: FormValues,
    shouldRegenerate: boolean = false,
  ): Promise<void> => {
    try {
      const result = await executeSaveDna({
        locationId,
        voiceTone: data.voiceTone,
        languageStyle: data.languageStyle,
        useEmojis: data.useEmojis,
        signature: data.signature,
        businessType: data.businessType,
        keyServices: data.keyServices,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
        refundPolicy: data.refundPolicy,
        bookingPolicy: data.bookingPolicy,
        neverMention: data.neverMention,
        allowDiscountOffers: data.allowDiscountOffers,
        knowledgeBase: data.knowledgeBase,
      });

      if (!result.success) return;

      const savedDna = result.data?.dna;
      const savedDnaId = savedDna?.id ?? null;

      if (savedDna) {
        setBrandDNA(savedDna);
        setDnaId(savedDna.id);
        onSaved?.(savedDna);
      }

      if (shouldRegenerate && savedDnaId) {
        const regenerateResult = await regenerateKnowledgeBase({
          locationId,
          dnaId: savedDnaId,
        });

        if (regenerateResult.success) {
          toast.success(t("toast_dna_updated_kb_started"));
        } else {
          logError("Failed to trigger KB regeneration:", regenerateResult.error);
          toast.error(t("toast_dna_saved_kb_failed"));
        }
      } else {
        toast.success(t("toast_saved_success"));
      }
    } finally {
      setPendingFormData(null);
      setShowRegenerateDialog(false);
    }
  };

  const onSubmit = async (data: FormValues): Promise<void> => {
    const hasChanged = !isNew && data.businessType.trim() !== initialBusinessType.trim();
    if (hasChanged) {
      setPendingFormData(data);
      setShowRegenerateDialog(true);
      return;
    }
    await performSave(data, false);
  };

  const onInvalid = (errors: FieldErrors<FormValues>): void => {
    const errorKeys = Object.keys(errors) as (keyof FormValues)[];
    if (errorKeys.length > 0) {
      const firstField = errorKeys[0];
      const targetTab = FIELD_TO_TAB[firstField];
      if (targetTab) {
        setActiveTab(targetTab);
      }
    }
    const fixFieldMsg = t.has("toast_fix_highlighted_field")
      ? t("toast_fix_highlighted_field")
      : "Please fix the highlighted field.";
    toast.error(fixFieldMsg);
  };

  const handleDialogConfirm = async (): Promise<void> => {
    if (pendingFormData) {
      await performSave(pendingFormData, true);
    }
  };

  const handleDialogCancel = async (): Promise<void> => {
    if (pendingFormData) {
      await performSave(pendingFormData, false);
    }
  };

  return {
    form,
    dnaId,
    hasDnaId,
    isPending,
    showRegenerateDialog,
    setShowRegenerateDialog,
    setDnaId,
    handleDnaCreated,
    handleDialogConfirm,
    handleDialogCancel,
    handleSubmit: form.handleSubmit(onSubmit, onInvalid),
  };
}
