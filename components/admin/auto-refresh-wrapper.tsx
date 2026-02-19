"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";

interface AutoRefreshWrapperProps {
  children: React.ReactNode;
  intervalSeconds?: number;
}

export function AutoRefreshWrapper({
  children,
  intervalSeconds = 60,
}: AutoRefreshWrapperProps): React.JSX.Element {
  const router = useRouter();
  const [_lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(intervalSeconds);

  useEffect(() => {
    // Countdown timer
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          return intervalSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    // Auto-refresh
    const refreshInterval = setInterval(() => {
      router.refresh();
      setLastRefresh(new Date());
      setCountdown(intervalSeconds);
    }, intervalSeconds * 1000);

    return (): void => {
      clearInterval(countdownInterval);
      clearInterval(refreshInterval);
    };
  }, [router, intervalSeconds]);

  return (
    <div>
      {/* Status Bar */}
      <div className="fixed bottom-4 right-4 z-50">
        <Badge variant="outline" className="bg-background">
          <Clock className="h-3 w-3 mr-2" />
          Next refresh in {countdown}s
        </Badge>
      </div>

      {children}
    </div>
  );
}
