// app/(dashboard)/dashboard/rank-tracker/components/add-keyword-dialog.tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Loader2, Target, Globe, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { addKeyword } from "@/app/actions/rank-tracker";
import { useServerAction } from "@/hooks/use-server-action";

interface AddKeywordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locations: { id: string; name: string }[];
}

export function AddKeywordDialog({
  open,
  onOpenChange,
  locations,
}: AddKeywordDialogProps) {
  const [term, setTerm] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<string>(
    locations[0]?.id || ""
  );

  const { execute, isPending } = useServerAction(addKeyword, {
    successMessage: "Keyword added & rank checked!",
    showErrorToast: true,
    onSuccess: () => {
      setTerm("");
      onOpenChange(false);
      window.location.reload();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!term.trim()) {
      toast.error("Please enter a keyword");
      return;
    }

    if (!selectedLocation) {
      toast.error("Please select a location");
      return;
    }

    execute({
      locationId: selectedLocation,
      term: term.trim(),
    });
  };

  // Reset form when dialog opens
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setTerm("");
      setSelectedLocation(locations[0]?.id || "");
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-zinc-900 border-zinc-800">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10">
                <Target className="h-4 w-4 text-orange-400" />
              </div>
              Track New Keyword
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Enter a search term to monitor its Google ranking for your
              business.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Location Selector */}
            {locations.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="location" className="text-zinc-300">
                  Location
                </Label>
                <Select
                  value={selectedLocation}
                  onValueChange={setSelectedLocation}
                  disabled={isPending}
                >
                  <SelectTrigger
                    id="location"
                    className="bg-zinc-800 border-zinc-700"
                  >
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
            )}

            {/* Keyword Input */}
            <div className="space-y-2">
              <Label htmlFor="keyword" className="text-zinc-300">
                Search Term
              </Label>
              <Input
                id="keyword"
                placeholder="e.g., Best Pizza in Dubai"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                disabled={isPending}
                maxLength={200}
                className="bg-zinc-800 border-zinc-700 focus:border-orange-500/50"
              />
              <p className="text-xs text-zinc-500">
                Enter the exact keyword you want to track (max 200 characters)
              </p>
            </div>

            {/* Tips */}
            <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-3">
              <div className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-blue-400 mt-0.5" />
                <div className="text-xs text-blue-300">
                  <p className="font-medium mb-1">Pro Tips:</p>
                  <ul className="list-disc list-inside space-y-0.5 text-blue-300/80">
                    <li>Include your city/area for local rankings</li>
                    <li>Track variations of your main keywords</li>
                    <li>Monitor competitor brand names</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              className="bg-zinc-800 border-zinc-700 hover:bg-zinc-700"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !term.trim() || !selectedLocation}
              className="gap-2 bg-orange-500 hover:bg-orange-600 text-white"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking Rank...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Start Tracking
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
