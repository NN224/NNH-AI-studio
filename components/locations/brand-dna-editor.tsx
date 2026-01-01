"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, Plus, X } from "lucide-react";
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

interface BrandDNAEditorProps {
  locationId: string;
  initialDna?: BusinessDNA | null;
}

export function BrandDNAEditor({ locationId, initialDna }: BrandDNAEditorProps) {
  const [isPending, setIsPending] = useState(false);
  const isNew = !initialDna;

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

  const onSubmit = async (data: FormValues) => {
    setIsPending(true);
    try {
      const method = isNew ? "POST" : "PUT";
      const response = await fetch(`/api/locations/${locationId}/brand-dna`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save Brand DNA");
      }

      toast.success("Brand DNA saved successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setIsPending(false);
    }
  };

  // Helper for Tag Inputs
  const handleAddTag = (field: "keyServices" | "neverMention", value: string) => {
    if (!value.trim()) return;
    const currentTags = form.getValues(field) || [];
    if (!currentTags.includes(value.trim())) {
      form.setValue(field, [...currentTags, value.trim()], { shouldDirty: true });
    }
  };

  const removeTag = (field: "keyServices" | "neverMention", index: number) => {
    const currentTags = form.getValues(field) || [];
    form.setValue(
      field,
      currentTags.filter((_, i) => i !== index),
      { shouldDirty: true }
    );
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Brand Voice & DNA</h2>
          <p className="text-muted-foreground">
            Train the AI to sound exactly like your business.
          </p>
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Save className="mr-2 h-4 w-4" />
          Save Changes
        </Button>
      </div>

      <Tabs defaultValue="voice" className="w-full">
        <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
          <TabsTrigger value="voice">Voice</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge</TabsTrigger>
          <TabsTrigger value="rules">Rules</TabsTrigger>
        </TabsList>

        {/* --- VOICE TAB --- */}
        <TabsContent value="voice" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Tone & Style</CardTitle>
              <CardDescription>How should the AI sound to your customers?</CardDescription>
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
                      <SelectItem value="formal">Formal</SelectItem>
                      <SelectItem value="friendly">Friendly & Warm</SelectItem>
                      <SelectItem value="casual">Casual & Laid-back</SelectItem>
                      <SelectItem value="empathetic">Empathetic & Caring</SelectItem>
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
                      <SelectItem value="traditional">Traditional & Formal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label className="text-base">Use Emojis</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow AI to use emojis naturally in replies.
                  </p>
                </div>
                <Switch
                  checked={form.watch("useEmojis")}
                  onCheckedChange={(val) => form.setValue("useEmojis", val)}
                />
              </div>

              <div className="space-y-2">
                <Label>Email Signature / Sign-off</Label>
                <Input
                  placeholder="e.g., Best regards, The NNH Team"
                  {...form.register("signature")}
                />
                <p className="text-xs text-muted-foreground">This will be appended to every AI response.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- KNOWLEDGE TAB --- */}
        <TabsContent value="knowledge" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Business Context</CardTitle>
              <CardDescription>What should the AI know about your business?</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Business Type *</Label>
                <Input
                  placeholder="e.g., Italian Restaurant, Dental Clinic, Luxury Hotel"
                  {...form.register("businessType")}
                />
                {form.formState.errors.businessType && (
                  <p className="text-xs text-red-500">{form.formState.errors.businessType.message}</p>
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
                      const input = document.querySelector('input[placeholder="Add a service and press Enter..."]') as HTMLInputElement;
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
                    AI will share this for urgent negative reviews.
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
                <Label>Extended Knowledge Base</Label>
                <Textarea
                  placeholder="Add any additional information about your business that AI should know...&#10;&#10;Examples:&#10;- We've been in business since 1995&#10;- Our chef trained in Italy&#10;- We use only organic ingredients"
                  rows={6}
                  {...form.register("knowledgeBase")}
                />
                <p className="text-xs text-muted-foreground">
                  AI will use this context when crafting personalized responses.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* --- RULES TAB --- */}
        <TabsContent value="rules" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Guardrails & Rules</CardTitle>
              <CardDescription>Set strict boundaries for the AI.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Negative Constraints */}
              <div className="space-y-2">
                <Label className="text-red-500">Never Mention</Label>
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
                      const input = document.querySelector('input[placeholder="e.g., Competitors, Politics, Religion..."]') as HTMLInputElement;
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

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/20">
                <div className="space-y-0.5">
                  <Label className="text-base">Allow Discount Offers</Label>
                  <p className="text-sm text-muted-foreground">
                    Can AI offer a generic "discount on next visit" to appease angry customers?
                  </p>
                </div>
                <Switch
                  checked={form.watch("allowDiscountOffers")}
                  onCheckedChange={(val) => form.setValue("allowDiscountOffers", val)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </form>
  );
}
