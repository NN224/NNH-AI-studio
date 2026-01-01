"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { createBrowserClient } from "@supabase/ssr";
import {
  ArrowLeft,
  Building2,
  MessageSquare,
  BarChart3,
  TrendingUp,
  Image as ImageIcon,
  User,
  Clock,
  Settings,
  Star,
  Loader2,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  Sparkles,
  Tags,
} from "lucide-react";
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
import { MobileSidebarContent } from "@/components/layout/app-sidebar";
import { GlobalSyncButton } from "@/components/layout/global-sync-button";
import { createClient } from "@/lib/supabase/client";

// ============================================================================
// Types
// ============================================================================

interface LocationBasicInfo {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  address: {
    locality?: string | null;
    administrativeArea?: string | null;
  } | null;
  metadata: {
    logoUrl?: string | null;
  } | null;
}

interface UserInfo {
  email?: string | null;
  name?: string | null;
  avatarUrl?: string | null;
}

// ============================================================================
// Tab Configuration
// ============================================================================

interface TabItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getTabsForLocation(locationId: string): TabItem[] {
  return [
    { id: "overview", label: "Overview", href: `/dashboard/locations/${locationId}`, icon: Building2 },
    { id: "profile", label: "Profile", href: `/dashboard/locations/${locationId}/profile`, icon: User },
    { id: "hours", label: "Hours", href: `/dashboard/locations/${locationId}/hours`, icon: Clock },
    { id: "reviews", label: "Reviews", href: `/dashboard/locations/${locationId}/reviews`, icon: MessageSquare },
    { id: "brand-dna", label: "Brand DNA", href: `/dashboard/locations/${locationId}/brand-dna`, icon: Sparkles },
    { id: "attributes", label: "Attributes", href: `/dashboard/locations/${locationId}/attributes`, icon: Tags },
    { id: "analytics", label: "Analytics", href: `/dashboard/locations/${locationId}/analytics`, icon: BarChart3 },
    { id: "seo", label: "SEO", href: `/dashboard/locations/${locationId}/rank-tracker`, icon: TrendingUp },
    { id: "media", label: "Media", href: `/dashboard/locations/${locationId}/media`, icon: ImageIcon },
    { id: "settings", label: "Settings", href: `/dashboard/locations/${locationId}/settings`, icon: Settings },
  ];
}

function getActiveTab(pathname: string, locationId: string): string {
  if (pathname === `/dashboard/locations/${locationId}`) return "overview";
  if (pathname.includes("/profile")) return "profile";
  if (pathname.includes("/hours")) return "hours";
  if (pathname.includes("/reviews")) return "reviews";
  if (pathname.includes("/brand-dna")) return "brand-dna";
  if (pathname.includes("/attributes")) return "attributes";
  if (pathname.includes("/analytics")) return "analytics";
  if (pathname.includes("/rank-tracker")) return "seo";
  if (pathname.includes("/media")) return "media";
  if (pathname.includes("/settings")) return "settings";
  return "overview";
}

// ============================================================================
// Search Command Component
// ============================================================================

function SearchCommand({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ id: string; name: string }[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const searchTimeout = setTimeout(async () => {
      setIsSearching(true);
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          const { data: locations } = await supabase
            .from("locations")
            .select("id, location_name")
            .ilike("location_name", `%${query}%`)
            .limit(5);

          setResults((locations || []).map((loc: { id: string; location_name: string }) => ({
            id: loc.id,
            name: loc.location_name,
          })));
        }
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] p-0 gap-0 bg-zinc-900 border-white/10">
        <DialogHeader className="sr-only">
          <DialogTitle>Search</DialogTitle>
        </DialogHeader>
        
        <div className="flex items-center border-b border-white/10 px-4">
          <Search className="h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search locations..."
            className="flex-1 bg-transparent px-3 py-4 text-sm text-white placeholder-zinc-500 focus:outline-none"
            autoFocus
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-zinc-500 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="max-h-[300px] overflow-y-auto p-2">
          {isSearching ? (
            <div className="flex items-center justify-center py-8 text-zinc-500 text-sm">Searching...</div>
          ) : query && results.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-zinc-500 text-sm">No results found</div>
          ) : results.length > 0 ? (
            <div className="space-y-1">
              <p className="px-2 py-1.5 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Locations</p>
              {results.map((location) => (
                <Link
                  key={location.id}
                  href={`/dashboard/locations/${location.id}`}
                  onClick={() => onOpenChange(false)}
                  className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Star className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-sm text-white truncate group-hover:text-primary transition-colors">{location.name}</p>
                </Link>
              ))}
            </div>
          ) : !query ? (
            <div className="py-8 text-center">
              <p className="text-sm text-zinc-500">Start typing to search...</p>
              <p className="text-xs text-zinc-600 mt-1">
                Press <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] font-mono">⌘K</kbd> anytime
              </p>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Location Header Component (Combined with Main Header)
// ============================================================================

function LocationHeader({
  location,
  user,
  onSignOut,
}: {
  location: LocationBasicInfo | null;
  user: UserInfo;
  onSignOut: () => void;
}) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const initials = location?.locationName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "??";

  const userInitials = user.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user.email?.charAt(0).toUpperCase() ?? "U";

  return (
    <>
      <div className="flex items-center justify-between gap-4 w-full">
        {/* Left: Back + Location Info */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile Menu */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden h-9 w-9 shrink-0">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-4">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-left">
                  <Image src="/nnh-logo.png" alt="NNH AI Studio" width={28} height={28} className="w-7 h-7" />
                  NNH AI Studio
                </SheetTitle>
                <SheetDescription className="sr-only">Navigation menu</SheetDescription>
              </SheetHeader>
              <MobileSidebarContent onNavigate={() => setMobileMenuOpen(false)} userEmail={user.email} />
            </SheetContent>
          </Sheet>

          {/* Back Button */}
          <button
            onClick={() => router.push("/dashboard/locations")}
            className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors group shrink-0"
          >
            <ArrowLeft className="h-4 w-4 group-hover:text-primary transition-colors" />
            <span className="text-sm font-medium hidden sm:inline">Locations</span>
          </button>

          <div className="h-5 w-px bg-white/10 shrink-0" />

          {/* Logo */}
          <div className="w-9 h-9 rounded-lg overflow-hidden border border-white/10 bg-zinc-900 flex items-center justify-center shrink-0">
            {location?.metadata?.logoUrl ? (
              <Image
                src={location.metadata.logoUrl}
                alt={location.locationName}
                width={36}
                height={36}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-xs font-bold text-primary">{initials}</span>
            )}
          </div>

          {/* Name & Rating */}
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-white truncate">
              {location?.locationName || "Loading..."}
            </h1>
            {location?.averageRating && (
              <div className="flex items-center gap-1 text-xs text-zinc-500">
                <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                {parseFloat(location.averageRating).toFixed(1)}
              </div>
            )}
          </div>
        </div>

        {/* Right: Search + Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search Button */}
          <button
            onClick={() => setSearchOpen(true)}
            className={cn(
              "hidden md:flex items-center gap-2 h-9 px-3 rounded-lg",
              "bg-white/5 border border-white/10 hover:border-white/20",
              "text-zinc-400 hover:text-white transition-all"
            )}
          >
            <Search className="h-4 w-4" />
            <span className="text-sm hidden lg:inline">Search...</span>
            <kbd className="hidden lg:inline ml-2 px-1.5 py-0.5 text-[10px] font-mono bg-zinc-800 rounded border border-white/10">
              ⌘K
            </kbd>
          </button>

          {/* Mobile Search */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSearchOpen(true)}
            className="md:hidden h-9 w-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
          >
            <Search className="h-5 w-5" />
          </Button>

          {/* Global Sync */}
          <GlobalSyncButton />

          {/* Notifications */}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
          >
            <Bell className="h-5 w-5" />
          </Button>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 w-9 rounded-lg hover:bg-white/10">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatarUrl ?? undefined} alt={user.name ?? "User"} />
                  <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  {user.name && <p className="text-sm font-semibold leading-none">{user.name}</p>}
                  <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings" className="flex cursor-pointer items-center">
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onSignOut} className="cursor-pointer text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}

// ============================================================================
// Tabs Navigation Component
// ============================================================================

function TabsNavigation({ tabs, activeTab }: { tabs: TabItem[]; activeTab: string }) {
  return (
    <nav className="flex items-center justify-center gap-1 overflow-x-auto scrollbar-hide">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;

        return (
          <Link
            key={tab.id}
            href={tab.href}
            className={cn(
              "relative z-10 flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap",
              isActive ? "text-primary" : "text-zinc-500 hover:text-white hover:bg-white/5"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{tab.label}</span>
            
            {isActive && (
              <motion.div
                layoutId="activeTabIndicator"
                className="absolute inset-0 -z-10 bg-primary/10 border border-primary/20 rounded-lg"
                initial={false}
                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

// ============================================================================
// Main Layout Component
// ============================================================================

export default function LocationDetailLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const locationId = params.id as string;

  const [location, setLocation] = useState<LocationBasicInfo | null>(null);
  const [user, setUser] = useState<UserInfo>({});
  const [isLoading, setIsLoading] = useState(true);

  const tabs = getTabsForLocation(locationId);
  const activeTab = getActiveTab(pathname, locationId);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  // Fetch location and user info
  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch location
        const locResponse = await fetch(`/api/locations/${locationId}`);
        if (locResponse.ok) {
          const locData = await locResponse.json();
          setLocation(locData);
        }

        // Fetch user
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (authUser) {
          setUser({
            email: authUser.email,
            name: authUser.user_metadata?.full_name,
            avatarUrl: authUser.user_metadata?.avatar_url,
          });
        }
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [locationId, supabase.auth]);

  return (
    <div className="min-h-full">
      {/* Fixed Header - full width borders */}
      <div className="fixed top-8 left-0 right-0 z-20 bg-background">
        {/* Main Header Row */}
        <div className="border-b border-primary/40">
          <div className="lg:ml-[72px] px-4 md:px-6 py-3">
            <LocationHeader location={location} user={user} onSignOut={handleSignOut} />
          </div>
        </div>

        {/* Tabs Row */}
        <div className="border-b border-primary/40">
          <div className="lg:ml-[72px] px-4 md:px-6 py-1">
            <TabsNavigation tabs={tabs} activeTab={activeTab} />
          </div>
        </div>
      </div>

      {/* Spacer for fixed header (Header row ~56px + Tabs row ~44px = 100px) */}
      <div className="h-[100px]" />

      {/* Main Content */}
      <div className="px-4 md:px-6 py-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
