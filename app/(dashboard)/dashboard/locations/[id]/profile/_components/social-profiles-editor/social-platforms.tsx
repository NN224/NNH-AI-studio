import type React from "react";
import { Facebook, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";

// Social platform configuration
export const SOCIAL_PLATFORMS = [
  {
    id: "facebook",
    name: "Facebook",
    icon: Facebook,
    color: "bg-social-facebook",
    placeholder: "https://facebook.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?facebook\.com\/.+$/i,
    format: "https://www.facebook.com/{username}",
  },
  {
    id: "instagram",
    name: "Instagram",
    icon: Instagram,
    color:
      "bg-gradient-to-br from-social-instagram-1 via-social-instagram-2 to-social-instagram-3",
    placeholder: "https://instagram.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?instagram\.com\/.+$/i,
    format: "https://www.instagram.com/{username}",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    icon: Linkedin,
    color: "bg-social-linkedin",
    placeholder: "https://linkedin.com/company/yourbusiness",
    pattern: /^https?:\/\/(www\.)?linkedin\.com\/(company|in)\/.+$/i,
    format: "https://www.linkedin.com/company/{name}",
  },
  {
    id: "twitter",
    name: "X (Twitter)",
    icon: Twitter,
    color: "bg-ui-12",
    placeholder: "https://x.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?(twitter|x)\.com\/.+$/i,
    format: "https://x.com/{username}",
  },
  {
    id: "youtube",
    name: "YouTube",
    icon: Youtube,
    color: "bg-social-youtube",
    placeholder: "https://youtube.com/@yourbusiness",
    pattern: /^https?:\/\/(www\.)?youtube\.com\/.+$/i,
    format: "https://www.youtube.com/@{channel}",
  },
  {
    id: "tiktok",
    name: "TikTok",
    icon: (): React.JSX.Element => (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    ),
    color: "bg-ui-12",
    placeholder: "https://tiktok.com/@yourbusiness",
    pattern: /^https?:\/\/(www\.)?tiktok\.com\/@.+$/i,
    format: "https://www.tiktok.com/@{username}",
  },
  {
    id: "pinterest",
    name: "Pinterest",
    icon: (): React.JSX.Element => (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M12 0a12 12 0 0 0-4.37 23.17c-.1-.94-.2-2.38.04-3.4l1.4-5.96s-.36-.72-.36-1.78c0-1.67.97-2.92 2.17-2.92 1.02 0 1.52.77 1.52 1.7 0 1.03-.66 2.58-1 4.01-.28 1.2.6 2.17 1.78 2.17 2.14 0 3.78-2.26 3.78-5.52 0-2.89-2.08-4.9-5.04-4.9-3.44 0-5.46 2.57-5.46 5.23 0 1.04.4 2.15.9 2.75a.36.36 0 0 1 .08.35l-.34 1.36c-.05.22-.18.27-.4.16-1.5-.7-2.43-2.88-2.43-4.64 0-3.78 2.75-7.26 7.92-7.26 4.16 0 7.4 2.97 7.4 6.93 0 4.14-2.6 7.46-6.22 7.46-1.21 0-2.36-.63-2.75-1.38l-.75 2.85c-.27 1.04-1 2.35-1.49 3.15A12 12 0 1 0 12 0z" />
      </svg>
    ),
    color: "bg-social-pinterest",
    placeholder: "https://pinterest.com/yourbusiness",
    pattern: /^https?:\/\/(www\.)?pinterest\.com\/.+$/i,
    format: "https://www.pinterest.com/{username}",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: (): React.JSX.Element => (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    ),
    color: "bg-social-whatsapp",
    placeholder: "https://wa.me/971XXXXXXXXX",
    pattern:
      /^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/.+$/i,
    format: "https://wa.me/{phone}",
  },
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];
