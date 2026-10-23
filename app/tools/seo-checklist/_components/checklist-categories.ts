import type React from "react";
import {
  Building2,
  Globe,
  Settings,
  Star,
  MapPin,
  FileText,
} from "lucide-react";
import {
  getChecklistContent,
  type ChecklistCategoryContent,
  type ChecklistCategoryId,
} from "@/lib/tools-data/seo-checklist-items";

export interface ChecklistCategory extends ChecklistCategoryContent {
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORY_ICONS: Record<
  ChecklistCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  gbp: Building2,
  onpage: Globe,
  technical: Settings,
  reviews: Star,
  citations: MapPin,
  content: FileText,
};

export function getCategories(locale: string): ChecklistCategory[] {
  return getChecklistContent(locale).map((category) => ({
    ...category,
    icon: CATEGORY_ICONS[category.id],
  }));
}

export const TOTAL_ITEMS = getChecklistContent("en").reduce(
  (sum, cat) => sum + cat.items.length,
  0,
);
