import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-ui-12 hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border border-border/60 bg-background shadow-xs hover:border-border hover:bg-brand-500/10 hover:text-foreground dark:bg-input/30",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        // Outline-styled destructive action ("Remove location"): red border and
        // text, stays quiet until hovered.
        danger: "border border-red-500/30 bg-transparent text-red-400 hover:bg-red-500/10 hover:text-red-300",
        ghost: "hover:bg-ui-12/5 hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        // White (light-on-dark) filled button for a strong action that is not the orange one.
        neutral: "bg-ui-12 text-ui-1 hover:bg-ui-9",
        // Text-only action in grey ("Back", "Cancel", "Check another").
        quiet: "text-muted-foreground hover:text-foreground",
        // Toggle pill for filters and segmented choices; selected state via aria-pressed.
        chip: "rounded-full border border-border bg-transparent text-muted-foreground hover:border-ui-4 hover:text-foreground aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-primary",
        // Full-width clickable row (list items, collapsible headers).
        row: "w-full justify-between whitespace-normal rounded-lg text-start font-normal hover:bg-ui-12/5",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        xs: "h-7 rounded-md gap-1 px-2 text-xs has-[>svg]:px-1.5",
        // No height or padding: for text links and rows that set their own padding.
        auto: "h-auto p-0",
        icon: "size-9",
        "icon-xs": "size-7",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    isLoading?: boolean;
    loadingText?: string;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      loadingText,
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    // Don't use Slot when loading - we need to control the content
    const Comp = asChild === true && isLoading !== true ? Slot : "button";

    return (
      <Comp
        ref={ref}
        data-slot="button"
        data-variant={variant ?? "default"}
        data-size={size ?? "default"}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled === true || isLoading === true}
        {...props}
      >
        {isLoading === true ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {loadingText !== null &&
            loadingText !== undefined &&
            loadingText !== ""
              ? loadingText
              : children}
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);

Button.displayName = "Button";

export { Button, buttonVariants };
