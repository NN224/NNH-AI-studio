"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createCheckoutSession } from "@/app/actions/stripe";
import { cn } from "@/lib/utils";

interface CheckoutButtonProps {
  priceId: string;
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "highlighted";
}

/**
 * Checkout Button Component
 * Handles Stripe checkout session creation with loading state
 */
export function CheckoutButton({
  priceId,
  children,
  className,
  variant = "default",
}: CheckoutButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = () => {
    setError(null);

    startTransition(async () => {
      const result = await createCheckoutSession({ priceId });

      if (result.success && result.data?.url) {
        // Redirect to Stripe checkout
        router.push(result.data.url);
      } else {
        // Handle error - user might not be logged in
        if (result.error === "Unauthorized") {
          // Redirect to login with return URL
          router.push(`/login?redirect=/pricing&checkout=${priceId}`);
        } else {
          setError(result.error || "Failed to start checkout");
        }
      }
    });
  };

  return (
    <div className="w-full">
      <Button
        onClick={handleCheckout}
        disabled={isPending}
        className={cn(
          "w-full py-3 rounded-full text-sm font-medium transition-all",
          variant === "highlighted"
            ? "bg-primary hover:bg-primary/90 text-white shadow-[0_0_20px_rgba(255,107,0,0.3)]"
            : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700",
          className,
        )}
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Processing...
          </>
        ) : (
          children
        )}
      </Button>
      {error && (
        <p className="text-red-500 text-xs mt-2 text-center">{error}</p>
      )}
    </div>
  );
}

interface ContactSalesButtonProps {
  children: React.ReactNode;
  className?: string;
  href: string;
}

/**
 * Contact Sales Button (for Enterprise plan)
 * Simple link button, no Stripe integration needed
 */
export function ContactSalesButton({
  children,
  className,
  href,
}: ContactSalesButtonProps) {
  const router = useRouter();

  return (
    <Button
      onClick={() => router.push(href)}
      className={cn(
        "w-full py-3 rounded-full text-sm font-medium transition-all",
        "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700",
        className,
      )}
    >
      {children}
    </Button>
  );
}
