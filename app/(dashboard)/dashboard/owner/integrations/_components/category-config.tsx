import {
  Cloud,
  Cpu,
  Database,
  Globe,
  Zap,
} from "lucide-react";

export const categoryConfig = {
  google: {
    icon: <Globe className="h-5 w-5" />,
    label: "Google Services",
    description: "OAuth, Business Profile API",
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    links: [
      {
        label: "Google Cloud Console",
        url: "https://console.cloud.google.com",
      },
      { label: "Business Profile Manager", url: "https://business.google.com" },
    ],
  },
  ai: {
    icon: <Cpu className="h-5 w-5" />,
    label: "AI Services",
    description: "Gemini, Claude, Embeddings",
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    links: [
      { label: "Google AI Studio", url: "https://aistudio.google.com" },
      { label: "Anthropic Console", url: "https://console.anthropic.com" },
    ],
  },
  database: {
    icon: <Database className="h-5 w-5" />,
    label: "Database Services",
    description: "PostgreSQL, Redis",
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    links: [
      { label: "Supabase Dashboard", url: "https://supabase.com/dashboard" },
      { label: "Upstash Console", url: "https://console.upstash.com" },
    ],
  },
  background: {
    icon: <Zap className="h-5 w-5" />,
    label: "Background Jobs",
    description: "Inngest, Cron Tasks",
    color: "text-brand-500",
    bgColor: "bg-brand-500/10",
    links: [{ label: "Inngest Dashboard", url: "https://app.inngest.com" }],
  },
  storage: {
    icon: <Cloud className="h-5 w-5" />,
    label: "Storage",
    description: "File storage, CDN",
    color: "text-cyan-500",
    bgColor: "bg-cyan-500/10",
    links: [
      { label: "Supabase Storage", url: "https://supabase.com/dashboard" },
    ],
  },
};
