"use client";

import { toast } from "sonner";
import { copyTextToClipboard } from "@/lib/client/clipboard";

interface CopyFeedbackOptions {
  success: string;
  error?: string;
}

export async function copyTextWithToast(
  text: string,
  options: CopyFeedbackOptions,
): Promise<boolean> {
  const copiedSuccessfully = await copyTextToClipboard(text);

  if (!copiedSuccessfully) {
    toast.error(options.error ?? "Failed to copy to clipboard");
    return false;
  }

  toast.success(options.success);
  return true;
}
