"use client";

import Link from "next/link";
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

const footerLinks = [
  { name: "Home", href: "/dashboard" },
  { name: "Locations", href: "/dashboard/locations" },
  { name: "Features", href: "/features" },
  { name: "Pricing", href: "/pricing" },
  { name: "Changelog", href: "/changelog" },
];

const legalLinks = [
  { name: "Privacy", href: "/privacy" },
  { name: "Terms", href: "/terms" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];

type StatusType = "operational" | "degraded" | "down" | "loading";

export function DashboardFooter({ className }: { className?: string }) {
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
    operational: { label: "All systems normal", color: "bg-emerald-500" },
    degraded: { label: "Partial outage", color: "bg-yellow-500" },
    down: { label: "Major outage", color: "bg-red-500" },
    loading: { label: "Checking...", color: "bg-zinc-500" },
  };

  const config = statusConfig[status];

  return (
    <footer
      className={cn(
        "border-t border-zinc-800/50 bg-black/80 backdrop-blur-sm",
        className
      )}
    >
      <div className="container mx-auto px-6">
        <div className="h-12 flex items-center justify-between">
          {/* Left: Logo + Links */}
          <div className="flex items-center gap-6">
            {/* Logo */}
            <Link href="/dashboard" className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-primary flex items-center justify-center">
                <span className="text-[8px] font-bold text-black">N</span>
              </div>
            </Link>

            {/* Divider */}
            <div className="h-4 w-px bg-zinc-800" />

            {/* Links */}
            <nav className="hidden sm:flex items-center gap-5">
              {footerLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={cn(
                    "text-xs transition-colors",
                    pathname === link.href
                      ? "text-zinc-200"
                      : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  {link.name}
                </Link>
              ))}

              {/* Legal Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors outline-none">
                  Legal
                  <ChevronDown className="w-3 h-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-[120px]">
                  {legalLinks.map((link) => (
                    <DropdownMenuItem key={link.name} asChild>
                      <Link href={link.href}>{link.name}</Link>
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
                <span className={cn(
                  "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                  config.color
                )} />
              )}
              <span className={cn(
                "relative inline-flex rounded-full h-2 w-2",
                config.color
              )} />
            </span>
            <span className="text-xs text-zinc-500">{config.label}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
