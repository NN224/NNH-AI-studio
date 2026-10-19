"use client";

import { useEffect } from "react";

/**
 * Full-page redirect for the dashboard layout.
 *
 * `redirect()` thrown from app/(dashboard)/layout.tsx is caught by Next's
 * client RedirectBoundary once the shell has streamed. When the target lives
 * under this same layout (e.g. /dashboard/settings), the router keeps the
 * cached layout segment that threw, so every re-render throws again and the
 * page refetches itself forever on a blank screen. A document load starts a
 * fresh router, and on that load the layout sees the target path and renders.
 */
export function HardRedirect({ to }: { to: string }): React.ReactElement {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return <div className="min-h-screen bg-zinc-950" aria-busy="true" />;
}
