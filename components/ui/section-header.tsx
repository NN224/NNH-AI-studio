import type React from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SectionHeaderProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

/** Title row above a section: optional icon, title, description and a link-style action. */
export function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
}: SectionHeaderProps): React.ReactElement {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="mt-0.5 rounded-lg bg-muted p-2 text-muted-foreground">
            <Icon className="size-4" />
          </div>
        )}
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>
      {action && (
        <Button
          variant="ghost"
          size="auto"
          onClick={action.onClick}
          className="group"
        >
          {action.label}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </Button>
      )}
    </div>
  );
}
