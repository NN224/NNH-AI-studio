#!/bin/bash

# NNH AI Studio - Ultimate Project Validator v2.4
# This script ensures the project follows the "Constitution" (.ai-docs/)

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "===================================================="
echo -e "🚀 NNH AI Studio - Ultimate Project Validator v2.4"
echo "===================================================="

CRITICAL_ERRORS=0

# 1. Run ESLint
echo -e "\n${YELLOW}🔍 Running ESLint Check...${NC}"
if pnpm run lint; then
    echo -e "${GREEN}✅ ESLint: All rules passed${NC}"
else
    echo -e "${RED}❌ ESLint: Linting errors found!${NC}"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
fi

# 2. Check Dependency Modernity & Versions (2026 Standards)
echo -e "\n${YELLOW}🔍 Checking Dependency Modernity & Versions...${NC}"
if ./scripts/check-dependencies.sh; then
    echo -e "${GREEN}✅ Modernity: No legacy or outdated packages found${NC}"
else
    echo -e "${RED}❌ Modernity: Legacy or outdated packages detected!${NC}"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
fi

# 3. Check Database Integrity (Drizzle)
echo -e "\n${YELLOW}🔍 Checking Database Integrity (Drizzle)...${NC}"
if npx drizzle-kit check; then
    echo -e "${GREEN}✅ Database: Schema is in sync${NC}"
else
    echo -e "${YELLOW}⚠️  Database: Schema mismatch detected. Run 'pnpm drizzle-kit generate' if needed.${NC}"
fi

# 4. Check for Ownership Verification in Server Actions
echo -e "\n${YELLOW}🔍 Checking for Ownership Verification in Server Actions...${NC}"
MISSING_OWNERSHIP=0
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

# 5. Check Project Hygiene
echo -e "\n${YELLOW}🔍 Checking Project Hygiene...${NC}"
# Allow README.md and AGENTS.md in root (standard locations); all other docs in docs/
MD_ROOT=$(find . -maxdepth 1 -name "*.md" -not -name "README.md" -not -name "AGENTS.md" -not -name "CLAUDE.md" | wc -l)
if [ "$MD_ROOT" -gt 0 ]; then
    echo -e "${RED}Found $MD_ROOT documentation files in root!${NC}"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
else
    echo -e "${GREEN}✅ Hygiene: No stray docs in the root (records live in docs/)${NC}"
fi

EMPTY_DIRS=$(find . -type d -empty -not -path "./.git/*" -not -path "./node_modules/*" -not -path "./.next/*" | wc -l)
if [ "$EMPTY_DIRS" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Hygiene: Found $EMPTY_DIRS empty directories${NC}"
else
    echo -e "${GREEN}✅ Hygiene: No empty directories found${NC}"
fi

# 6. Check design tokens (no hardcoded colours in converted files)
echo -e "\n${YELLOW}🔍 Checking design tokens...${NC}"
if bash scripts/check-design-tokens.sh; then
    echo -e "${GREEN}✅ Design tokens: OK${NC}"
else
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
fi

# 7. Check for unused files, exports and dependencies (knip)
echo -e "\n${YELLOW}🔍 Checking for unused code...${NC}"
KNIP_OUT=$(npx knip --no-progress --reporter compact 2>/dev/null | grep -v '^\[dotenv')
if [ -n "$KNIP_OUT" ]; then
    echo -e "${RED}Unused code found (delete it, or mark a real indirect use with @public):${NC}"
    echo "$KNIP_OUT"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
else
    echo -e "${GREEN}✅ Unused code: none${NC}"
fi

# 8. Check for REST API CRUD
echo -e "\n${YELLOW}🔍 Checking for forbidden REST API CRUD routes...${NC}"
REST_ROUTES=$(find app/api -name "route.ts" | grep -vE "auth|webhooks|stripe|inngest|health|status|chat|places|internal|agent|autonomous|semantic-search|notifications|admin|google|locations|reviews" | wc -l)
if [ "$REST_ROUTES" -gt 0 ]; then
    echo -e "${RED}Found $REST_ROUTES potential REST API routes for CRUD!${NC}"
    CRITICAL_ERRORS=$((CRITICAL_ERRORS + 1))
else
    echo -e "${GREEN}✅ Architecture: No NEW forbidden REST API routes found${NC}"
fi

echo "===================================================="
if [ "$CRITICAL_ERRORS" -gt 0 ]; then
    echo -e "${RED}❌ FAILED: Found $CRITICAL_ERRORS critical errors. Fix them before deploying!${NC}"
    exit 1
else
    echo -e "${GREEN}🎉 PASSING: Project is clean, secure, and UP-TO-DATE!${NC}"
    echo -e "${GREEN}[SAFE FOR AUTO-COMMIT]${NC}"
    exit 0
fi
