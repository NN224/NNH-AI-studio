#!/bin/bash

# Update ESLint Baseline
# Run this after successfully reducing warnings

BASELINE_FILE="scripts/eslint-baseline.json"
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "📝 Updating ESLint baseline..."

# Get current counts
CURRENT_OUTPUT=$(pnpm run lint 2>&1)
# Parse: "✖ 3240 problems (0 errors, 3240 warnings)"
CURRENT_LINE=$(echo "$CURRENT_OUTPUT" | grep "✖.*problems" | tail -1)
CURRENT_WARNINGS=$(echo "$CURRENT_LINE" | grep -oE '[0-9]+ warnings' | grep -oE '[0-9]+')
CURRENT_ERRORS=$(echo "$CURRENT_LINE" | grep -oE '[0-9]+ errors' | grep -oE '[0-9]+')

# Get old counts
OLD_WARNINGS=$(cat "$BASELINE_FILE" | grep -A 3 '"baseline"' | grep "warnings" | awk '{print $2}' | tr -d ',')

# Create updated baseline
TIMESTAMP=$(date +%Y-%m-%d)
cat > "$BASELINE_FILE" <<EOF
{
  "timestamp": "$TIMESTAMP",
  "baseline": {
    "errors": $CURRENT_ERRORS,
    "warnings": $CURRENT_WARNINGS,
    "maxWarnings": $CURRENT_WARNINGS
  },
  "goals": {
    "2026-03-31": 2500,
    "2026-05-31": 1500,
    "2025-06-30": 0
  },
  "previousBaseline": {
    "warnings": $OLD_WARNINGS,
    "reducedBy": $((OLD_WARNINGS - CURRENT_WARNINGS))
  },
  "notes": "Updated baseline. Keep preventing new warnings!"
}
EOF

echo ""
echo -e "${GREEN}✅ Baseline updated successfully!${NC}"
echo -e "   Old: $OLD_WARNINGS warnings"
echo -e "   New: $CURRENT_WARNINGS warnings"
echo -e "   ${GREEN}Reduced by: $((OLD_WARNINGS - CURRENT_WARNINGS)) warnings${NC}"
echo ""
echo -e "${YELLOW}💡 Don't forget to commit the updated baseline!${NC}"
