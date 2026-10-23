"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  maxCount?: number;
  maxLength?: number;
  badgeVariant?: "secondary" | "destructive" | "outline" | "default";
  disabled?: boolean;
}

export function TagInput({
  value = [],
  onChange,
  placeholder,
  maxCount,
  maxLength,
  badgeVariant = "secondary",
  disabled = false,
}: TagInputProps): React.JSX.Element {
  const tCommon = useTranslations("common");
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const isAtMaxCount =
    typeof maxCount === "number" && value.length >= maxCount;

  const handleAdd = (): void => {
    const trimmed = inputValue.trim();
    if (trimmed === "" || isAtMaxCount) return;

    if (!value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    setInputValue("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  const handleRemove = (indexToRemove: number): void => {
    onChange(value.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isAtMaxCount ? undefined : placeholder}
          maxLength={maxLength}
          disabled={disabled || isAtMaxCount}
        />
        <Button
          type="button"
          size="icon"
          variant="outline"
          onClick={handleAdd}
          disabled={disabled || isAtMaxCount || inputValue.trim() === ""}
          aria-label={tCommon("add_item")}
        >
          <Plus className="size-4" />
        </Button>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        {typeof maxCount === "number" && (
          <span className="tabular-nums">
            {value.length} / {maxCount}
          </span>
        )}
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((tag, idx) => (
            <Badge
              key={`${tag}-${idx}`}
              variant={badgeVariant}
              className="px-3 py-1 text-sm font-normal"
            >
              <span>{tag}</span>
              <Button
                variant="ghost"
                size="auto"
                type="button"
                onClick={() => handleRemove(idx)}
                className="ms-2 rounded-sm p-0.5"
                aria-label={`Remove ${tag}`}
                disabled={disabled}
              >
                <X className="size-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
