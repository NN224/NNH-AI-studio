import type React from "react";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProfileField } from "@/lib/profile/completeness";

interface EditablePartProps {
  field: ProfileField;
  active: boolean;
  /** An open gap for this part: shows the warning dot. */
  problem: boolean;
  onSelect: (field: ProfileField) => void;
  className?: string;
  children: React.ReactNode;
}

/** One part of the place card: highlighted on hover and focus, opens its editor on click. */
export function EditablePart({
  field,
  active,
  problem,
  onSelect,
  className,
  children,
}: EditablePartProps): React.JSX.Element {
  const t = useTranslations("profile_page");
  return (
    <Button
      type="button"
      variant="ghost"
      size="auto"
      aria-label={t("edit_part", { part: t(`parts.${field}`) })}
      aria-pressed={active}
      onClick={() => onSelect(field)}
      className={cn(
        "group relative h-auto min-w-0 justify-start whitespace-normal rounded-md p-1.5 text-start font-normal ring-1 ring-transparent hover:bg-transparent hover:ring-primary/50 focus-visible:ring-primary/60",
        active && "ring-primary/60",
        className,
      )}
    >
      {children}
      {problem && (
        <span
          aria-hidden="true"
          className="absolute end-1 top-1 size-2 rounded-full bg-warning"
        />
      )}
      <Pencil
        aria-hidden="true"
        className="absolute end-1 bottom-1 size-3 rounded-sm bg-card text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </Button>
  );
}
