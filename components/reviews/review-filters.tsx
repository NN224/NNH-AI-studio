import { Search, Zap, Loader2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface ReviewFiltersProps {
  activeTab: "all" | "pending" | "replied" | "negative";
  onTabChange: (tab: "all" | "pending" | "replied" | "negative") => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  autoReplyEnabled?: boolean;
  onAutoReplyToggle?: () => void;
  autoReplyDisabled?: boolean;
  isLoadingSettings?: boolean;
  counts?: {
    all: number;
    pending: number;
    replied: number;
    negative: number;
  };
  /** Hide the auto-reply toggle button */
  hideAutoReply?: boolean;
}

export function ReviewFilters({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  autoReplyEnabled = false,
  onAutoReplyToggle,
  autoReplyDisabled = false,
  isLoadingSettings = false,
  counts,
  hideAutoReply = false,
}: ReviewFiltersProps) {
  const t = useTranslations("review_filters");
  const showAutoReply = !hideAutoReply && onAutoReplyToggle;
  return (
    <div className="space-y-4">
      {/* Tabs and Auto-Reply Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(value) =>
            onTabChange(value as "all" | "pending" | "replied" | "negative")
          }
        >
          <TabsList className="grid w-full grid-cols-4 lg:w-auto">
            <TabsTrigger value="all" className="gap-2">
              {t("all")}
              {counts?.all !== undefined && (
                <Badge variant="secondary" className="ml-1 text-xs">
                  {counts.all}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-2">
              {t("pending")}
              {counts?.pending !== undefined && counts.pending > 0 && (
                <Badge variant="destructive" className="ml-1 text-xs">
                  {counts.pending}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="replied" className="gap-2">
              {t("replied")}
              {counts?.replied !== undefined && (
                <Badge variant="secondary" className="ml-1 text-xs">
                  {counts.replied}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="negative" className="gap-2">
              {t("negative")}
              {counts?.negative !== undefined && counts.negative > 0 && (
                <Badge variant="destructive" className="ml-1 text-xs">
                  {counts.negative}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Auto-Reply Toggle */}
        {showAutoReply && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <Button
                    onClick={onAutoReplyToggle}
                    variant={autoReplyEnabled ? "default" : "outline"}
                    disabled={autoReplyDisabled || isLoadingSettings}
                    className={cn(
                      "gap-2 transition-all",
                      autoReplyEnabled &&
                        "bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-md",
                      (autoReplyDisabled || isLoadingSettings) &&
                        "opacity-50 cursor-not-allowed",
                    )}
                  >
                    {isLoadingSettings ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap
                        className={cn(
                          "h-4 w-4",
                          autoReplyEnabled && "fill-yellow-300 text-yellow-300",
                        )}
                      />
                    )}
                    {t("auto_reply")}: {autoReplyEnabled ? t("on") : t("off")}
                  </Button>
                </div>
              </TooltipTrigger>
              {autoReplyDisabled && (
                <TooltipContent>
                  <p>{t("select_location_hint")}</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder={t("search_placeholder")}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
    </div>
  );
}
