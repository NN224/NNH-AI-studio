#!/bin/bash
# Fails when UI code uses hardcoded colours or text sizes instead of the design tokens in
# styles/tokens/. Class mapping: .scratch/design-system/plan.md.

CONVERTED=(app components hooks)
# Drawings of Google's own apps keep Google's colours on purpose.
EXCLUDED='^(components/marketing/hero-v2/phone-scene\.tsx|components/reviews/live-mobile-preview\.tsx):'

PATTERN='\b(bg|text|border(-[trblxyse])?|ring(-offset)?|divide|placeholder|from|via|to|fill|stroke|outline|shadow|decoration|caret|accent)-(zinc-[0-9]+|white|orange-[0-9]+)\b|\[#[0-9a-fA-F]{3,8}\]|text-\[(9|10|11|15)px\]'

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

if [ -n "$HITS" ]; then
  echo "Hardcoded colours or sizes found. Use the tokens in styles/tokens/ instead:"
  echo "$HITS"
  exit 1
fi
echo "Design tokens: UI code uses tokens and the shared Button only"
