"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Save,
  Plus,
  X,
  Sparkles,
  Mic,
  BookOpen,
  Shield,
  MessageCircle,
  Edit2,
  Trash2,
  Wand2,
  RefreshCw,
} from "lucide-react";
import type { BusinessDNA } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  getKnowledgeBase,
  addKnowledgeEntry,
  updateKnowledgeEntry,
  deleteKnowledgeEntry,
  autoGenerateFAQ,
  regenerateKnowledgeBase,
} from "@/app/actions/knowledge-base";
import { saveBrandDnaAction } from "@/app/actions/brand-dna";
import { useServerAction } from "@/hooks/use-server-action";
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
import { logError } from "@/lib/logger";

const isDefined = <T,>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

// --- Schema matching business_dna table ---
const formSchema = z.object({
  // Voice Configuration
  voiceTone: z.enum(["formal", "casual", "friendly", "witty", "empathetic"]),
  languageStyle: z.enum(["modern", "traditional", "direct"]),
  useEmojis: z.boolean(),
  signature: z.string().optional(),

  // Knowledge Base
  businessType: z.string().min(2, "Business type is required"),
  keyServices: z.array(z.string()),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email().optional().or(z.literal("")),
  refundPolicy: z.string().optional(),
  bookingPolicy: z.string().optional(),
  knowledgeBase: z.string().optional(),

  // Rules and Restrictions
  neverMention: z.array(z.string()),
  allowDiscountOffers: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

interface KnowledgeEntry {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  usageCount: number;
  confidenceScore: number;
  createdAt: Date;
  updatedAt: Date;
}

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
  const keyServicesInputRef = useRef<HTMLInputElement>(null);
  const neverMentionInputRef = useRef<HTMLInputElement>(null);
  const [brandDNA, setBrandDNA] = useState<BusinessDNA | null>(
    initialDna ?? null,
  );
  const dnaId = brandDNA?.id ?? null;
  const hasDnaId = hasValue(dnaId);
  const isNew = !hasDnaId;

  // Server Action for saving Brand DNA
  const { execute: executeSaveDna, isPending } = useServerAction(
    saveBrandDnaAction,
    {
      showSuccessToast: false, // We handle toasts manually for KB regeneration flow
      showErrorToast: true,
    },
  );

  // FAQ State
  const [faqEntries, setFaqEntries] = useState<KnowledgeEntry[]>([]);
  const [isLoadingFaq, setIsLoadingFaq] = useState(false);
  const [isGeneratingFaq, setIsGeneratingFaq] = useState(false);
  const [editingEntry, setEditingEntry] = useState<KnowledgeEntry | null>(null);
  const [isAddingEntry, setIsAddingEntry] = useState(false);
  const [newEntry, setNewEntry] = useState({
    question: "",
    answer: "",
    category: "",
  });

  // KB Regeneration Dialog State
  const [showRegenerateDialog, setShowRegenerateDialog] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<FormValues | null>(
    null,
  );
  const initialBusinessType = brandDNA?.businessType ?? "";

  // Default Values matching business_dna table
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

  // Load FAQ entries
  const loadFaqEntries = useCallback(async (): Promise<void> => {
    if (!hasValue(dnaId)) return;

    setIsLoadingFaq(true);
    try {
      const result = await getKnowledgeBase({ dnaId });
      if (result.success && isDefined(result.data)) {
        const entries = (result.data as { entries?: KnowledgeEntry[] }).entries;
        setFaqEntries(entries ?? []);
      }
    } catch {
      // Silent fail
    } finally {
      setIsLoadingFaq(false);
    }
  }, [dnaId]);

  useEffect(() => {
    if (hasValue(dnaId)) {
      void loadFaqEntries();
    }
  }, [dnaId, loadFaqEntries]);

  // Check if businessType has changed
  const hasBusinessTypeChanged = (currentValue: string): boolean => {
    if (isNew) return false; // No change detection for new DNA
    return currentValue.trim() !== initialBusinessType.trim();
  };

  // Actual save function using Server Action
  const performSave = async (
    data: FormValues,
    shouldRegenerate: boolean = false,
  ): Promise<void> => {
    try {
      const result = await executeSaveDna({
        locationId,
        voiceTone: data.voiceTone as
          | "formal"
          | "casual"
          | "friendly"
          | "witty"
          | "empathetic",
        languageStyle: data.languageStyle as
          | "modern"
          | "traditional"
          | "direct",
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

      if (!result.success) {
        // Error already shown by hook
        return;
      }

      const savedDna = result.data?.dna;
      const savedDnaId = savedDna?.id ?? null;

      if (savedDna !== undefined && savedDna !== null) {
        setBrandDNA(savedDna);
        onSaved?.(savedDna);
      }

      // If user confirmed KB regeneration, trigger it
      if (shouldRegenerate && hasValue(savedDnaId)) {
        const regenerateResult = await regenerateKnowledgeBase({
          locationId,
          dnaId: savedDnaId,
        });

        if (regenerateResult.success) {
          toast.success(t("toast_dna_updated_kb_started"));
        } else {
          logError(
            "Failed to trigger KB regeneration:",
            regenerateResult.error,
          );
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
    // Check if businessType changed and this is an update (not new)
    if (!isNew && hasBusinessTypeChanged(data.businessType)) {
      // Store form data and show confirmation dialog
      setPendingFormData(data);
      setShowRegenerateDialog(true);
      return;
    }

    // No change or new DNA - save directly
    await performSave(data, false);
  };

  // Handle dialog confirmation
  const handleDialogConfirm = async (): Promise<void> => {
    if (isDefined(pendingFormData)) {
      await performSave(pendingFormData, true);
    }
  };

  // Handle dialog cancel
  const handleDialogCancel = async (): Promise<void> => {
    if (isDefined(pendingFormData)) {
      // Save without regeneration
      await performSave(pendingFormData, false);
    }
  };

  // Helper for Tag Inputs
  const handleAddTag = (
    field: "keyServices" | "neverMention",
    value: string,
  ): void => {
    const trimmedValue = value.trim();
    if (trimmedValue === "") return;
    const currentTags = form.getValues(field) ?? [];
    if (!currentTags.includes(trimmedValue)) {
      form.setValue(field, [...currentTags, trimmedValue], {
        shouldDirty: true,
      });
    }
  };

  const removeTag = (
    field: "keyServices" | "neverMention",
    index: number,
  ): void => {
    const currentTags = form.getValues(field) ?? [];
    form.setValue(
      field,
      currentTags.filter((_, i) => i !== index),
      { shouldDirty: true },
    );
  };

  // FAQ Handlers
  const handleAutoGenerateFaq = async (): Promise<void> => {
    setIsGeneratingFaq(true);
    try {
      const result = await autoGenerateFAQ({ locationId });
      if (result.success && isDefined(result.data)) {
        const data = result.data as {
          message: string;
          added: number;
          businessType: string;
        };
        toast.success(data.message);
        await loadFaqEntries();
      } else {
        toast.error(result.error ?? t("toast_faq_generate_failed"));
      }
    } catch {
      toast.error(t("toast_faq_generate_failed"));
    } finally {
      setIsGeneratingFaq(false);
    }
  };

  const handleAddFaqEntry = async (): Promise<void> => {
    const dnaIdValue = dnaId;
    const question = newEntry.question.trim();
    const answer = newEntry.answer.trim();
    const category = newEntry.category.trim();

    if (!hasValue(dnaIdValue) || question === "" || answer === "") {
      toast.error(t("toast_qa_required"));
      return;
    }

    try {
      const result = await addKnowledgeEntry({
        dnaId: dnaIdValue,
        question,
        answer,
        category: category === "" ? undefined : category,
      });

      if (result.success) {
        toast.success(t("toast_faq_added"));
        setNewEntry({ question: "", answer: "", category: "" });
        setIsAddingEntry(false);
        await loadFaqEntries();
      } else {
        toast.error(result.error ?? t("toast_add_failed"));
      }
    } catch {
      toast.error(t("toast_add_failed"));
    }
  };

  const handleUpdateFaqEntry = async (): Promise<void> => {
    if (!isDefined(editingEntry)) return;

    const entry = editingEntry;
    const category = entry.category ?? "";

    try {
      const result = await updateKnowledgeEntry({
        entryId: entry.id,
        question: entry.question,
        answer: entry.answer,
        category: hasValue(category) ? category : undefined,
      });

      if (result.success) {
        toast.success(t("toast_faq_updated"));
        setEditingEntry(null);
        await loadFaqEntries();
      } else {
        toast.error(result.error ?? t("toast_update_failed"));
      }
    } catch {
      toast.error(t("toast_update_failed"));
    }
  };

  const handleDeleteFaqEntry = async (entryId: string): Promise<void> => {
    if (!confirm(t("confirm_delete_faq"))) return;

    try {
      const result = await deleteKnowledgeEntry({ entryId });
      if (result.success) {
        toast.success(t("toast_faq_deleted"));
        await loadFaqEntries();
      } else {
        toast.error(result.error ?? t("toast_delete_failed"));
      }
    } catch {
      toast.error(t("toast_delete_failed"));
    }
  };

  // Group FAQ entries by category
  const groupedFaq = faqEntries.reduce<Record<string, KnowledgeEntry[]>>(
    (acc, entry) => {
      const category = hasValue(entry.category) ? entry.category : "General";
      if (!Object.prototype.hasOwnProperty.call(acc, category)) {
        acc[category] = [];
      }
      acc[category].push(entry);
      return acc;
    },
    {},
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit(onSubmit)(e);
      }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-pink-500">
            <Sparkles className="size-6 text-white" />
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
        >
          <Save className="mr-2 h-4 w-4" />
          {t("save_all_changes")}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="voice" className="flex items-center gap-2">
            <Mic className="h-4 w-4" />
            {t("tab_voice")}
          </TabsTrigger>
          <TabsTrigger value="knowledge" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            {t("tab_knowledge")}
          </TabsTrigger>
          <TabsTrigger value="faq" className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            {t("tab_faq")}
            {faqEntries.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                {faqEntries.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="rules" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            {t("tab_rules")}
          </TabsTrigger>
        </TabsList>

        {/* --- VOICE TAB --- */}
        <TabsContent value="voice" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mic className="h-5 w-5 text-purple-500" />
                {t("voice_tone_style")}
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
                      form.setValue("voiceTone", val)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <CustomSelectContent>
                      <SelectItem value="formal">{t("tone_formal")}</SelectItem>
                      <SelectItem value="friendly">
                        {t("tone_friendly")}
                      </SelectItem>
                      <SelectItem value="casual">{t("tone_casual")}</SelectItem>
                      <SelectItem value="empathetic">
                        {t("tone_empathetic")}
                      </SelectItem>
                      <SelectItem value="witty">{t("tone_witty")}</SelectItem>
                    </CustomSelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("language_style")}</Label>
                  <Select
                    value={form.watch("languageStyle")}
                    onValueChange={(val: FormValues["languageStyle"]) =>
                      form.setValue("languageStyle", val)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <CustomSelectContent>
                      <SelectItem value="direct">
                        {t("style_direct")}
                      </SelectItem>
                      <SelectItem value="modern">
                        {t("style_modern")}
                      </SelectItem>
                      <SelectItem value="traditional">
                        {t("style_traditional")}
                      </SelectItem>
                    </CustomSelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/30">
                <div className="space-y-0.5">
                  <Label className="text-base">{t("use_emojis")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("use_emojis_desc")}
                  </p>
                </div>
                <Switch
                  checked={form.watch("useEmojis")}
                  onCheckedChange={(val) => form.setValue("useEmojis", val)}
                />
              </div>

              <div className="space-y-2">
                <Label>{t("signature")}</Label>
                <Textarea
                  placeholder={t("signature_placeholder")}
                  className="min-h-[80px] resize-none"
                  {...form.register("signature")}
                />
                <p className="text-xs text-muted-foreground">
                  {t("signature_desc")}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- KNOWLEDGE TAB --- */}
        <TabsContent value="knowledge" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-blue-500" />
                {t("business_context")}
              </CardTitle>
              <CardDescription>{t("business_context_desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>{t("business_type")} *</Label>
                <Input
                  placeholder={t("business_type_placeholder")}
                  {...form.register("businessType")}
                />
                {isDefined(form.formState.errors.businessType) && (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.businessType.message}
                  </p>
                )}
              </div>

              {/* Key Services Tags */}
              <div className="space-y-2">
                <Label>{t("key_services")}</Label>
                <div className="flex gap-2">
                  <Input
                    ref={keyServicesInputRef}
                    placeholder={t("add_service_placeholder")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag("keyServices", e.currentTarget.value);
                        e.currentTarget.value = "";
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      if (hasValue(keyServicesInputRef.current?.value)) {
                        handleAddTag(
                          "keyServices",
                          keyServicesInputRef.current.value,
                        );
                        keyServicesInputRef.current.value = "";
                      }
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.watch("keyServices")?.map((tag, i) => (
                    <Badge key={i} variant="secondary" className="px-3 py-1">
                      {tag}
                      <X
                        className="ml-2 h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => removeTag("keyServices", i)}
                      />
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Contact Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("support_phone")}</Label>
                  <Input
                    placeholder={t("support_phone_placeholder")}
                    {...form.register("contactPhone")}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("support_phone_desc")}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>{t("support_email")}</Label>
                  <Input
                    type="email"
                    placeholder={t("support_email_placeholder")}
                    {...form.register("contactEmail")}
                  />
                </div>
              </div>

              {/* Policies */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("refund_policy")}</Label>
                  <Textarea
                    placeholder={t("refund_policy_placeholder")}
                    rows={2}
                    {...form.register("refundPolicy")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("booking_policy")}</Label>
                  <Textarea
                    placeholder={t("booking_policy_placeholder")}
                    rows={2}
                    {...form.register("bookingPolicy")}
                  />
                </div>
              </div>

              {/* Extended Knowledge Base */}
              <div className="space-y-2">
                <Label>{t("extended_knowledge")}</Label>
                <Textarea
                  placeholder={t("extended_knowledge_placeholder")}
                  rows={5}
                  {...form.register("knowledgeBase")}
                />
                <p className="text-xs text-muted-foreground">
                  {t("extended_knowledge_desc")}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- FAQ TAB --- */}
        <TabsContent value="faq" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-green-500" />
                    {t("faq_title")}
                  </CardTitle>
                  <CardDescription>{t("faq_desc")}</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      void loadFaqEntries();
                    }}
                    isLoading={isLoadingFaq}
                    loadingText={t("refreshing")}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    {t("refresh")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      void handleAutoGenerateFaq();
                    }}
                    isLoading={isGeneratingFaq}
                    loadingText={t("generating")}
                  >
                    <Wand2 className="h-4 w-4 mr-2" />
                    {t("auto_generate")}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setIsAddingEntry(true)}
                    disabled={!hasDnaId}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t("add_entry")}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Add Entry Form */}
              {isAddingEntry && (
                <Card className="mb-6 border-dashed border-green-500/50 bg-green-500/5">
                  <CardContent className="pt-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="md:col-span-1">
                        <Label>{t("category")}</Label>
                        <Input
                          placeholder={t("category_placeholder")}
                          value={newEntry.category}
                          onChange={(e) =>
                            setNewEntry({
                              ...newEntry,
                              category: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="md:col-span-3">
                        <Label>{t("question")} *</Label>
                        <Input
                          placeholder={t("question_placeholder")}
                          value={newEntry.question}
                          onChange={(e) =>
                            setNewEntry({
                              ...newEntry,
                              question: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                    <div>
                      <Label>{t("answer")} *</Label>
                      <Textarea
                        placeholder={t("answer_placeholder")}
                        rows={3}
                        value={newEntry.answer}
                        onChange={(e) =>
                          setNewEntry({ ...newEntry, answer: e.target.value })
                        }
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsAddingEntry(false);
                          setNewEntry({
                            question: "",
                            answer: "",
                            category: "",
                          });
                        }}
                      >
                        {t("cancel")}
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          void handleAddFaqEntry();
                        }}
                      >
                        {t("add_entry")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Empty State */}
              {!hasDnaId ? (
                <div className="text-center py-12">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">
                    {t("save_dna_first")}
                  </h3>
                  <p className="text-muted-foreground">
                    {t("save_dna_first_desc")}
                  </p>
                </div>
              ) : isLoadingFaq ? (
                <div className="text-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                  <p className="text-muted-foreground">{t("loading_faq")}</p>
                </div>
              ) : faqEntries.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">
                    {t("no_faq_yet")}
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {t("no_faq_desc")}
                  </p>
                  <div className="flex justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        void handleAutoGenerateFaq();
                      }}
                      isLoading={isGeneratingFaq}
                      loadingText={t("generating")}
                    >
                      <Wand2 className="h-4 w-4 mr-2" />
                      {t("auto_generate_faq")}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setIsAddingEntry(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {t("add_manually")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(groupedFaq).map(([category, entries]) => (
                    <div key={category}>
                      <div className="flex items-center gap-2 mb-3">
                        <Badge variant="outline" className="font-medium">
                          {category}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {entries.length === 1
                            ? t("entry_count", { count: entries.length })
                            : t("entries_count", { count: entries.length })}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {entries.map((entry) => (
                          <Card
                            key={entry.id}
                            className="hover:bg-muted/30 transition-colors"
                          >
                            <CardContent className="py-4">
                              {editingEntry?.id === entry.id ? (
                                <div className="space-y-3">
                                  <Input
                                    value={editingEntry.question}
                                    onChange={(e) =>
                                      setEditingEntry({
                                        ...editingEntry,
                                        question: e.target.value,
                                      })
                                    }
                                    placeholder={t("question")}
                                  />
                                  <Textarea
                                    value={editingEntry.answer}
                                    onChange={(e) =>
                                      setEditingEntry({
                                        ...editingEntry,
                                        answer: e.target.value,
                                      })
                                    }
                                    placeholder={t("answer")}
                                    rows={2}
                                  />
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={() => setEditingEntry(null)}
                                    >
                                      {t("cancel")}
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => {
                                        void handleUpdateFaqEntry();
                                      }}
                                    >
                                      {t("save")}
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1 space-y-1">
                                    <p className="font-medium">
                                      Q: {entry.question}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      A: {entry.answer}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {t("used_times", {
                                        count: entry.usageCount,
                                      })}
                                    </p>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => {
                                        setEditingEntry(entry);
                                      }}
                                    >
                                      <Edit2 className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => {
                                        void handleDeleteFaqEntry(entry.id);
                                      }}
                                    >
                                      <Trash2 className="h-4 w-4 text-red-500" />
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- RULES TAB --- */}
        <TabsContent value="rules" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-red-500" />
                {t("guardrails_title")}
              </CardTitle>
              <CardDescription>{t("guardrails_desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Negative Constraints */}
              <div className="space-y-2">
                <Label className="text-red-500 font-medium">
                  {t("never_mention")}
                </Label>
                <p className="text-sm text-muted-foreground mb-2">
                  {t("never_mention_desc")}
                </p>
                <div className="flex gap-2">
                  <Input
                    ref={neverMentionInputRef}
                    placeholder={t("never_mention_placeholder")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag("neverMention", e.currentTarget.value);
                        e.currentTarget.value = "";
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      if (hasValue(neverMentionInputRef.current?.value)) {
                        handleAddTag(
                          "neverMention",
                          neverMentionInputRef.current.value,
                        );
                        neverMentionInputRef.current.value = "";
                      }
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.watch("neverMention")?.map((tag, i) => (
                    <Badge key={i} variant="destructive" className="px-3 py-1">
                      {tag}
                      <X
                        className="ml-2 h-3 w-3 cursor-pointer hover:text-white"
                        onClick={() => removeTag("neverMention", i)}
                      />
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/30">
                <div className="space-y-0.5">
                  <Label className="text-base">{t("allow_discount")}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t("allow_discount_desc")}
                  </p>
                </div>
                <Switch
                  checked={form.watch("allowDiscountOffers")}
                  onCheckedChange={(val) =>
                    form.setValue("allowDiscountOffers", val)
                  }
                />
              </div>
            </CardContent>
          </Card>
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
            <AlertDialogCancel
              onClick={() => {
                void handleDialogCancel();
              }}
            >
              {t("dialog_no_just_save")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                void handleDialogConfirm();
              }}
            >
              {t("dialog_yes_regenerate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
