"use client";

import type React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange?: (itemsPerPage: number) => void;
  showItemsPerPage?: boolean;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  showItemsPerPage = true,
}: PaginationProps): React.JSX.Element {
  const t = useTranslations("pagination");

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;
  // The chevrons point along the reading direction.
  const flip = "h-4 w-4 rtl:rotate-180";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-2 py-3">
      {/* Items info */}
      <div className="text-sm text-muted-foreground tabular-nums">
        {t("showing", { start: startItem, end: endItem, total: totalItems })}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {/* Items per page selector */}
        {showItemsPerPage && onItemsPerPageChange && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {t("per_page")}
            </span>
            <Select
              value={itemsPerPage.toString()}
              onValueChange={(value) => onItemsPerPageChange(Number(value))}
            >
              <SelectTrigger
                className="h-8 w-[70px]"
                aria-label={t("per_page")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(1)}
            disabled={!canGoPrevious}
            aria-label={t("first_page")}
          >
            <ChevronsLeft className={flip} />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={!canGoPrevious}
            aria-label={t("previous_page")}
          >
            <ChevronLeft className={flip} />
          </Button>

          {/* Page indicator */}
          <span className="px-3 text-sm tabular-nums">
            {t("page_of", { current: currentPage, total: totalPages })}
          </span>

          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={!canGoNext}
            aria-label={t("next_page")}
          >
            <ChevronRight className={flip} />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(totalPages)}
            disabled={!canGoNext}
            aria-label={t("last_page")}
          >
            <ChevronsRight className={flip} />
          </Button>
        </div>
      </div>
    </div>
  );
}
