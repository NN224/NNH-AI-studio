#!/bin/bash

# NNH AI Studio - Dependency Modernity Checker (2026)
# Checks package.json against the legacy blacklist

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔍 Checking for Legacy/Blacklisted Dependencies...${NC}"

# Define blacklisted packages
BLACKLIST=("axios" "moment" "dayjs" "lodash" "classnames")
FOUND_LEGACY=0

for pkg in "${BLACKLIST[@]}"; do
    if grep -q "\"$pkg\":" package.json; then
        echo -e "${RED}❌ Found legacy package: '$pkg'${NC}"
        echo -e "${YELLOW}   Suggestion: Check .ai-docs/MODERN_STACK.md for the modern alternative.${NC}"
        FOUND_LEGACY=$((FOUND_LEGACY + 1))
    fi
done

if [ "$FOUND_LEGACY" -gt 0 ]; then
    exit 1
else
    echo -e "${GREEN}✅ All dependencies are modern and compliant.${NC}"
    exit 0
fi
