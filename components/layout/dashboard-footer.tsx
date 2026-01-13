"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

interface FooterLink {
  nameKey: string;
  href: string;
}

const footerLinks: FooterLink[] = [
  { nameKey: "home", href: "/dashboard" },
  { nameKey: "locations", href: "/dashboard/locations" },
  { nameKey: "features", href: "/features" },
  { nameKey: "pricing", href: "/pricing" },
  { nameKey: "changelog", href: "/changelog" },
];

const legalLinks: FooterLink[] = [
  { nameKey: "privacy", href: "/privacy" },
  { nameKey: "terms", href: "/terms" },
  { nameKey: "about", href: "/about" },
  { nameKey: "contact", href: "/contact" },
];

type StatusType = "operational" | "degraded" | "down" | "loading";

export function DashboardFooter({ className }: { className?: string }) {
  const t = useTranslations("footer");
  const pathname = usePathname();
  const [status, setStatus] = useState<StatusType>("loading");

  useEffect(() => {
    async function fetchStatus() {
      try {
        const res = await fetch("/api/status");
        if (res.ok) {
          const data = await res.json();
          setStatus(data.status);
        }
      } catch {
        setStatus("operational"); // Default to operational if can't fetch
      }
    }
    fetchStatus();
  }, []);

  const statusConfig = {
    operational: { labelKey: "all_systems_normal", color: "bg-emerald-500" },
    degraded: { labelKey: "partial_outage", color: "bg-yellow-500" },
    down: { labelKey: "major_outage", color: "bg-red-500" },
    loading: { labelKey: "checking", color: "bg-zinc-500" },
  };

  const config = statusConfig[status];

  return (
    <footer
      className={cn(
        "border-t border-zinc-800/50 bg-black/80 backdrop-blur-sm",
        className,
      )}
    >
      <div className="container mx-auto px-6">
        <div className="h-12 flex items-center justify-between">
          {/* Left: Logo + Links */}
          <div className="flex items-center gap-6">
            {/* Logo */}
            <Link href="/dashboard" className="flex items-center gap-1.5">
              <Image
                src="/nnh-logo.png"
                alt="NNH"
                width={16}
                height={16}
                className="w-4 h-4"
              />
            </Link>

            {/* Divider */}
            <div className="h-4 w-px bg-zinc-800" />

            {/* Links */}
            <nav className="hidden sm:flex items-center gap-5">
              {footerLinks.map((link) => (
                <Link
                  key={link.nameKey}
                  href={link.href}
                  className={cn(
                    "text-xs transition-colors",
                    pathname === link.href
                      ? "text-zinc-200"
                      : "text-zinc-500 hover:text-zinc-300",
                  )}
                >
                  {t(link.nameKey)}
                </Link>
              ))}

              {/* Legal Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors outline-none">
                  {t("legal")}
                  <ChevronDown className="w-3 h-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-[120px]">
                  {legalLinks.map((link) => (
                    <DropdownMenuItem key={link.nameKey} asChild>
                      <Link href={link.href}>{t(link.nameKey)}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>
          </div>

          {/* Right: Status */}
          <Link
            href="/status"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <span className="relative flex h-2 w-2">
              {status !== "loading" && (
                <span
                  className={cn(
                    "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                    config.color,
                  )}
                />
              )}
              <span
                className={cn(
                  "relative inline-flex rounded-full h-2 w-2",
                  config.color,
                )}
              />
            </span>
            <span className="text-xs text-zinc-500">{t(config.labelKey)}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
