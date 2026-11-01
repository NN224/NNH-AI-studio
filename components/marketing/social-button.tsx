import type React from "react";
import { Instagram, Linkedin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INSTAGRAM_URL, LINKEDIN_URL } from "@/lib/constants";

const NETWORKS = {
  linkedin: {
    href: LINKEDIN_URL,
    Icon: Linkedin,
    color: "text-social-linkedin",
  },
  instagram: {
    href: INSTAGRAM_URL,
    Icon: Instagram,
    color: "text-social-instagram-2",
  },
} as const;

type SocialButtonProps = {
  network: keyof typeof NETWORKS;
  label: string;
  size?: "sm" | "lg";
};

/** Outline button that opens one of the company's social pages in a new tab. */
export function SocialButton({
  network,
  label,
  size = "sm",
}: SocialButtonProps): React.ReactElement {
  const { href, Icon, color } = NETWORKS[network];
  return (
    <Button asChild variant="outline" size={size}>
      <a href={href} target="_blank" rel="noopener noreferrer">
        <Icon className={`size-4 ${color}`} aria-hidden="true" />
        {label}
      </a>
    </Button>
  );
}
