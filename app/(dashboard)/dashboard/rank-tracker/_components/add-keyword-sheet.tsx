// app/(dashboard)/dashboard/rank-tracker/_components/add-keyword-sheet.tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Target,
  Globe,
  Loader2,
  Sparkles,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { addKeyword } from "@/app/actions/rank-tracker";

interface AddKeywordSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locations: { id: string; name: string }[];
  onSuccess: () => void;
}

const keywordSuggestions = [
  "best [service] in [city]",
  "[business type] near me",
  "[product] [city]",
  "top [service] [area]",
];

export function AddKeywordSheet({
  open,
  onOpenChange,
  locations,
  onSuccess,
}: AddKeywordSheetProps) {
  const [term, setTerm] = useState("");
  const [locationId, setLocationId] = useState(locations[0]?.id || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!term.trim()) {
      toast.error("Please enter a keyword");
      return;
    }

    if (!locationId) {
      toast.error("Please select a location");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await addKeyword({
        locationId,
        term: term.trim(),
      });

      if (result.success) {
        toast.success("Keyword added! Checking rank...");
        setTerm("");
        onSuccess();
      } else {
        toast.error(result.error || "Failed to add keyword");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setTerm("");
      setLocationId(locations[0]?.id || "");
    }
    onOpenChange(newOpen);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="sm:max-w-md bg-zinc-900 border-zinc-800">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-white">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10">
              <Target className="h-4 w-4 text-orange-400" />
            </div>
            Track New Keyword
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            Enter a search term to monitor its Google ranking for your business.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Location */}
          <div className="space-y-2">
            <Label className="text-zinc-300">Location</Label>
            <Select
              value={locationId}
              onValueChange={setLocationId}
              disabled={isSubmitting}
            >
              <SelectTrigger className="bg-zinc-800 border-zinc-700">
                <Globe className="h-4 w-4 mr-2 text-zinc-500" />
                <SelectValue placeholder="Select location" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Keyword */}
          <div className="space-y-2">
            <Label className="text-zinc-300">Search Term</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                placeholder="e.g., Best pizza in Dubai"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                disabled={isSubmitting}
                maxLength={200}
                className="pl-9 bg-zinc-800 border-zinc-700 focus:border-orange-500/50"
              />
              {term && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-zinc-500 hover:text-white"
                  onClick={() => setTerm("")}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            <p className="text-xs text-zinc-500">
              {term.length}/200 characters
            </p>
          </div>

          {/* Suggestions */}
          <div className="space-y-2">
            <Label className="text-zinc-400 text-xs">Suggestions</Label>
            <div className="flex flex-wrap gap-2">
              {keywordSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setTerm(suggestion)}
                  className="px-3 py-1.5 text-xs rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-600 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {/* Tips */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-4"
          >
            <div className="flex gap-3">
              <Sparkles className="h-5 w-5 text-blue-400 shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-blue-300 mb-1">Pro Tips</p>
                <ul className="text-blue-300/80 space-y-1 text-xs">
                  <li>• Include your city or area for local rankings</li>
                  <li>• Track variations of your main keywords</li>
                  <li>• Monitor competitor brand names</li>
                </ul>
              </div>
            </div>
          </motion.div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
              className="flex-1 border-zinc-700 hover:bg-zinc-800"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !term.trim() || !locationId}
              className="flex-1 gap-2 bg-orange-500 hover:bg-orange-600"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <Target className="h-4 w-4" />
                  Start Tracking
                </>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
