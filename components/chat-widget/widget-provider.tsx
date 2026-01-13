"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";

// ==================== TYPES ====================

interface WidgetContextType {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

// ==================== CONTEXT ====================

const WidgetContext = createContext<WidgetContextType | undefined>(undefined);

// ==================== PROVIDER ====================

interface WidgetProviderProps {
  children: ReactNode;
}

export function WidgetProvider({ children }: WidgetProviderProps) {
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return (
    <WidgetContext.Provider value={{ isOpen, open, close, toggle }}>
      {children}
    </WidgetContext.Provider>
  );
}

// ==================== HOOK ====================

export function useWidget() {
  const context = useContext(WidgetContext);
  if (!context) {
    throw new Error("useWidget must be used within a WidgetProvider");
  }
  return context;
}
