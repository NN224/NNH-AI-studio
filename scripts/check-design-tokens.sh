#!/bin/bash
# Fails when UI code uses hardcoded colours or text sizes instead of the design tokens in
# styles/tokens/. Class mapping: .scratch/design-system/plan.md. Status colours (red, amber,
# green, blue, ...) use the danger / warning / success / info tokens.

CONVERTED=(app components hooks)
# Drawings of Google's own apps keep Google's colours on purpose.
EXCLUDED='^(components/marketing/hero-v2/phone-scene(\.tsx|/[a-z-]+\.tsx?)|app/\(dashboard\)/dashboard/locations/\[id\]/reviews/_components/reply-flow/live-mobile-preview\.tsx):'

PATTERN='\b(bg|text|border(-[trblxyse])?|ring(-offset)?|divide|placeholder|from|via|to|fill|stroke|outline|shadow|decoration|caret|accent)-(zinc-[0-9]+|white|orange-[0-9]+|(red|rose|amber|yellow|emerald|green|blue|sky|gray|slate|neutral|stone)-[0-9]+)\b|\[#[0-9a-fA-F]{3,8}\]|text-\[(9|10|11|15)px\]'

HITS=$(grep -rnE --include='*.tsx' --include='*.ts' "$PATTERN" "${CONVERTED[@]}" 2>/dev/null \
  | grep -vE "$EXCLUDED")

# Buttons come from components/ui/button.tsx; only components/ui may render a raw <button>.
BUTTONS=$(grep -rnE --include='*.tsx' '<button\b' app components 2>/dev/null \
  | grep -v '^components/ui/' | grep -vE "$EXCLUDED")
if [ -n "$BUTTONS" ]; then
  echo "Raw <button> found. Use <Button> from components/ui/button.tsx instead:"
  echo "$BUTTONS"
  exit 1
fi

# Fields and tables come from components/ui/ (Input, Textarea, Select, Table). Raw <input>
# stays allowed only for file, hidden, checkbox, radio and range types (and the dropzone file
# input); the screen-reader table behind the performance chart is the one raw table.
FIELDS=$(find app components -name '*.tsx' ! -path 'components/ui/*' -print0 \
  | xargs -0 awk '
      /<(input|textarea|select|table)( |>|$)/ { start = FNR; tag = $0; buf = $0; next }
      start && FNR - start < 8 { buf = buf " " $0 }
      start && (FNR - start >= 8 || /\/?>/) {
        if (buf !~ /type="(file|hidden|checkbox|radio|range)"/ && buf !~ /sr-only|getInputProps/)
          print FILENAME ":" start ": " tag
        start = 0
      }' 2>/dev/null)
if [ -n "$FIELDS" ]; then
  echo "Raw form field or table found. Use Input, Textarea, Select or Table from components/ui/:"
  echo "$FIELDS"
  exit 1
fi

if [ -n "$HITS" ]; then
  echo "Hardcoded colours or sizes found. Use the tokens in styles/tokens/ instead:"
  echo "$HITS"
  exit 1
fi
echo "Design tokens: UI code uses tokens and the shared building blocks only"
