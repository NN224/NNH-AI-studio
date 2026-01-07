"use client";

import { useState, useEffect, useCallback } from "react";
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
  SelectContent,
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
}

export function BrandDNAEditor({
  locationId,
  initialDna,
}: BrandDNAEditorProps) {
  const [activeTab, setActiveTab] = useState("voice");
  const isNew = !initialDna;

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
  const initialBusinessType = initialDna?.businessType || "";

  // Default Values matching business_dna table
  const defaultValues: FormValues = {
    voiceTone: initialDna?.voiceTone || "friendly",
    languageStyle: initialDna?.languageStyle || "modern",
    useEmojis: initialDna?.useEmojis ?? true,
    signature: initialDna?.signature || "",
    businessType: initialDna?.businessType || "",
    keyServices: initialDna?.keyServices || [],
    contactPhone: initialDna?.contactPhone || "",
    contactEmail: initialDna?.contactEmail || "",
    refundPolicy: initialDna?.refundPolicy || "",
    bookingPolicy: initialDna?.bookingPolicy || "",
    knowledgeBase: initialDna?.knowledgeBase || "",
    neverMention: initialDna?.neverMention || [],
    allowDiscountOffers: initialDna?.allowDiscountOffers ?? false,
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  // Load FAQ entries
  const loadFaqEntries = useCallback(async () => {
    if (!initialDna?.id) return;

    setIsLoadingFaq(true);
    try {
      const result = await getKnowledgeBase({ dnaId: initialDna.id });
      if (result.success && result.data) {
        setFaqEntries(
          (result.data as { entries: KnowledgeEntry[] }).entries || [],
        );
      }
    } catch {
      // Silent fail
    } finally {
      setIsLoadingFaq(false);
    }
  }, [initialDna?.id]);

  useEffect(() => {
    if (initialDna?.id) {
      loadFaqEntries();
    }
  }, [initialDna?.id, loadFaqEntries]);

  // Check if businessType has changed
  const hasBusinessTypeChanged = (currentValue: string): boolean => {
    if (isNew) return false; // No change detection for new DNA
    return currentValue.trim() !== initialBusinessType.trim();
  };

  // Actual save function using Server Action
  const performSave = async (
    data: FormValues,
    shouldRegenerate: boolean = false,
  ) => {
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

      // If user confirmed KB regeneration, trigger it
      if (shouldRegenerate && savedDna?.id) {
        const regenerateResult = await regenerateKnowledgeBase({
          locationId,
          dnaId: savedDna.id,
        });

        if (regenerateResult.success) {
          toast.success("Brand DNA updated and KB regeneration started.");
        } else {
          console.error(
            "Failed to trigger KB regeneration:",
            regenerateResult.error,
          );
          toast.error("Brand DNA saved, but KB regeneration failed to start.");
        }
      } else {
        toast.success("Brand DNA saved successfully!");
      }
    } finally {
      setPendingFormData(null);
      setShowRegenerateDialog(false);
    }
  };

  const onSubmit = async (data: FormValues) => {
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
  const handleDialogConfirm = async () => {
    if (pendingFormData) {
      await performSave(pendingFormData, true);
    }
  };

  // Handle dialog cancel
  const handleDialogCancel = async () => {
    if (pendingFormData) {
      // Save without regeneration
      await performSave(pendingFormData, false);
    }
  };

  // Helper for Tag Inputs
  const handleAddTag = (
    field: "keyServices" | "neverMention",
    value: string,
  ) => {
    if (!value.trim()) return;
    const currentTags = form.getValues(field) || [];
    if (!currentTags.includes(value.trim())) {
      form.setValue(field, [...currentTags, value.trim()], {
        shouldDirty: true,
      });
    }
  };

  const removeTag = (field: "keyServices" | "neverMention", index: number) => {
    const currentTags = form.getValues(field) || [];
    form.setValue(
      field,
      currentTags.filter((_, i) => i !== index),
      { shouldDirty: true },
    );
  };

  // FAQ Handlers
  const handleAutoGenerateFaq = async () => {
    setIsGeneratingFaq(true);
    try {
      const result = await autoGenerateFAQ({ locationId });
      if (result.success && result.data) {
        const data = result.data as {
          message: string;
          added: number;
          businessType: string;
        };
        toast.success(data.message);
        await loadFaqEntries();
      } else {
        toast.error(result.error || "Failed to generate FAQ");
      }
    } catch {
      toast.error("Failed to generate FAQ");
    } finally {
      setIsGeneratingFaq(false);
    }
  };

  const handleAddFaqEntry = async () => {
    if (
      !initialDna?.id ||
      !newEntry.question.trim() ||
      !newEntry.answer.trim()
    ) {
      toast.error("Question and answer are required");
      return;
    }

    try {
      const result = await addKnowledgeEntry({
        dnaId: initialDna.id,
        question: newEntry.question.trim(),
        answer: newEntry.answer.trim(),
        category: newEntry.category.trim() || undefined,
      });

      if (result.success) {
        toast.success("FAQ entry added");
        setNewEntry({ question: "", answer: "", category: "" });
        setIsAddingEntry(false);
        await loadFaqEntries();
      } else {
        toast.error(result.error || "Failed to add entry");
      }
    } catch {
      toast.error("Failed to add entry");
    }
  };

  const handleUpdateFaqEntry = async () => {
    if (!editingEntry) return;

    try {
      const result = await updateKnowledgeEntry({
        entryId: editingEntry.id,
        question: editingEntry.question,
        answer: editingEntry.answer,
        category: editingEntry.category || undefined,
      });

      if (result.success) {
        toast.success("FAQ entry updated");
        setEditingEntry(null);
        await loadFaqEntries();
      } else {
        toast.error(result.error || "Failed to update entry");
      }
    } catch {
      toast.error("Failed to update entry");
    }
  };

  const handleDeleteFaqEntry = async (entryId: string) => {
    if (!confirm("Are you sure you want to delete this FAQ entry?")) return;

    try {
      const result = await deleteKnowledgeEntry({ entryId });
      if (result.success) {
        toast.success("FAQ entry deleted");
        await loadFaqEntries();
      } else {
        toast.error(result.error || "Failed to delete entry");
      }
    } catch {
      toast.error("Failed to delete entry");
    }
  };

  // Group FAQ entries by category
  const groupedFaq = faqEntries.reduce(
    (acc, entry) => {
      const category = entry.category || "General";
      if (!acc[category]) acc[category] = [];
      acc[category].push(entry);
      return acc;
    },
    {} as Record<string, KnowledgeEntry[]>,
  );

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-pink-500">
            <Sparkles className="size-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Brand DNA</h2>
            <p className="text-muted-foreground">
              Train the AI to represent your business perfectly
            </p>
          </div>
        </div>
        <Button
          type="submit"
          isLoading={isPending}
          loadingText="Saving..."
          size="lg"
        >
          <Save className="mr-2 h-4 w-4" />
          Save All Changes
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="voice" className="flex items-center gap-2">
            <Mic className="h-4 w-4" />
            Voice
          </TabsTrigger>
          <TabsTrigger value="knowledge" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Knowledge
          </TabsTrigger>
          <TabsTrigger value="faq" className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            FAQ
            {faqEntries.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                {faqEntries.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="rules" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Rules
          </TabsTrigger>
        </TabsList>

        {/* --- VOICE TAB --- */}
        <TabsContent value="voice" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mic className="h-5 w-5 text-purple-500" />
                Tone & Style
              </CardTitle>
              <CardDescription>
                How should the AI sound when talking to your customers?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Primary Tone</Label>
                  <Select
                    value={form.watch("voiceTone")}
                    onValueChange={(val: FormValues["voiceTone"]) =>
                      form.setValue("voiceTone", val)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="formal">
                        Formal & Professional
                      </SelectItem>
                      <SelectItem value="friendly">Friendly & Warm</SelectItem>
                      <SelectItem value="casual">Casual & Laid-back</SelectItem>
                      <SelectItem value="empathetic">
                        Empathetic & Caring
                      </SelectItem>
                      <SelectItem value="witty">Witty & Fun</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Language Style</Label>
                  <Select
                    value={form.watch("languageStyle")}
                    onValueChange={(val: FormValues["languageStyle"]) =>
                      form.setValue("languageStyle", val)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="direct">Direct & Concise</SelectItem>
                      <SelectItem value="modern">Modern & Fresh</SelectItem>
                      <SelectItem value="traditional">
                        Traditional & Formal
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/30">
                <div className="space-y-0.5">
                  <Label className="text-base">Use Emojis</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow AI to use emojis naturally in replies
                  </p>
                </div>
                <Switch
                  checked={form.watch("useEmojis")}
                  onCheckedChange={(val) => form.setValue("useEmojis", val)}
                />
              </div>

              <div className="space-y-2">
                <Label>Signature / Sign-off</Label>
                <Textarea
                  placeholder={"Best regards,\nThe WOO Club Team"}
                  className="min-h-[80px] resize-none"
                  {...form.register("signature")}
                />
                <p className="text-xs text-muted-foreground">
                  Auto-generated based on business name. This will be added at
                  the end of every AI response.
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
                Business Context
              </CardTitle>
              <CardDescription>
                Information the AI uses to understand your business
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Business Type *</Label>
                <Input
                  placeholder="e.g., Italian Restaurant, Dental Clinic, Nightclub"
                  {...form.register("businessType")}
                />
                {form.formState.errors.businessType && (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.businessType.message}
                  </p>
                )}
              </div>

              {/* Key Services Tags */}
              <div className="space-y-2">
                <Label>Key Services (for SEO mentions)</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a service and press Enter..."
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
                      const input = document.querySelector(
                        'input[placeholder="Add a service and press Enter..."]',
                      ) as HTMLInputElement;
                      if (input?.value) {
                        handleAddTag("keyServices", input.value);
                        input.value = "";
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
                  <Label>Support Phone</Label>
                  <Input
                    placeholder="+971 50 123 4567"
                    {...form.register("contactPhone")}
                  />
                  <p className="text-xs text-muted-foreground">
                    AI will share this for urgent negative reviews
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Support Email</Label>
                  <Input
                    type="email"
                    placeholder="support@business.com"
                    {...form.register("contactEmail")}
                  />
                </div>
              </div>

              {/* Policies */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Refund Policy (brief)</Label>
                  <Textarea
                    placeholder="e.g., Full refund within 24 hours of booking"
                    rows={2}
                    {...form.register("refundPolicy")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Booking Policy (brief)</Label>
                  <Textarea
                    placeholder="e.g., Reservations required 48 hours in advance"
                    rows={2}
                    {...form.register("bookingPolicy")}
                  />
                </div>
              </div>

              {/* Extended Knowledge Base */}
              <div className="space-y-2">
                <Label>Extended Knowledge</Label>
                <Textarea
                  placeholder="Add any additional information about your business...&#10;&#10;Examples:&#10;- We've been in business since 1995&#10;- Our chef trained in Italy&#10;- We use only organic ingredients"
                  rows={5}
                  {...form.register("knowledgeBase")}
                />
                <p className="text-xs text-muted-foreground">
                  AI will use this context when crafting personalized responses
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
                    FAQ Knowledge Base
                  </CardTitle>
                  <CardDescription>
                    Questions and answers the AI can use to respond to customers
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={loadFaqEntries}
                    isLoading={isLoadingFaq}
                    loadingText="Refreshing..."
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAutoGenerateFaq}
                    isLoading={isGeneratingFaq}
                    loadingText="Generating..."
                  >
                    <Wand2 className="h-4 w-4 mr-2" />
                    Auto-Generate
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setIsAddingEntry(true)}
                    disabled={!initialDna?.id}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Entry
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
                        <Label>Category</Label>
                        <Input
                          placeholder="e.g., hours, contact"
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
                        <Label>Question *</Label>
                        <Input
                          placeholder="What question might customers ask?"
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
                      <Label>Answer *</Label>
                      <Textarea
                        placeholder="How should the AI respond?"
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
                        Cancel
                      </Button>
                      <Button type="button" onClick={handleAddFaqEntry}>
                        Add Entry
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Empty State */}
              {!initialDna?.id ? (
                <div className="text-center py-12">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">
                    Save Brand DNA First
                  </h3>
                  <p className="text-muted-foreground">
                    Please save the basic Brand DNA settings before adding FAQ
                    entries
                  </p>
                </div>
              ) : isLoadingFaq ? (
                <div className="text-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Loading FAQ entries...
                  </p>
                </div>
              ) : faqEntries.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">
                    No FAQ entries yet
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Add FAQ entries to help the AI answer customer questions
                    accurately
                  </p>
                  <div className="flex justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAutoGenerateFaq}
                      isLoading={isGeneratingFaq}
                      loadingText="Generating..."
                    >
                      <Wand2 className="h-4 w-4 mr-2" />
                      Auto-Generate FAQ
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setIsAddingEntry(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Manually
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
                          {entries.length}{" "}
                          {entries.length === 1 ? "entry" : "entries"}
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
                                    placeholder="Question"
                                  />
                                  <Textarea
                                    value={editingEntry.answer}
                                    onChange={(e) =>
                                      setEditingEntry({
                                        ...editingEntry,
                                        answer: e.target.value,
                                      })
                                    }
                                    placeholder="Answer"
                                    rows={2}
                                  />
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={() => setEditingEntry(null)}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={handleUpdateFaqEntry}
                                    >
                                      Save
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
                                      Used {entry.usageCount} times
                                    </p>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => setEditingEntry(entry)}
                                    >
                                      <Edit2 className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      onClick={() =>
                                        handleDeleteFaqEntry(entry.id)
                                      }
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
                Guardrails & Rules
              </CardTitle>
              <CardDescription>
                Set strict boundaries for the AI to follow
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Negative Constraints */}
              <div className="space-y-2">
                <Label className="text-red-500 font-medium">
                  Never Mention
                </Label>
                <p className="text-sm text-muted-foreground mb-2">
                  Topics or words the AI should never include in responses
                </p>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., Competitors, Politics, Religion..."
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
                      const input = document.querySelector(
                        'input[placeholder="e.g., Competitors, Politics, Religion..."]',
                      ) as HTMLInputElement;
                      if (input?.value) {
                        handleAddTag("neverMention", input.value);
                        input.value = "";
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
                  <Label className="text-base">Allow Discount Offers</Label>
                  <p className="text-sm text-muted-foreground">
                    Can AI offer a generic "discount on next visit" to appease
                    angry customers?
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
            <AlertDialogTitle>Update Knowledge Base?</AlertDialogTitle>
            <AlertDialogDescription>
              Changing the business type significantly affects your AI
              personality. We recommend regenerating your FAQs to match the new
              industry standards. This will replace existing auto-generated
              entries.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleDialogCancel}>
              No, just save
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDialogConfirm}>
              Yes, regenerate KB
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
