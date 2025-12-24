"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GripVertical, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, startTransition } from "react";

interface MobileBottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  children: React.ReactNode;
  snapPoints?: number[]; // Percentage heights: [50, 90] means 50% and 90%
  defaultSnap?: number; // Index in snapPoints array
  showCloseButton?: boolean;
  className?: string;
  onSnapChange?: (snapIndex: number) => void;
}

export function MobileBottomSheet({
  open,
  onOpenChange,
  title,
  children,
  snapPoints = [50, 90],
  defaultSnap = 0,
  showCloseButton = true,
  className,
  onSnapChange,
}: MobileBottomSheetProps) {
  const [currentSnap, setCurrentSnap] = useState(defaultSnap);
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [currentY, setCurrentY] = useState(0);
  const [translateY, setTranslateY] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Calculate height from snap point
  const getHeight = useCallback(
    (snapIndex: number) => {
      if (snapIndex < 0 || snapIndex >= snapPoints.length) return 0;
      return `${snapPoints[snapIndex]}%`;
    },
    [snapPoints],
  );

  // Snap to nearest point
  const snapToPoint = useCallback(
    (snapIndex: number) => {
      if (snapIndex < 0) {
        onOpenChange(false);
        return;
      }
      if (snapIndex >= snapPoints.length) {
        setCurrentSnap(snapPoints.length - 1);
        onSnapChange?.(snapPoints.length - 1);
        return;
      }
      // Batch state updates to prevent race conditions
      startTransition(() => {
        setCurrentSnap(snapIndex);
        setTranslateY(0);
      });
      onSnapChange?.(snapIndex);
    },
    [snapPoints, onOpenChange, onSnapChange],
  );

  // Touch handlers
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!open) return;
      // Batch state updates to prevent race conditions
      startTransition(() => {
        setStartY(e.touches[0].clientY);
        setIsDragging(true);
      });
    },
    [open],
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!isDragging || !open) return;
      const deltaY = e.touches[0].clientY - startY;
      // Batch state updates to prevent race conditions
      startTransition(() => {
        setCurrentY(e.touches[0].clientY);
        setTranslateY(deltaY);
      });
    },
    [isDragging, startY, open],
  );

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);

    const deltaY = currentY - startY;
    const threshold = 50; // Minimum swipe distance

    if (Math.abs(deltaY) > threshold) {
      if (deltaY > 0) {
        // Swipe down - go to lower snap point or close
        if (currentSnap > 0) {
          snapToPoint(currentSnap - 1);
        } else {
          onOpenChange(false);
        }
      } else {
        // Swipe up - go to higher snap point
        if (currentSnap < snapPoints.length - 1) {
          snapToPoint(currentSnap + 1);
        }
      }
    } else {
      // Snap back to current position
      setTranslateY(0);
    }

    // Batch state updates to prevent race conditions
    startTransition(() => {
      setStartY(0);
      setCurrentY(0);
    });
  }, [
    isDragging,
    currentY,
    startY,
    currentSnap,
    snapPoints.length,
    snapToPoint,
    onOpenChange,
  ]);

  // Reset on open/close
  useEffect(() => {
    if (open) {
      // Batch state updates to prevent race conditions
      startTransition(() => {
        setCurrentSnap(defaultSnap);
        setTranslateY(0);
      });
    }
  }, [open, defaultSnap]);

  // Keyboard aware - move up when keyboard opens
  useEffect(() => {
    if (!open) return;

    const handleResize = () => {
      const viewportHeight =
        window.visualViewport?.height || window.innerHeight;
      const windowHeight = window.innerHeight;
      const keyboardHeight = windowHeight - viewportHeight;

      if (keyboardHeight > 150) {
        // Keyboard is open
        if (contentRef.current) {
          contentRef.current.style.maxHeight = `${viewportHeight - 20}px`;
        }
      } else {
        // Keyboard is closed
        if (contentRef.current) {
          contentRef.current.style.maxHeight = "";
        }
      }
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleResize);
      return () => {
        window.visualViewport?.removeEventListener("resize", handleResize);
      };
    }
  }, [open]);

  if (!open) return null;

  const height = getHeight(currentSnap);
  const isAtBottom = currentSnap === 0;

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity md:hidden",
          open ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={() => onOpenChange(false)}
      />

      {/* Bottom Sheet */}
      <div
        ref={sheetRef}
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 md:hidden",
          "bg-zinc-950 border-t border-zinc-800 rounded-t-2xl",
          "shadow-2xl transition-all duration-300 ease-out",
          "flex flex-col",
          className,
        )}
        style={{
          height: height,
          maxHeight: "95vh",
          transform: `translateY(${translateY}px)`,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag Handle */}
        <div className="flex items-center justify-center py-3 cursor-grab active:cursor-grabbing touch-none">
          <div className="w-12 h-1.5 bg-zinc-600 rounded-full" />
        </div>

        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between px-4 pb-3 border-b border-zinc-800 shrink-0">
            {title && (
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <GripVertical className="h-5 w-5 text-zinc-400" />
                {title}
              </h3>
            )}
            {showCloseButton && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 text-zinc-400 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}

        {/* Content - Scrollable */}
        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto overscroll-contain"
          style={{
            WebkitOverflowScrolling: "touch",
          }}
        >
          {children}
        </div>

        {/* Snap Indicators (optional) */}
        {snapPoints.length > 1 && (
          <div className="flex items-center justify-center gap-1 px-4 pb-2 shrink-0">
            {snapPoints.map((_, index) => (
              <button
                key={index}
                onClick={() => snapToPoint(index)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  index === currentSnap
                    ? "w-6 bg-orange-500"
                    : "w-1.5 bg-zinc-700",
                )}
                aria-label={`Snap to ${snapPoints[index]}%`}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
