"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const REFRESH_EVERY_MS = 5_000;
const MAX_WAIT_MS = 2 * 60_000;

/**
 * While a connected Google account has never been synced, re-reads the page
 * every few seconds so its locations appear without a manual reload. Stops
 * after two minutes and returns true: the wait took longer than usual.
 */
export function usePendingAccountsRefresh(hasPending: boolean): boolean {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!hasPending || timedOut) return;
    const interval = setInterval(() => router.refresh(), REFRESH_EVERY_MS);
    const timeout = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return (): void => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [hasPending, timedOut, router]);

  return hasPending && timedOut;
}
