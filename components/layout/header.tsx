"use client";

import { useState } from "react";
import { Menu, LogOut, User, ChevronDown, Building2 } from "lucide-react";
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
import { MobileSidebarContent } from "./app-sidebar";
import { GlobalSyncButton } from "./global-sync-button";

interface UserNavProps {
  user: {
    email?: string | null;
    name?: string | null;
    avatarUrl?: string | null;
  };
  onSignOut: () => void;
}

function UserNav({ user, onSignOut }: UserNavProps) {
  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user.email?.charAt(0).toUpperCase() ?? "U";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full hover:bg-white/10 transition-all">
          <Avatar className="h-10 w-10">
            <AvatarImage src={user.avatarUrl ?? undefined} alt={user.name ?? "User"} />
            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            {user.name && (
              <p className="text-sm font-semibold leading-none">{user.name}</p>
            )}
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href="/dashboard/settings" className="flex cursor-pointer items-center">
            <User className="mr-2 h-4 w-4" />
            Profile
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={onSignOut}
          className="cursor-pointer text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface Team {
  id: string;
  name: string;
}

interface TeamSwitcherProps {
  teams: Team[];
  currentTeam: Team;
  onTeamChange: (team: Team) => void;
}

function TeamSwitcher({ teams, currentTeam, onTeamChange }: TeamSwitcherProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="gap-2 h-10 px-3 rounded-lg hover:bg-white/10 text-white font-medium transition-all">
          <Building2 className="h-4 w-4 text-zinc-400" />
          <span className="hidden sm:inline-block">{currentTeam.name}</span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="start">
        <DropdownMenuLabel>Switch Team</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {teams.map((team) => (
          <DropdownMenuItem
            key={team.id}
            onClick={() => onTeamChange(team)}
            className={cn(
              "cursor-pointer",
              team.id === currentTeam.id && "bg-primary text-primary-foreground"
            )}
          >
            <Building2 className="mr-2 h-4 w-4" />
            {team.name}
          </DropdownMenuItem>
        ))}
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
  onSignOut: () => void;
  sidebarCollapsed: boolean;
  onSidebarToggle?: () => void;
}

export function Header({ user, onSignOut, sidebarCollapsed, onSidebarToggle }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Mock teams data - replace with actual data
  const teams: Team[] = [
    { id: "1", name: "My Business" },
    { id: "2", name: "Client A" },
  ];
  const [currentTeam, setCurrentTeam] = useState(teams[0]);

  return (
    <header
      className={cn(
        "fixed right-0 top-8 z-30 flex h-16 items-center justify-between",
        "border-b border-white/10 bg-zinc-950/60 backdrop-blur-xl",
        "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]",
        "px-6 transition-all duration-300",
        sidebarCollapsed ? "left-0" : "left-64",
        "max-lg:left-0",
        "after:absolute after:bottom-0 after:left-0 after:right-0 after:h-px",
        "after:bg-gradient-to-r after:from-transparent after:via-orange-500/50 after:to-transparent",
        "after:opacity-0 hover:after:opacity-100 after:transition-opacity after:duration-300"
      )}
    >
      <div className="flex items-center gap-4">
        {/* Sidebar Toggle Button - Desktop */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onSidebarToggle}
          className="hidden lg:flex h-10 w-10 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-all"
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle sidebar</span>
        </Button>

        {/* Mobile Menu Trigger */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-4">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2 text-left">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground">
                  <span className="text-sm font-bold text-background">N</span>
                </div>
                NNH Studio
              </SheetTitle>
              <SheetDescription className="sr-only">
                Main navigation menu for accessing dashboard pages
              </SheetDescription>
            </SheetHeader>
            <MobileSidebarContent onNavigate={() => setMobileMenuOpen(false)} />
          </SheetContent>
        </Sheet>

        {/* Team Switcher */}
        <TeamSwitcher
          teams={teams}
          currentTeam={currentTeam}
          onTeamChange={setCurrentTeam}
        />
      </div>

      {/* Actions & User Navigation */}
      <div className="flex items-center gap-2">
        <GlobalSyncButton />
        <UserNav user={user} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
