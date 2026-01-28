#!/bin/bash

# ============================================================================
# NNH AI Studio - Ultimate AI Agent Validator
# This script ensures that AI-generated code follows the project "Constitution"
# ============================================================================

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}====================================================${NC}"
echo -e "${BLUE}🚀 NNH AI Studio - Ultimate Project Validator${NC}"
echo -e "${BLUE}====================================================${NC}"

ERRORS=0
WARNINGS=0

check_result() {
    if [ $1 -ne 0 ]; then
        echo -e "${RED}❌ $2${NC}"
        ERRORS=$((ERRORS + 1))
    else
        echo -e "${GREEN}✅ $2${NC}"
    fi
}

warn_result() {
    if [ $1 -ne 0 ]; then
        echo -e "${YELLOW}⚠️  $2${NC}"
        WARNINGS=$((WARNINGS + 1))
    fi
}

# 1. Check for 'any' types (Critical Rule #2)
echo -e "\n${YELLOW}🔍 Checking for forbidden 'any' types...${NC}"
ANY_COUNT=$(grep -r ": any" app/ lib/ components/ | grep -v "node_modules" | wc -l)
if [ $ANY_COUNT -gt 0 ]; then
    echo -e "${RED}Found $ANY_COUNT instances of 'any' type!${NC}"
    grep -r ": any" app/ lib/ components/ | grep -v "node_modules" | head -n 5
    check_result 1 "Strict Mode: No 'any' types allowed"
else
    check_result 0 "Strict Mode: No 'any' types found"
fi

# 2. Check for Ownership Verification in Server Actions (Critical Rule #4)
echo -e "\n${YELLOW}🔍 Checking for Ownership Verification in Server Actions...${NC}"
MISSING_OWNERSHIP=0
for file in app/actions/*.ts; do
    if [ -f "$file" ] && [[ "$file" != *"index.ts"* ]]; then
        if grep -q "createSafeAction" "$file"; then
            if ! grep -q "verifyOwnership\|verifyLocationOwnership\|verifyReviewOwnership\|verifyAccountOwnership\|verifyPostOwnership" "$file"; then
                echo -e "${RED}Missing ownership check in: $file${NC}"
                MISSING_OWNERSHIP=$((MISSING_OWNERSHIP + 1))
            fi
        fi
    fi
done
check_result $MISSING_OWNERSHIP "Security: All Server Actions must verify ownership"

# 3. Check for REST API usage for CRUD (Critical Rule #1)
echo -e "\n${YELLOW}🔍 Checking for forbidden REST API CRUD routes...${NC}"
REST_ROUTES=$(find app/api -name "route.ts" | grep -v "webhooks\|inngest\|auth" | wc -l)
if [ $REST_ROUTES -gt 0 ]; then
    echo -e "${RED}Found $REST_ROUTES potential REST API routes for CRUD!${NC}"
    find app/api -name "route.ts" | grep -v "webhooks\|inngest\|auth"
    check_result 1 "Architecture: No REST API routes for CRUD (use Server Actions)"
else
    check_result 0 "Architecture: No forbidden REST API routes found"
fi

# 4. Check for Hardcoded Strings (Critical Rule #6)
echo -e "\n${YELLOW}🔍 Checking for potential hardcoded strings in UI...${NC}"
# This is a heuristic: looking for text between tags that isn't a variable or translation
HARDCODED=$(grep -r ">[A-Za-z0-9 ]\{2,\}<" components/ app/ | grep -v "t(" | grep -v "className" | wc -l)
warn_result $HARDCODED "i18n: Found $HARDCODED potential hardcoded strings (should use translations)"

# 5. Check for Default Exports (Critical Rule #5)
echo -e "\n${YELLOW}🔍 Checking for forbidden default exports...${NC}"
DEFAULT_EXPORTS=$(grep -r "export default" app/ lib/ components/ | grep -v "page.tsx\|layout.tsx\|loading.tsx\|error.tsx" | wc -l)
if [ $DEFAULT_EXPORTS -gt 0 ]; then
    echo -e "${RED}Found $DEFAULT_EXPORTS forbidden default exports!${NC}"
    grep -r "export default" app/ lib/ components/ | grep -v "page.tsx\|layout.tsx\|loading.tsx\|error.tsx" | head -n 5
    check_result 1 "Standard: Use named exports only (except for Next.js special files)"
else
    check_result 0 "Standard: No forbidden default exports found"
fi

# 6. Check for Data Fetching in useEffect (Critical Rule #7)
echo -e "\n${YELLOW}🔍 Checking for data fetching in useEffect...${NC}"
FETCH_IN_EFFECT=$(grep -r "useEffect" app/ components/ -A 5 | grep "fetch(\|axios\.\|get.*Action" | wc -l)
if [ $FETCH_IN_EFFECT -gt 0 ]; then
    echo -e "${RED}Found $FETCH_IN_EFFECT potential data fetches inside useEffect!${NC}"
    check_result 1 "Performance: Fetch data in Server Components, not useEffect"
else
    check_result 0 "Performance: No data fetching found in useEffect"
fi

# 7. Run TypeScript Type Check
echo -e "\n${YELLOW}🔍 Running TypeScript Type Check...${NC}"
pnpm type-check > /dev/null 2>&1
check_result $? "TypeScript: Code must pass type checking"

# 8. Run Linter
echo -e "\n${YELLOW}🔍 Running Linter...${NC}"
pnpm lint > /dev/null 2>&1
check_result $? "Linting: Code must follow project style"

# Final Summary
echo -e "\n${BLUE}====================================================${NC}"
if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}🎉 PASSING: Project is in great shape!${NC}"
    if [ $WARNINGS -gt 0 ]; then
        echo -e "${YELLOW}Note: You have $WARNINGS warnings to review.${NC}"
    fi
else
    echo -e "${RED}❌ FAILED: Found $ERRORS critical errors. Fix them before deploying!${NC}"
    exit 1
fi
echo -e "${BLUE}====================================================${NC}"
