#!/bin/bash
# Fails when UI code uses hardcoded colours or text sizes instead of the design tokens in
# styles/tokens/. Class mapping: .scratch/design-system/plan.md.

CONVERTED=(app components hooks)
# Drawings of Google's own apps keep Google's colours on purpose.
EXCLUDED='^(components/marketing/hero-v2/phone-scene\.tsx|components/reviews/live-mobile-preview\.tsx):'

PATTERN='\b(bg|text|border(-[trblxyse])?|ring(-offset)?|divide|placeholder|from|via|to|fill|stroke|outline|shadow|decoration|caret|accent)-(zinc-[0-9]+|white|orange-[0-9]+)\b|\[#[0-9a-fA-F]{3,8}\]|text-\[(9|10|11|15)px\]'

HITS=$(grep -rnE --include='*.tsx' --include='*.ts' "$PATTERN" "${CONVERTED[@]}" 2>/dev/null \
  | grep -vE "$EXCLUDED")

if [ -n "$HITS" ]; then
  echo "Hardcoded colours or sizes found. Use the tokens in styles/tokens/ instead:"
  echo "$HITS"
  exit 1
fi
echo "Design tokens: UI code uses tokens only"
