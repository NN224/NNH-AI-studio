"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Globe, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  SUPPORTED_LOCALES,
  type Locale,
  getLocaleDisplayName,
  setLocaleCookie,
  getBestLocale,
} from "@/lib/i18n/locale";
import {
  stripLocalePrefix,
  isLocalizedPublicPath,
  localizePath,
} from "@/lib/i18n/site-locale";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  /** Variant style */
  variant?: "default" | "minimal" | "ghost";
  /** Size */
  size?: "sm" | "default";
  /** Show label text */
  showLabel?: boolean;
  /** Additional className */
  className?: string;
}

function LanguageSwitcher({
  variant = "default",
  size = "default",
  showLabel = false,
  className,
}: LanguageSwitcherProps): React.ReactElement {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const { locale: pathLocale, path } = stripLocalePrefix(pathname || "/");
  const isPublic = isLocalizedPublicPath(path);

  const [currentLocale, setCurrentLocale] = useState<Locale>(() =>
    isPublic ? pathLocale : getBestLocale(),
  );

  React.useEffect(() => {
    if (isPublic) {
      setCurrentLocale(pathLocale);
    }
  }, [isPublic, pathLocale]);

  const handleLocaleChange = (newLocale: Locale): void => {
    if (newLocale === currentLocale) return;

    // Update cookie
    setLocaleCookie(newLocale);
    setCurrentLocale(newLocale);

    if (isPublic) {
      const search =
        typeof window !== "undefined" ? window.location.search : "";
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      const target = localizePath(`${path}${search}${hash}`, newLocale);
      startTransition(() => {
        // Full load: the root layout (html lang/dir, message bundle) only
        // re-renders on a document navigation, not on a client transition.
        window.location.assign(target);
      });
    } else {
      // Refresh the page to apply new locale
      startTransition(() => {
        router.refresh();
      });
    }
  };

  const buttonVariant = variant === "ghost" ? "ghost" : "outline";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={buttonVariant}
          size={size === "sm" ? "sm" : "default"}
          className={cn(
            "gap-2",
            variant === "minimal" &&
              "border-0 bg-transparent hover:bg-white/10",
            variant === "ghost" &&
              "text-zinc-400 hover:text-white hover:bg-white/10",
            isPending && "opacity-50",
            className,
          )}
          disabled={isPending}
        >
          <Globe className={cn("h-4 w-4", size === "sm" && "h-3.5 w-3.5")} />
          {showLabel ? (
            <span className={cn(size === "sm" && "text-xs")}>
              {getLocaleDisplayName(currentLocale)}
            </span>
          ) : (
            <span
              className={cn(
                "uppercase font-medium",
                size === "sm" ? "text-[10px]" : "text-xs",
              )}
            >
              {currentLocale}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[140px]">
        {SUPPORTED_LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            onClick={() => handleLocaleChange(locale)}
            className={cn(
              "flex items-center justify-between cursor-pointer",
              locale === currentLocale && "bg-primary/10",
            )}
          >
            <span
              className={cn(
                locale === currentLocale && "font-medium text-primary",
              )}
            >
              {getLocaleDisplayName(locale)}
            </span>
            {locale === currentLocale && (
              <Check className="h-4 w-4 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Compact language switcher for headers
 */
export function LanguageSwitcherCompact({
  className,
}: {
  className?: string;
}): React.ReactElement {
  return <LanguageSwitcher variant="minimal" size="sm" className={className} />;
}

/**
 * Language switcher menu item for dropdown menus
 */
export function LanguageSwitcherMenuItem(): React.ReactElement {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const { locale: pathLocale, path } = stripLocalePrefix(pathname || "/");
  const isPublic = isLocalizedPublicPath(path);

  const [currentLocale, setCurrentLocale] = useState<Locale>(() =>
    isPublic ? pathLocale : getBestLocale(),
  );

  React.useEffect(() => {
    if (isPublic) {
      setCurrentLocale(pathLocale);
    }
  }, [isPublic, pathLocale]);

  const handleToggle = (): void => {
    const newLocale = currentLocale === "en" ? "ar" : "en";
    setLocaleCookie(newLocale);
    setCurrentLocale(newLocale);

    if (isPublic) {
      const search =
        typeof window !== "undefined" ? window.location.search : "";
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      const target = localizePath(`${path}${search}${hash}`, newLocale);
      startTransition(() => {
        // Full load: the root layout (html lang/dir, message bundle) only
        // re-renders on a document navigation, not on a client transition.
        window.location.assign(target);
      });
    } else {
      startTransition(() => {
        router.refresh();
      });
    }
  };

  return (
    <button
      onClick={() => void handleToggle()}
      disabled={isPending}
      className={cn(
        "flex w-full items-center gap-2 px-2 py-1.5 text-sm rounded-sm",
        "hover:bg-accent hover:text-accent-foreground",
        "cursor-pointer transition-colors",
        isPending && "opacity-50",
      )}
    >
      <Globe className="h-4 w-4" />
      <span className="flex-1 text-left">
        {currentLocale === "en" ? "العربية" : "English"}
      </span>
      <span className="text-xs text-muted-foreground uppercase">
        {currentLocale === "en" ? "AR" : "EN"}
      </span>
    </button>
  );
}
