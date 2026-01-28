#!/bin/bash

# NNH AI Studio - Dependency Modernity & Version Checker (2026)
# Checks package.json against legacy blacklist and ensures minimum version baselines.

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔍 Checking for Legacy/Blacklisted Dependencies...${NC}"

# 1. Blacklist Check
BLACKLIST=("axios" "moment" "dayjs" "lodash" "classnames")
FOUND_LEGACY=0

for pkg in "${BLACKLIST[@]}"; do
    if grep -q "\"$pkg\":" package.json; then
        echo -e "${RED}❌ Found legacy package: '$pkg'${NC}"
        echo -e "${YELLOW}   Suggestion: Check .ai-docs/MODERN_STACK.md for the modern alternative.${NC}"
        FOUND_LEGACY=$((FOUND_LEGACY + 1))
    fi
done

# 2. Version Baseline Check (Ensuring we are in 2026)
# We define minimum major versions for critical packages
echo -e "\n${YELLOW}🔍 Checking Minimum Version Baselines (2026 Standards)...${NC}"
VERSION_ERRORS=0

check_min_version() {
    local pkg=$1
    local min_version=$2
    # Extract version from package.json (handling ^, ~, etc.)
    local current_version=$(grep "\"$pkg\":" package.json | sed -E 's/.*: "[\^~]?([0-9]+)\..*/\1/')
    
    if [ -n "$current_version" ]; then
        if [ "$current_version" -lt "$min_version" ]; then
            echo -e "${RED}❌ Package '$pkg' is outdated (Current: v$current_version, Required: v$min_version+)${NC}"
            VERSION_ERRORS=$((VERSION_ERRORS + 1))
        else
            echo -e "${GREEN}✅ '$pkg' is up-to-date (v$current_version >= v$min_version)${NC}"
        fi
    fi
}

# 2026 Baselines
check_min_version "next" 15
check_min_version "react" 19
check_min_version "typescript" 5
check_min_version "tailwindcss" 4

if [ "$FOUND_LEGACY" -gt 0 ] || [ "$VERSION_ERRORS" -gt 0 ]; then
    echo -e "\n${RED}❌ Dependency validation failed. Please update to 2026 standards.${NC}"
    exit 1
else
    echo -e "\n${GREEN}✅ All dependencies are modern and meet 2026 version baselines.${NC}"
    exit 0
fi
