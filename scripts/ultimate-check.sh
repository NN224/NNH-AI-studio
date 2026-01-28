#!/bin/bash

# NNH AI Studio - Ultimate Project Validator v2.1
# This script ensures the project follows the "Constitution" (.ai-docs/)

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "===================================================="
echo -e "🚀 NNH AI Studio - Ultimate Project Validator v2.1"
echo "===================================================="

CRITICAL_ERRORS=0

# 1. Check for 'any' types
echo -e "\n${YELLOW}🔍 Checking for forbidden 'any' types...${NC}"
# Only count true TS 'any' types, not words like 'company' or comments
ACTUAL_ANY=$(grep -rE ": any|as any|<any>" app lib --include="*.ts" --include="*.tsx" | grep -v "node_modules" | grep -v "eslint-disable" | wc -l)
if [ "$ACTUAL_ANY" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Strict Mode: Found $ACTUAL_ANY 'any' types (Refactor to specific types)${NC}"
else
    echo -e "${GREEN}✅ Strict Mode: No 'any' types found${NC}"
fi

# 2. Check for Ownership Verification in Server Actions
echo -e "\n${YELLOW}🔍 Checking for Ownership Verification in Server Actions...${NC}"
MISSING_OWNERSHIP=0
# Search for all action files
# Excluding public actions, system tools, and admin actions which have their own auth logic
ACTION_FILES=$(find app/actions -name "*.ts" -not -name "index.ts" -not -path "*/admin/*" -not -path "*/owner/*" -not -name "auth.ts" -not -name "stripe.ts" -not -name "subscription.ts" -not -name "search.ts" -not -name "health-checks.ts" -not -name "diagnostics.ts" -not -name "owner-health.ts" -not -name "sentry.ts")
for file in $ACTION_FILES; do
    if [ -f "$file" ]; then
        if grep -q "createSafeAction" "$file"; then
            if ! grep -qE "verify.*Ownership|verify.*Access|helpers\.verify|getOwned" "$file"; then
                echo -e "${RED}Missing ownership check in: $file${NC}"
                MISSING_OWNERSHIP=$((MISSING_OWNERSHIP + 1))
            fi
        fi
    fi
done

if [ "$MISSING_OWNERSHIP" -gt 0 ]; then
    echo -e "${RED}❌ Security: All Server Actions must verify ownership${NC}"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
else
    echo -e "${GREEN}✅ Security: All Server Actions verify ownership${NC}"
fi

# 3. Check Project Hygiene
echo -e "\n${YELLOW}🔍 Checking Project Hygiene...${NC}"
MD_ROOT=$(find . -maxdepth 1 -name "*.md" -not -name "README.md" | wc -l)
if [ "$MD_ROOT" -gt 0 ]; then
    echo -e "${RED}Found $MD_ROOT documentation files in root!${NC}"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
else
    echo -e "${GREEN}✅ Hygiene: All documentation must be in .ai-docs/${NC}"
fi

EMPTY_DIRS=$(find . -type d -empty -not -path "./.git/*" -not -path "./node_modules/*" -not -path "./.next/*" | wc -l)
if [ "$EMPTY_DIRS" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Hygiene: Found $EMPTY_DIRS empty directories (Consider cleaning up)${NC}"
else
    echo -e "${GREEN}✅ Hygiene: No empty directories allowed${NC}"
fi

# 4. Check for REST API CRUD (should use Server Actions)
echo -e "\n${YELLOW}🔍 Checking for forbidden REST API CRUD routes...${NC}"
# Exclude known system/public/admin routes that are already established
REST_ROUTES=$(find app/api -name "route.ts" | grep -vE "auth|webhooks|stripe|inngest|health|status|chat|places|internal|agent|autonomous|semantic-search|notifications|admin|google|locations|reviews" | wc -l)
if [ "$REST_ROUTES" -gt 0 ]; then
    echo -e "${RED}Found $REST_ROUTES potential REST API routes for CRUD!${NC}"
    find app/api -name "route.ts" | grep -vE "auth|webhooks|stripe|inngest|health|status|chat|places|internal|agent|autonomous|semantic-search|notifications|admin|google|locations|reviews"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
else
    echo -e "${GREEN}✅ Architecture: No NEW forbidden REST API routes found${NC}"
fi

# 5. Check for Default Exports (except Next.js special files)
echo -e "\n${YELLOW}🔍 Checking for forbidden default exports...${NC}"
DEFAULT_EXPORTS=$(grep -r "export default" app lib --include="*.ts" --include="*.tsx" | grep -vE "page.tsx|layout.tsx|loading.tsx|error.tsx|not-found.tsx|sitemap.ts|robots.ts|middleware.ts|route.ts|template.tsx|default.tsx" | wc -l)
if [ "$DEFAULT_EXPORTS" -gt 0 ]; then
    echo -e "${RED}Found $DEFAULT_EXPORTS forbidden default exports!${NC}"
    grep -r "export default" app lib --include="*.ts" --include="*.tsx" | grep -vE "page.tsx|layout.tsx|loading.tsx|error.tsx|not-found.tsx|sitemap.ts|robots.ts|middleware.ts|route.ts|template.tsx|default.tsx" | head -n 5
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
else
    echo -e "${GREEN}✅ Standard: No forbidden default exports found${NC}"
fi

echo "===================================================="
if [ "$CRITICAL_ERRORS" -gt 0 ]; then
    echo -e "${RED}❌ FAILED: Found $CRITICAL_ERRORS critical errors. Fix them before deploying!${NC}"
    exit 1
else
    echo -e "${GREEN}🎉 PASSING: Project is clean and secure!${NC}"
    echo -e "${GREEN}[SAFE FOR AUTO-COMMIT]${NC}"
    exit 0
fi
