"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Star,
  Sparkles,
  Clock,
  MessageSquare,
  Bell,
  Mail,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

// Zod Schema matching LocationSettings interface
const autoReplySettingsSchema = z.object({
  enabled: z.boolean(),
  rules: z.object({
    fiveStar: z.object({
      action: z.enum(["auto", "manual"]),
      tone: z.enum(["friendly", "grateful", "professional"]),
      delay: z.enum(["immediate", "1h", "24h"]),
    }),
    fourStar: z.object({
      action: z.enum(["auto", "manual"]),
      tone: z.enum(["professional", "friendly", "grateful"]),
      delay: z.enum(["immediate", "1h", "6h", "24h"]),
    }),
    threeStar: z.object({
      action: z.enum(["auto", "manual"]),
      notify: z.boolean(),
    }),
    negative: z.object({
      action: z.enum(["auto", "manual"]),
      notifyEmail: z.boolean(),
    }),
  }),
});

export type AutoReplySettingsFormValues = z.infer<
  typeof autoReplySettingsSchema
>;

interface AutoReplySettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSettings?: AutoReplySettingsFormValues;
  onSave?: (settings: AutoReplySettingsFormValues) => Promise<void> | void;
  locationId?: string;
}

const defaultSettings: AutoReplySettingsFormValues = {
  enabled: false,
  rules: {
    fiveStar: {
      action: "auto",
      tone: "grateful",
      delay: "immediate",
    },
    fourStar: {
      action: "auto",
      tone: "professional",
      delay: "1h",
    },
    threeStar: {
      action: "manual",
      notify: true,
    },
    negative: {
      action: "manual",
      notifyEmail: true,
    },
  },
};

export function AutoReplySettings({
  open,
  onOpenChange,
  initialSettings = defaultSettings,
  onSave,
  locationId,
}: AutoReplySettingsProps) {
  const t = useTranslations("autoReply");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AutoReplySettingsFormValues>({
    resolver: zodResolver(autoReplySettingsSchema),
    defaultValues: initialSettings,
  });

  // Reset form when initialSettings change (location switch)
  useEffect(() => {
    form.reset(initialSettings);
  }, [initialSettings, form]);

  const watchEnabled = form.watch("enabled");
  const watchFiveStarAction = form.watch("rules.fiveStar.action");
  const watchFourStarAction = form.watch("rules.fourStar.action");

  const onSubmit = async (data: AutoReplySettingsFormValues) => {
    if (!locationId) {
      toast.error(t("select_location_first"));
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave?.(data);
      onOpenChange(false);
    } catch {
      toast.error(t("failed_to_save"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            {t("title")}
          </SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 py-6"
          >
            {/* Master Toggle */}
            <Card className="border-2 border-purple-200 dark:border-purple-900/30">
              <CardContent className="pt-6">
                <FormField
                  control={form.control}
                  name="enabled"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between space-y-0">
                      <div className="space-y-1">
                        <FormLabel className="text-base font-semibold">
                          {t("enable_auto_reply")}
                        </FormLabel>
                        <FormDescription>
                          {t("enable_auto_reply_desc")}
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="data-[state=checked]:bg-purple-600"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Rules Configuration */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold">{t("response_rules")}</h3>
              </div>

              {/* 5-Star Reviews */}
              <Card
                className={cn(
                  "transition-all",
                  !watchEnabled && "opacity-50 pointer-events-none",
                )}
              >
                <CardHeader className="pb-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-yellow-400 text-yellow-400"
                        />
                      ))}
                    </div>
                    <Badge
                      variant="outline"
                      className="ml-auto bg-green-100 text-green-700 border-green-300 dark:bg-green-950 dark:text-green-400"
                    >
                      {t("5_stars")}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <FormField
                    control={form.control}
                    name="rules.fiveStar.action"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("action")}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={!watchEnabled}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="auto">
                              <div className="flex items-center gap-2">
                                <Sparkles className="h-4 w-4 text-purple-600" />
                                {t("auto_reply")}
                              </div>
                            </SelectItem>
                            <SelectItem value="manual">
                              {t("manual")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="rules.fiveStar.tone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("tone")}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={
                            !watchEnabled || watchFiveStarAction === "manual"
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="grateful">
                              {t("grateful")}
                            </SelectItem>
                            <SelectItem value="friendly">
                              {t("friendly")}
                            </SelectItem>
                            <SelectItem value="professional">
                              {t("professional")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="rules.fiveStar.delay"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("reply_delay")}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={
                            !watchEnabled || watchFiveStarAction === "manual"
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="immediate">
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                {t("immediate")}
                              </div>
                            </SelectItem>
                            <SelectItem value="1h">{t("1_hour")}</SelectItem>
                            <SelectItem value="24h">{t("24_hours")}</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* 4-Star Reviews */}
              <Card
                className={cn(
                  "transition-all",
                  !watchEnabled && "opacity-50 pointer-events-none",
                )}
              >
                <CardHeader className="pb-3 bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-950/20 dark:to-sky-950/20">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-yellow-400 text-yellow-400"
                        />
                      ))}
                      <Star className="h-4 w-4 fill-muted text-muted" />
                    </div>
                    <Badge
                      variant="outline"
                      className="ml-auto bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-400"
                    >
                      {t("4_stars")}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <FormField
                    control={form.control}
                    name="rules.fourStar.action"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("action")}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={!watchEnabled}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="auto">
                              <div className="flex items-center gap-2">
                                <Sparkles className="h-4 w-4 text-purple-600" />
                                {t("auto_reply")}
                              </div>
                            </SelectItem>
                            <SelectItem value="manual">
                              {t("manual")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="rules.fourStar.tone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("tone")}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={
                            !watchEnabled || watchFourStarAction === "manual"
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="professional">
                              {t("professional")}
                            </SelectItem>
                            <SelectItem value="friendly">
                              {t("friendly")}
                            </SelectItem>
                            <SelectItem value="grateful">
                              {t("grateful")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="rules.fourStar.delay"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("reply_delay")}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={
                            !watchEnabled || watchFourStarAction === "manual"
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="immediate">
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                {t("immediate")}
                              </div>
                            </SelectItem>
                            <SelectItem value="1h">{t("1_hour")}</SelectItem>
                            <SelectItem value="6h">{t("6_hours")}</SelectItem>
                            <SelectItem value="24h">{t("24_hours")}</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* 3-Star Reviews */}
              <Card
                className={cn(
                  "transition-all",
                  !watchEnabled && "opacity-50 pointer-events-none",
                )}
              >
                <CardHeader className="pb-3 bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-yellow-400 text-yellow-400"
                        />
                      ))}
                      {Array.from({ length: 2 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-muted text-muted"
                        />
                      ))}
                    </div>
                    <Badge
                      variant="outline"
                      className="ml-auto bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-950 dark:text-yellow-400"
                    >
                      {t("3_stars")}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      <span className="font-medium">
                        {t("manual_review_only")}
                      </span>
                    </div>
                    <p className="text-xs mt-1">
                      {t("requires_personal_attention")}
                    </p>
                  </div>

                  <FormField
                    control={form.control}
                    name="rules.threeStar.notify"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0 rounded-lg border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={!watchEnabled}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="cursor-pointer">
                            {t("notify_me")}
                          </FormLabel>
                          <FormDescription>
                            {t("notify_3_star_desc")}
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Negative Reviews (1-2 Stars) */}
              <Card
                className={cn(
                  "transition-all border-red-200 dark:border-red-900/30",
                  !watchEnabled && "opacity-50 pointer-events-none",
                )}
              >
                <CardHeader className="pb-3 bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-950/20 dark:to-rose-950/20">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-muted text-muted"
                        />
                      ))}
                    </div>
                    <Badge variant="destructive" className="ml-auto">
                      {t("negative_1_2_stars")}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 p-3 text-sm text-red-700 dark:text-red-400">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      <span className="font-medium">
                        {t("critical_manual_required")}
                      </span>
                    </div>
                    <p className="text-xs mt-1">
                      {t("negative_needs_attention")}
                    </p>
                  </div>

                  <FormField
                    control={form.control}
                    name="rules.negative.notifyEmail"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0 rounded-lg border border-red-200 dark:border-red-900/30 p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={!watchEnabled}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="cursor-pointer flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            {t("email_alert")}
                          </FormLabel>
                          <FormDescription>
                            {t("email_alert_desc")}
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            <Separator />

            <SheetFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={isSubmitting} className="gap-2">
                {isSubmitting ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    {t("saving")}
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {t("save_rules")}
                  </>
                )}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
