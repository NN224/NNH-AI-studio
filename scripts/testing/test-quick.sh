#!/bin/bash

# Quick Test Script - للفحص السريع أثناء التطوير

echo "🚀 Quick Test Started..."
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Type Check
echo "1️⃣  Type Checking..."
if pnpm type-check > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Type check passed${NC}"
else
    echo -e "${RED}❌ Type check failed${NC}"
    exit 1
fi

# 2. Lint Check
echo "2️⃣  Linting..."
if pnpm lint --max-warnings 10 > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Lint check passed${NC}"
else
    echo -e "${YELLOW}⚠️  Lint check has warnings${NC}"
fi

# 3. Quick Unit Tests (no coverage)
echo "3️⃣  Unit Tests..."
if pnpm jest --bail --maxWorkers=4 > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Unit tests passed${NC}"
else
    echo -e "${RED}❌ Unit tests failed${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}✅ Quick test passed! Ready to commit.${NC}"
