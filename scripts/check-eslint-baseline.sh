#!/bin/bash
# ESLint Baseline Checker
BASELINE_FILE="scripts/eslint-baseline.json"
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'

echo "🔍 Checking ESLint against baseline..."
LINT_OUTPUT=$(pnpm run lint 2>&1)
CURRENT_ERRORS=$(echo "$LINT_OUTPUT" | grep -oE '\([0-9]+ errors' | grep -oE '[0-9]+' | head -1)
CURRENT_WARNINGS=$(echo "$LINT_OUTPUT" | grep -oE '[0-9]+ warnings\)' | grep -oE '[0-9]+' | head -1)
CURRENT_ERRORS=${CURRENT_ERRORS:-0}
CURRENT_WARNINGS=${CURRENT_WARNINGS:-0}
BASELINE_WARNINGS=$(grep '"warnings"' "$BASELINE_FILE" | head -1 | grep -oE '[0-9]+')
BASELINE_ERRORS=$(grep '"errors"' "$BASELINE_FILE" | head -1 | grep -oE '[0-9]+')

echo ""; echo "📊 Current: Errors=$CURRENT_ERRORS (≤$BASELINE_ERRORS), Warnings=$CURRENT_WARNINGS (≤$BASELINE_WARNINGS)"; echo ""

[ "$CURRENT_ERRORS" -gt "$BASELINE_ERRORS" ] && echo -e "${RED}❌ Error count increased!${NC}" && exit 1
[ "$CURRENT_WARNINGS" -gt "$BASELINE_WARNINGS" ] && echo -e "${RED}❌ Warning count increased!${NC}" && exit 1

if [ "$CURRENT_WARNINGS" -lt "$BASELINE_WARNINGS" ]; then
    echo -e "${GREEN}🎉 Warnings reduced by $((BASELINE_WARNINGS - CURRENT_WARNINGS))! Run: pnpm lint:update-baseline${NC}"
else
    echo -e "${GREEN}✅ PASS: Baseline maintained${NC}"
fi
