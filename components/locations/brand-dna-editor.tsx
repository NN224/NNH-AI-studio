"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, Plus, X } from "lucide-react";
import { useServerAction } from "@/hooks/use-server-action";
import { updateLocationSettings } from "@/app/actions/location-settings";
import type { LocationSettings } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

// --- Types & Schema (Matching Backend) ---
const formSchema = z.object({
  voice: z.object({
    tone: z.enum(["formal", "casual", "friendly", "witty", "empathetic"]),
    languageStyle: z.enum(["modern", "traditional", "direct"]),
    emojis: z.boolean(),
    signature: z.string().optional(),
  }),
  knowledge: z.object({
    businessType: z.string().min(2),
    keyServices: z.array(z.string()),
    keywords: z.array(z.string()),
    contactInfo: z.object({
      phone: z.string().optional(),
      email: z.string().email().optional().or(z.literal("")),
    }).optional(),
  }),
  rules: z.object({
    neverMention: z.array(z.string()),
    offerDiscount: z.boolean(),
  }),
});

type FormValues = z.infer<typeof formSchema>;

interface BrandDNAEditorProps {
  locationId: string;
  initialSettings?: LocationSettings | null;
}

export function BrandDNAEditor({ locationId, initialSettings }: BrandDNAEditorProps) {
  const [_tagInput, setTagInput] = useState("");

  // Default Values
  const defaultValues: FormValues = {
    voice: {
      tone: initialSettings?.dna?.voiceTone || "friendly",
      languageStyle: initialSettings?.dna?.languageStyle || "direct",
      emojis: initialSettings?.dna?.useEmojis || true,
      signature: initialSettings?.dna?.signature || "",
    },
    knowledge: {
      businessType: initialSettings?.dna?.businessType || "",
      keyServices: initialSettings?.dna?.keyServices || [],
      keywords: initialSettings?.dna?.keyServices || [],
      contactInfo: { phone: initialSettings?.dna?.contactPhone || "" },
    },
    rules: {
      neverMention: initialSettings?.dna?.neverMention || [],
      offerDiscount: initialSettings?.dna?.allowDiscountOffers || false,
    },
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const { execute, isPending } = useServerAction(updateLocationSettings, {
    onSuccess: () => toast.success("Brand DNA saved successfully!"),
    onError: (err) => toast.error(err),
  });

  const onSubmit = (data: FormValues) => {
    execute({
      locationId,
      settings: {
        autoReply: initialSettings?.autoReply, // Preserve existing
        dna: data,
      },
    });
  };

  // Helper for Tag Inputs
  const handleAddTag = (
    field: "keyServices" | "keywords" | "neverMention",
    value: string
  ) => {
    if (!value.trim()) return;

    if (field === "keyServices" || field === "keywords") {
      const currentKnowledge = form.getValues("knowledge");
      const currentTags = currentKnowledge[field] || [];
      if (!currentTags.includes(value.trim())) {
        form.setValue(
          "knowledge",
          {
            ...currentKnowledge,
            [field]: [...currentTags, value.trim()],
          },
          { shouldDirty: true }
        );
      }
    } else if (field === "neverMention") {
      const currentRules = form.getValues("rules");
      const currentTags = currentRules.neverMention || [];
      if (!currentTags.includes(value.trim())) {
        form.setValue(
          "rules",
          {
            ...currentRules,
            neverMention: [...currentTags, value.trim()],
          },
          { shouldDirty: true }
        );
      }
    }
    setTagInput("");
  };

  const removeTag = (
    field: "keyServices" | "keywords" | "neverMention",
    index: number
  ) => {
    if (field === "keyServices" || field === "keywords") {
      const currentKnowledge = form.getValues("knowledge");
      const currentTags = currentKnowledge[field] || [];
      form.setValue(
        "knowledge",
        {
          ...currentKnowledge,
          [field]: currentTags.filter((_, i: number) => i !== index),
        },
        { shouldDirty: true }
      );
    } else if (field === "neverMention") {
      const currentRules = form.getValues("rules");
      const currentTags = currentRules.neverMention || [];
      form.setValue(
        "rules",
        {
          ...currentRules,
          neverMention: currentTags.filter((_, i: number) => i !== index),
        },
        { shouldDirty: true }
      );
    }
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
          <TabsTrigger value="voice">Voice 🗣️</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge 🧠</TabsTrigger>
          <TabsTrigger value="rules">Rules 🛡️</TabsTrigger>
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
                    value={form.watch("voice.tone")}
                    onValueChange={(val: "formal" | "casual" | "friendly" | "witty" | "empathetic") =>
                      form.setValue("voice.tone", val)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="formal">Formal 👔</SelectItem>
                      <SelectItem value="friendly">Friendly & Warm 😊</SelectItem>
                      <SelectItem value="casual">Casual & Laid-back 😎</SelectItem>
                      <SelectItem value="empathetic">Empathetic & Caring ❤️</SelectItem>
                      <SelectItem value="witty">Witty & Fun ⚡</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Language Style</Label>
                  <Select
                    value={form.watch("voice.languageStyle")}
                    onValueChange={(val: "modern" | "traditional" | "direct") =>
                      form.setValue("voice.languageStyle", val)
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
                  checked={form.watch("voice.emojis")}
                  onCheckedChange={(val) => form.setValue("voice.emojis", val)}
                />
              </div>

              <div className="space-y-2">
                <Label>Email Signature / Sign-off</Label>
                <Input
                  placeholder="e.g., Best regards, The NNH Team"
                  {...form.register("voice.signature")}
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
                <Label>Business Type</Label>
                <Input
                  placeholder="e.g., Italian Restaurant, Dental Clinic, Spa"
                  {...form.register("knowledge.businessType")}
                />
              </div>

              {/* Key Services Tags */}
              <div className="space-y-2">
                <Label>Key Services (SEO Keywords)</Label>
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
                  {form.watch("knowledge.keyServices")?.map((tag, i) => (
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

              {/* Keywords Tags */}
              <div className="space-y-2">
                <Label>Keywords (SEO)</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a keyword and press Enter..."
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag("keywords", e.currentTarget.value);
                        e.currentTarget.value = "";
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      const input = document.querySelector('input[placeholder="Add a keyword and press Enter..."]') as HTMLInputElement;
                      if (input?.value) {
                        handleAddTag("keywords", input.value);
                        input.value = "";
                      }
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.watch("knowledge.keywords")?.map((tag, i) => (
                    <Badge key={i} variant="secondary" className="px-3 py-1">
                      {tag}
                      <X
                        className="ml-2 h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => removeTag("keywords", i)}
                      />
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Support Phone */}
              <div className="space-y-2">
                <Label>Emergency/Support Phone</Label>
                <Input
                  placeholder="+971 50..."
                  {...form.register("knowledge.contactInfo.phone")}
                />
                <p className="text-xs text-muted-foreground">
                  AI will only share this for urgent negative reviews (1-2 stars).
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
                  {form.watch("rules.neverMention")?.map((tag, i) => (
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
                  checked={form.watch("rules.offerDiscount")}
                  onCheckedChange={(val) => form.setValue("rules.offerDiscount", val)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </form>
  );
}

