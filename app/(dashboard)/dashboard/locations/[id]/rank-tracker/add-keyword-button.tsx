// app/(dashboard)/dashboard/locations/[id]/rank-tracker/add-keyword-button.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { addKeyword } from "@/app/actions/rank-tracker";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";

interface AddKeywordButtonProps {
  locationId: string;
}

export function AddKeywordButton({ locationId }: AddKeywordButtonProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");

  const { execute, isPending } = useServerAction(addKeyword, {
    successMessage: "Keyword added successfully!",
    showErrorToast: true,
    onSuccess: () => {
      setOpen(false);
      setTerm("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) {
      toast.error("Please enter a keyword");
      return;
    }
    execute({ locationId, term: term.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Keyword
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add New Keyword</DialogTitle>
            <DialogDescription>
              Enter a keyword to track its Google search ranking for this location.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="keyword">Keyword</Label>
              <Input
                id="keyword"
                placeholder="e.g., Best Pizza Dubai"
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
              {isPending ? "Adding..." : "Add Keyword"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

