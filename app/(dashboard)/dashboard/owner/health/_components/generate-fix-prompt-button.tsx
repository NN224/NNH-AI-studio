"use client";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";

interface GenerateFixPromptButtonProps {
  errorMessage: string;
  context: string;
  relevantFile?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export function GenerateFixPromptButton({
  errorMessage,
  context,
  relevantFile = "the relevant file",
  variant = "outline",
  size = "sm",
  className,
}: GenerateFixPromptButtonProps) {
  const handleClick = async () => {
    const prompt = `Act as a Senior Developer. I am the owner of NNH AI Studio. I found this error in my system: '${errorMessage}'. Context: ${context}. Please analyze the code in ${relevantFile} and provide a fix.`;

    try {
      await navigator.clipboard.writeText(prompt);
      toast.success("Prompt Copied!", {
        description: "The AI debug prompt has been copied to your clipboard.",
      });
    } catch {
      toast.error("Failed to copy", {
        description: "Could not copy to clipboard. Please try again.",
      });
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleClick}
      className={className}
    >
      <Sparkles className="h-4 w-4 mr-1" />
      Generate AI Prompt
    </Button>
  );
}
