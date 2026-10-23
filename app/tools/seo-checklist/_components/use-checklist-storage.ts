"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "nnh-seo-checklist";

export function useChecklistStorage() {
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [isHydrated, setIsHydrated] = useState(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null && saved !== "") {
        const parsed = JSON.parse(saved) as string[];
        setCheckedItems(new Set(parsed));
      }
    } catch {
      // Ignore parse errors
    }
    setIsHydrated(true);
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...checkedItems]));
  }, [checkedItems, isHydrated]);

  return { checkedItems, setCheckedItems };
}
