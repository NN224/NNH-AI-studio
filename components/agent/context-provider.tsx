"use client";

import { useEffect, useRef } from "react";
import { useAgentStore, type PageContext } from "@/lib/store/agent-store";

interface ContextProviderProps {
  context: PageContext;
  children?: React.ReactNode;
}

/**
 * Context Provider Component
 *
 * This component automatically sets the page context for the AI Co-Pilot sidebar
 * when the user navigates to different pages.
 *
 * Usage:
 * ```tsx
 * // In your page component
 * <ContextProvider context={{
 *   pageType: 'reviews',
 *   data: { reviews: [...] },
 *   suggestedActions: ['Reply to negative reviews', 'Analyze sentiment']
 * }}>
 *   <YourPageContent />
 * </ContextProvider>
 * ```
 */
export function ContextProvider({ context, children }: ContextProviderProps) {
  const setContext = useAgentStore((state) => state.setContext);
  const prevContextRef = useRef<string>("");

  useEffect(() => {
    // Use JSON.stringify for deep comparison to avoid infinite loops
    // when context object reference changes but content stays the same
    const contextString = JSON.stringify(context);
    if (contextString !== prevContextRef.current) {
      prevContextRef.current = contextString;
      setContext(context);
    }
  }, [context, setContext]);

  return <>{children}</>;
}

