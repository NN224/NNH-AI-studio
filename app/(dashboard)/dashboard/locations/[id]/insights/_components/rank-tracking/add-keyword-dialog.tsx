"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { addKeyword } from "@/app/actions/keywords";

const formSchema = z.object({
  keyword: z
    .string()
    .min(2, "Keyword must be at least 2 characters")
    .max(100, "Keyword must be less than 100 characters"),
});

interface AddKeywordDialogProps {
  locationId: string;
  onSuccess?: () => void;
}

export function AddKeywordDialog({
  locationId,
  onSuccess,
}: AddKeywordDialogProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const t = useTranslations("insights");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      keyword: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    try {
      const result = await addKeyword({
        locationId,
        keyword: values.keyword,
      });

      if (result?.success && result.data?.success) {
        toast.success(t("add_keyword_success", { term: values.keyword }));
        form.reset();
        setOpen(false);
        onSuccess?.();
      } else {
        toast.error(result?.error || t("add_keyword_fail"));
      }
    } catch (error) {
      console.error("[AddKeywordDialog] Failed to add keyword", error);
      toast.error(t("unexpected_error"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          {t("add_keyword")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t("track_new_keyword")}</DialogTitle>
          <DialogDescription>{t("track_new_keyword_desc")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="keyword">{t("keyword")}</Label>
              <Input
                id="keyword"
                placeholder={t("keyword_placeholder")}
                {...form.register("keyword")}
              />
              {form.formState.errors.keyword && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.keyword.message}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isLoading}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {t("add_keyword")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
