"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, LogOut, Search, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MobileSidebarContent } from "./mobile-sidebar-content";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { BetaBadge } from "./beta-banner";
import { useTranslations, useLocale } from "next-intl";
import { LanguageSwitcherMenuItem } from "@/components/ui/language-switcher";
import { SearchCommand } from "./search-command";
import { NotificationsDropdown } from "./notifications-dropdown";

interface HeaderProps {
  user: {
    email?: string | null;
    name?: string | null;
    avatarUrl?: string | null;
  };
}

export function Header({ user }: HeaderProps): React.JSX.Element {
  const t = useTranslations("header");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleSignOut = async (): Promise<void> => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return (): void => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const initials =
    user.name !== null && user.name !== undefined && user.name !== ""
      ? user.name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2)
      : (user.email?.charAt(0).toUpperCase() ?? "U");

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between",
          "border-b border-border bg-ui-1/80 backdrop-blur-xl",
          "px-4 md:px-6",
        )}
      >
        <div className="flex items-center gap-3">
          {/* Logo - Desktop */}
          <Link
            href="/dashboard/locations"
            className="hidden lg:flex items-center gap-2 me-2"
          >
            <Image
              src="/nnh-logo.png"
              alt={tCommon("app_name")}
              width={28}
              height={28}
              className="w-7 h-7"
              priority
            />
            <span className="text-lg font-semibold text-ui-12">
              {tCommon("app_name")}
            </span>
          </Link>

          {/* Mobile Menu Trigger */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden h-9 w-9">
                <Menu className="h-5 w-5" />
                <span className="sr-only">{t("toggle_menu")}</span>
              </Button>
            </SheetTrigger>
            <SheetContent side={isRtl ? "right" : "left"} className="w-72 p-4">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-start">
                  <Image
                    src="/nnh-logo.png"
                    alt={tCommon("app_name")}
                    width={28}
                    height={28}
                    className="w-7 h-7"
                    priority
                  />
                  {tCommon("app_name")}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("nav_description")}
                </SheetDescription>
              </SheetHeader>
              <MobileSidebarContent
                onNavigate={() => {
                  setMobileMenuOpen(false);
                }}
                userEmail={user.email}
              />
            </SheetContent>
          </Sheet>

          {/* Search Button */}
          <Button
            onClick={() => setSearchOpen(true)}
            variant="outline"
            className="hidden sm:flex min-w-[200px] md:min-w-[280px] text-ui-7 hover:text-ui-12"
          >
            <Search className="h-4 w-4" />
            <span className="text-sm">{t("search_placeholder")}</span>
            <kbd className="ms-auto px-1.5 py-0.5 text-2xs font-mono bg-ui-2/80 rounded border border-border">
              ⌘K
            </kbd>
          </Button>

          {/* Mobile Search Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSearchOpen(true)}
            className="sm:hidden h-9 w-9 rounded-lg text-ui-7 hover:text-ui-12 hover:bg-ui-12/10"
          >
            <Search className="h-5 w-5" />
          </Button>
        </div>

        {/* Actions & User Navigation */}
        <div className="flex items-center gap-2">
          {/* Beta Badge */}
          <BetaBadge className="hidden sm:inline-flex" />

          {/* Notifications */}
          <NotificationsDropdown />

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="relative h-9 w-9 rounded-lg hover:bg-ui-12/10 transition-all"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage
                    src={user.avatarUrl ?? undefined}
                    alt={user.name ?? "User"}
                  />
                  <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  {user.name !== null &&
                    user.name !== undefined &&
                    user.name !== "" && (
                      <p className="text-sm font-semibold leading-none">
                        {user.name}
                      </p>
                    )}
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link
                  href="/dashboard/settings"
                  className="flex cursor-pointer items-center"
                >
                  <Settings className="me-2 h-4 w-4" />
                  {t("settings")}
                </Link>
              </DropdownMenuItem>
              <LanguageSwitcherMenuItem />
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => void handleSignOut()}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="me-2 h-4 w-4" />
                {t("sign_out")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Search Dialog */}
      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
