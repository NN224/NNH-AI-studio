import type React from "react";
import { Linkedin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LINKEDIN_URL } from "@/lib/constants";

type LinkedinButtonProps = {
  label: string;
  size?: "sm" | "lg";
};

/** Outline button that opens the company LinkedIn page in a new tab. */
export function LinkedinButton({
  label,
  size = "sm",
}: LinkedinButtonProps): React.ReactElement {
  return (
    <Button asChild variant="outline" size={size}>
      <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
        <Linkedin className="size-4 text-social-linkedin" aria-hidden="true" />
        {label}
      </a>
    </Button>
  );
}
