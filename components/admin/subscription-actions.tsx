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
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "next/navigation";
import { Edit2, XCircle, Loader2 } from "lucide-react";
import {
  updateSubscription,
  cancelSubscription,
} from "@/app/actions/admin/revenue";
import { useToast } from "@/hooks/use-toast";

interface SubscriptionActionsProps {
  subscriptionId: string;
  status: string;
}

export function SubscriptionActions({
  subscriptionId,
  status,
}: SubscriptionActionsProps): React.JSX.Element {
  const router = useRouter();
  const { toast } = useToast();
  const [updateOpen, setUpdateOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Update form
  const [updateTier, setUpdateTier] = useState<string>("");
  const [updateAmount, setUpdateAmount] = useState<string>("");
  const [updateStatus, setUpdateStatus] = useState<string>("");

  // Cancel form
  const [cancelReason, setCancelReason] = useState("");
  const [immediate, setImmediate] = useState(false);

  const handleUpdate = async (): Promise<void> => {
    if (updateTier === "" && updateAmount === "" && updateStatus === "") {
      toast({
        title: "No changes",
        description: "Please select at least one field to update",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const result = await updateSubscription({
        subscriptionId,
        tier: updateTier as "free" | "starter" | "pro" | "agency" | undefined,
        amount: updateAmount !== "" ? parseFloat(updateAmount) : undefined,
        status: updateStatus as
          | "active"
          | "canceled"
          | "past_due"
          | "trialing"
          | undefined,
      });

      if (result.success === true) {
        toast({
          title: "Success",
          description: "Subscription updated successfully",
        });
        setUpdateOpen(false);
        router.refresh();
      } else {
        toast({
          title: "Error",
          description: result.error ?? "Failed to update subscription",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (): Promise<void> => {
    if (cancelReason.length < 10) {
      toast({
        title: "Invalid reason",
        description: "Cancellation reason must be at least 10 characters",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const result = await cancelSubscription({
        subscriptionId,
        reason: cancelReason,
        immediate,
      });

      if (result.success === true) {
        toast({
          title: "Success",
          description:
            (result.data?.message ?? "") !== ""
              ? (result.data?.message ?? "")
              : "Subscription canceled successfully",
        });
        setCancelOpen(false);
        router.refresh();
      } else {
        toast({
          title: "Error",
          description: result.error ?? "Failed to cancel subscription",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const canUpdate = status !== "canceled";
  const canCancel = status === "active" || status === "trialing";

  return (
    <div className="flex gap-2">
      {/* Update Dialog */}
      {canUpdate && (
        <Dialog open={updateOpen} onOpenChange={setUpdateOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Edit2 className="h-4 w-4 mr-2" />
              Update
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Subscription</DialogTitle>
              <DialogDescription>
                Make manual changes to this subscription. Leave fields empty to
                keep current values.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Plan Tier</Label>
                <Select value={updateTier} onValueChange={setUpdateTier}>
                  <SelectTrigger>
                    <SelectValue placeholder="Keep current tier" />
                  </SelectTrigger>
                  <CustomSelectContent>
                    <SelectItem value="__KEEP_CURRENT__">
                      Keep current
                    </SelectItem>
                    <SelectItem value="starter">Starter</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="agency">Agency</SelectItem>
                  </CustomSelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Monthly Amount ($)</Label>
                <Input
                  type="number"
                  placeholder="Keep current amount"
                  value={updateAmount}
                  onChange={(e) => setUpdateAmount(e.target.value)}
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={updateStatus} onValueChange={setUpdateStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Keep current status" />
                  </SelectTrigger>
                  <CustomSelectContent>
                    <SelectItem value="__KEEP_CURRENT__">
                      Keep current
                    </SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="past_due">Past Due</SelectItem>
                    <SelectItem value="trialing">Trialing</SelectItem>
                    <SelectItem value="canceled">Canceled</SelectItem>
                  </CustomSelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setUpdateOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button onClick={() => void handleUpdate()} disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Update Subscription
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Cancel Dialog */}
      {canCancel && (
        <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive">
              <XCircle className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel Subscription</DialogTitle>
              <DialogDescription>
                This action will cancel the customer's subscription. Please
                provide a reason.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Cancellation Reason</Label>
                <Textarea
                  placeholder="Why is this subscription being canceled?"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  Minimum 10 characters
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="immediate"
                  checked={immediate}
                  onChange={(e) => setImmediate(e.target.checked)}
                  className="rounded"
                />
                <Label htmlFor="immediate" className="cursor-pointer">
                  Cancel immediately (otherwise at period end)
                </Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCancelOpen(false)}
                disabled={loading}
              >
                Keep Subscription
              </Button>
              <Button
                variant="destructive"
                onClick={() => void handleCancel()}
                disabled={loading}
              >
                {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {immediate ? "Cancel Immediately" : "Cancel at Period End"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
