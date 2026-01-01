"use client";

import { motion } from "framer-motion";
import {
  Crown, Medal, Award, TrendingUp, TrendingDown, Minus,
  MapPin, Clock, ExternalLink, RefreshCw, Trash2, Loader2,
  Globe, Calendar, BarChart3, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type { KeywordWithLocation } from "@/app/actions/seo-rankings";
import { format, formatDistanceToNow } from "date-fns";

interface KeywordDetailSheetProps {
  keyword: KeywordWithLocation | null;
  onClose: () => void;
  onRefresh: (id: string) => void;
  onDelete: (id: string) => void;
  isRefreshing: boolean;
}

export function KeywordDetailSheet({ keyword, onClose, onRefresh, onDelete, isRefreshing }: KeywordDetailSheetProps) {
  if (!keyword) return null;

  const rank = keyword.currentRank;
  const prevRank = keyword.previousRank;

  const getRankInfo = () => {
    if (!rank || rank > 100) return { text: "100+", color: "text-zinc-400", bg: "bg-zinc-800", icon: null, label: "Not in Top 100" };
    if (rank === 1) return { text: "#1", color: "text-amber-400", bg: "bg-gradient-to-br from-amber-500/30 to-yellow-500/20", icon: Crown, label: "Top Position!" };
    if (rank <= 3) return { text: "#" + rank, color: "text-amber-400", bg: "bg-amber-500/20", icon: Medal, label: "Top 3" };
    if (rank <= 10) return { text: "#" + rank, color: "text-green-400", bg: "bg-green-500/20", icon: Award, label: "First Page" };
    if (rank <= 20) return { text: "#" + rank, color: "text-blue-400", bg: "bg-blue-500/20", icon: null, label: "Second Page" };
    return { text: "#" + rank, color: "text-zinc-400", bg: "bg-zinc-800", icon: null, label: "Keep optimizing" };
  };

  const getChange = () => {
    if (!rank || !prevRank) return null;
    const diff = prevRank - rank;
    if (diff === 0) return { value: 0, icon: Minus, color: "text-zinc-400", label: "No change" };
    if (diff > 0) return { value: diff, icon: TrendingUp, color: "text-green-400", label: "+" + diff };
    return { value: Math.abs(diff), icon: TrendingDown, color: "text-red-400", label: "-" + Math.abs(diff) };
  };

  const rankInfo = getRankInfo();
  const change = getChange();
  const RankIcon = rankInfo.icon;

  return (
    <Sheet open={!!keyword} onOpenChange={() => onClose()}>
      <SheetContent className="sm:max-w-md bg-zinc-900 border-zinc-800 p-0 overflow-hidden">
        <div className={cn("relative p-6 pb-8", rankInfo.bg)}>
          <SheetHeader className="text-left">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-white text-lg">Keyword Details</SheetTitle>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-white" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </SheetHeader>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center mt-6">
            {RankIcon && (
              <div className="mx-auto w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-4">
                <RankIcon className={cn("h-8 w-8", rankInfo.color)} />
              </div>
            )}
            <div className={cn("text-5xl font-bold", rankInfo.color)}>{rankInfo.text}</div>
            <p className="text-sm text-zinc-300 mt-2">{rankInfo.label}</p>
            {change && (
              <Badge variant="outline" className={cn("mt-3 gap-1", change.color, "border-current/30 bg-black/20")}>
                <change.icon className="h-3 w-3" />
                {change.label}
              </Badge>
            )}
          </motion.div>
        </div>

        <div className="p-6 space-y-6 pb-24">
          <div>
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Keyword</p>
            <h3 className="text-lg font-semibold text-white">{keyword.term}</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-zinc-800/50 p-3">
              <div className="flex items-center gap-2 text-zinc-400 mb-1">
                <MapPin className="h-4 w-4" />
                <span className="text-xs">Location</span>
              </div>
              <p className="text-sm text-white truncate">{keyword.location.name}</p>
            </div>
            <div className="rounded-lg bg-zinc-800/50 p-3">
              <div className="flex items-center gap-2 text-zinc-400 mb-1">
                <Clock className="h-4 w-4" />
                <span className="text-xs">Last Check</span>
              </div>
              <p className="text-sm text-white">
                {keyword.lastCheck ? formatDistanceToNow(new Date(keyword.lastCheck), { addSuffix: true }) : "Never"}
              </p>
            </div>
            {keyword.location.websiteUrl && (
              <div className="rounded-lg bg-zinc-800/50 p-3 col-span-2">
                <div className="flex items-center gap-2 text-zinc-400 mb-1">
                  <Globe className="h-4 w-4" />
                  <span className="text-xs">Website</span>
                </div>
                <p className="text-sm text-white truncate">{keyword.location.websiteUrl}</p>
              </div>
            )}
            <div className="rounded-lg bg-zinc-800/50 p-3">
              <div className="flex items-center gap-2 text-zinc-400 mb-1">
                <Calendar className="h-4 w-4" />
                <span className="text-xs">Added</span>
              </div>
              <p className="text-sm text-white">
                {keyword.createdAt ? format(new Date(keyword.createdAt), "MMM d, yyyy") : "Unknown"}
              </p>
            </div>
            <div className="rounded-lg bg-zinc-800/50 p-3">
              <div className="flex items-center gap-2 text-zinc-400 mb-1">
                <BarChart3 className="h-4 w-4" />
                <span className="text-xs">Previous</span>
              </div>
              <p className="text-sm text-white">{prevRank ? "#" + prevRank : "—"}</p>
            </div>
          </div>
          {keyword.history && keyword.history.length > 1 && (
            <div className="rounded-lg bg-zinc-800/50 p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-3">History</p>
              <div className="h-16 flex items-end gap-1">
                {keyword.history.slice(-7).map((h, i) => {
                  const height = Math.max(10, Math.min(100, 100 - (h.rank ?? 100)));
                  return <div key={i} className="flex-1 bg-gradient-to-t from-orange-500 to-orange-400 rounded-t" style={{ height: height + "%" }} />;
                })}
              </div>
            </div>
          )}
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-zinc-900 via-zinc-900 to-transparent">
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1 gap-2 border-zinc-700" onClick={() => window.open("https://www.google.com/search?q=" + encodeURIComponent(keyword.term), "_blank")}>
              <ExternalLink className="h-4 w-4" />
              Search
            </Button>
            <Button className="flex-1 gap-2 bg-orange-500 hover:bg-orange-600" onClick={() => onRefresh(keyword.id)} disabled={isRefreshing}>
              {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Refresh
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="icon" className="shrink-0 border-zinc-700 hover:bg-red-500/10 hover:text-red-400">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-zinc-900 border-zinc-800">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Keyword?</AlertDialogTitle>
                  <AlertDialogDescription>This will permanently delete this keyword and all its ranking history.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="border-zinc-700">Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => { onDelete(keyword.id); onClose(); }}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
