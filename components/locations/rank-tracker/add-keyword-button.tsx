// components/locations/rank-tracker/add-keyword-button.tsx
"use client";

import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { addKeyword } from "@/app/actions/rank-tracker";
import { useServerAction } from "@/hooks/use-server-action";

interface AddKeywordButtonProps {
  locationId: string;
}

export function AddKeywordButton({ locationId }: AddKeywordButtonProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");

  const { execute, isPending } = useServerAction(addKeyword, {
    successMessage: "Keyword added & analyzed!",
    showErrorToast: true,
    onSuccess: () => {
      setTerm("");
      setOpen(false);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) {
      return;
    }

    execute({
      locationId,
      term: term.trim(),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> Add Keyword
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Track New Keyword</DialogTitle>
            <DialogDescription>
              Enter a search term to see where you rank on Google.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="term">Search Term</Label>
              <Input
                id="term"
                placeholder="e.g. Best Pizza in Dubai"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                disabled={isPending}
                maxLength={200}
              />
              <p className="text-xs text-muted-foreground">
                Enter the exact keyword you want to track (max 200 characters)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || !term.trim()}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Start Tracking
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

