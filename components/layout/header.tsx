"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, LogOut, Search, Bell, Star, X, Settings } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MobileSidebarContent } from "./app-sidebar";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { BetaBadge } from "./beta-banner";
import { useTranslations } from "next-intl";
import { LanguageSwitcherMenuItem } from "@/components/ui/language-switcher";
import { logError } from "@/lib/logger";

// Search Command Dialog
function SearchCommand({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): React.JSX.Element {
  const t = useTranslations("header");
  const [query, setQuery] = useState("");
  interface SearchResult {
    id: string;
    name: string;
    type: "location" | "review";
  }
  const [results, setResults] = useState<{
    locations: SearchResult[];
    reviews: SearchResult[];
  }>({ locations: [], reviews: [] });
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ locations: [], reviews: [] });
      return;
    }

    const searchTimeout = setTimeout(() => {
      void (async (): Promise<void> => {
        setIsSearching(true);
        try {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user) {
            // Search locations
            const { data: locations } = await supabase
              .from("locations")
              .select("id, location_name, address, average_rating")
              .ilike("location_name", `%${query}%`)
              .limit(5);

            setResults({
              locations: (locations || []).map(
                (loc: {
                  id: string;
                  location_name: string;
                  address: unknown;
                  average_rating: unknown;
                }) => ({
                  id: loc.id,
                  name: loc.location_name,
                  type: "location" as const,
                }),
              ),
              reviews: [],
            });
          }
        } catch (error) {
          logError("Search error:", error);
        } finally {
          setIsSearching(false);
        }
      })();
    }, 300);

    return (): void => {
      clearTimeout(searchTimeout);
    };
  }, [query]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] p-0 gap-0 bg-zinc-900 border-orange-500">
        <DialogHeader className="sr-only">
          <DialogTitle>{t("search")}</DialogTitle>
        </DialogHeader>

        {/* Search Input */}
        <div className="flex items-center border-b border-orange-500/30 px-4">
          <Search className="h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search_locations")}
            className="flex-1 bg-transparent px-3 py-4 text-sm text-white placeholder-zinc-500 focus:outline-none"
            autoFocus
          />
          {query && (
            <button
              onClick={() => {
                setQuery("");
              }}
              className="text-zinc-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[300px] overflow-y-auto p-2">
          {isSearching ? (
            <div className="flex items-center justify-center py-8 text-zinc-500 text-sm">
              {t("searching")}
            </div>
          ) : query && results.locations.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-zinc-500 text-sm">
              {t("no_results")}
            </div>
          ) : results.locations.length > 0 ? (
            <div className="space-y-1">
              <p className="px-2 py-1.5 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
                {t("locations")}
              </p>
              {results.locations.map((location) => (
                <Link
                  key={location.id}
                  href={`/dashboard/locations/${location.id}/business-info`}
                  onClick={() => {
                    onOpenChange(false);
                  }}
                  className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Star className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate group-hover:text-primary transition-colors">
                      {location.name}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : !query ? (
            <div className="py-8 text-center">
              <p className="text-sm text-zinc-500">{t("start_typing")}</p>
              <p className="text-xs text-zinc-600 mt-1">
                {t("press_shortcut")}{" "}
                <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] font-mono">
                  ⌘K
                </kbd>{" "}
                {t("anytime")}
              </p>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Notifications Dropdown
function NotificationsDropdown(): React.JSX.Element {
  const t = useTranslations("header");
  const [unreadCount, setUnreadCount] = useState(0);
  interface ReviewNotification {
    id: string;
    reviewerName: string;
    locationName: string;
    comment: string | null;
    rating: number;
    reviewDate: Date;
  }
  const [recentReviews, setRecentReviews] = useState<ReviewNotification[]>([]);

  useEffect(() => {
    async function fetchNotifications(): Promise<void> {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          // Get reviews from last 7 days
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

          const { data: reviews, count } = await supabase
            .from("reviews")
            .select(
              `
              id,
              reviewer_name,
              star_rating,
              comment,
              created_at,
              location:locations(location_name)
            `,
              { count: "exact" },
            )
            .gte("created_at", sevenDaysAgo.toISOString())
            .order("created_at", { ascending: false })
            .limit(5);

          setRecentReviews(
            (reviews || []).map(
              (r: {
                id: string;
                reviewer_name: string;
                star_rating: number;
                comment: string | null;
                created_at: string;
                location: { location_name: string }[] | null;
              }) => ({
                id: r.id,
                reviewerName: r.reviewer_name,
                locationName: (r.location?.[0]?.location_name ?? "").toString(),
                comment: r.comment,
                rating: r.star_rating,
                reviewDate: new Date(r.created_at),
              }),
            ),
          );
          setUnreadCount(count ?? 0);
        }
      } catch (error) {
        logError("Failed to fetch notifications:", error);
      }
    }

    void fetchNotifications();
  }, []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-10 w-10 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-all"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-full bg-primary text-[10px] font-bold text-white flex items-center justify-center shadow-lg shadow-primary/50">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80" align="end">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{t("notifications")}</span>
          {unreadCount > 0 && (
            <span className="text-xs text-zinc-500">
              {t("new_this_week", { count: unreadCount })}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {recentReviews.length === 0 ? (
          <div className="py-6 text-center">
            <Bell className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
            <p className="text-sm text-zinc-500">{t("no_notifications")}</p>
          </div>
        ) : (
          <div className="max-h-[300px] overflow-y-auto">
            {recentReviews.map((review) => (
              <DropdownMenuItem key={review.id} asChild>
                <Link
                  href="/dashboard/locations"
                  className="flex items-start gap-3 p-3 cursor-pointer"
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium shrink-0",
                      review.rating >= 4
                        ? "bg-green-500/10 text-green-400"
                        : review.rating >= 3
                          ? "bg-yellow-500/10 text-yellow-400"
                          : "bg-red-500/10 text-red-400",
                    )}
                  >
                    {review.rating}★
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">
                      {(review.reviewerName ?? "").trim() !== ""
                        ? review.reviewerName
                        : "Anonymous"}
                    </p>
                    {review.locationName && (
                      <p className="text-xs text-zinc-500 truncate">
                        {review.locationName}
                      </p>
                    )}
                    {review.comment !== null &&
                      review.comment !== undefined &&
                      review.comment !== "" && (
                        <p className="text-xs text-zinc-400 truncate mt-0.5">
                          &quot;{review.comment.slice(0, 50)}...&quot;
                        </p>
                      )}
                  </div>
                </Link>
              </DropdownMenuItem>
            ))}
          </div>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href="/dashboard/locations"
            className="w-full text-center text-sm text-primary cursor-pointer"
          >
            {t("view_locations")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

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
          "fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between",
          "border-b border-orange-500/35 bg-zinc-950/80 backdrop-blur-xl",
          "shadow-[inset_0_1px_0_0_rgba(255,107,0,0.1)]",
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
            <span className="text-lg font-semibold text-white">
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
            <SheetContent side="left" className="w-72 p-4">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-left">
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
          <button
            onClick={() => setSearchOpen(true)}
            className={cn(
              "hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg",
              "bg-orange-500/5 border border-orange-500/35 hover:border-orange-500 hover:bg-orange-500/10",
              "text-zinc-400 hover:text-white transition-all",
              "min-w-[200px] md:min-w-[280px]",
            )}
          >
            <Search className="h-4 w-4" />
            <span className="text-sm">{t("search_placeholder")}</span>
            <kbd className="ml-auto px-1.5 py-0.5 text-[10px] font-mono bg-zinc-900/80 rounded border border-orange-500/35">
              ⌘K
            </kbd>
          </button>

          {/* Mobile Search Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSearchOpen(true)}
            className="sm:hidden h-9 w-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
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
                className="relative h-9 w-9 rounded-lg hover:bg-white/10 transition-all"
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
                  <Settings className="mr-2 h-4 w-4" />
                  {t("settings")}
                </Link>
              </DropdownMenuItem>
              <LanguageSwitcherMenuItem />
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => void handleSignOut()}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="mr-2 h-4 w-4" />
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
