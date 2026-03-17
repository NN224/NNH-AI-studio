#!/bin/bash
# NNH AI Studio — Post-SEO Setup Script
# Run this AFTER downloading blog-covers.zip from Claude

echo "🚀 NNH AI Studio — SEO Setup Script"
echo "======================================"

PROJECT="/Users/nabel/Projects/NNH-AI-studio"

# 1. Delete conflicting robots.txt
echo ""
echo "📄 Step 1: Removing conflicting public/robots.txt..."
rm -f "$PROJECT/public/robots.txt"
echo "   ✅ Deleted public/robots.txt (app/robots.ts takes over)"

# 2. Create blog image directories
echo ""
echo "📸 Step 2: Creating blog image directories..."
mkdir -p "$PROJECT/public/blog/what-is-google-business-profile"
mkdir -p "$PROJECT/public/blog/how-to-respond-to-google-reviews"
mkdir -p "$PROJECT/public/blog/local-seo-ranking-factors"
mkdir -p "$PROJECT/public/blog/google-business-profile-optimization-guide"
mkdir -p "$PROJECT/public/blog/google-business-profile-guide"
echo "   ✅ Created 5 blog image directories"

# 3. Extract blog covers (if zip exists in Downloads)
echo ""
echo "📦 Step 3: Looking for blog-covers.zip..."
ZIP_PATH=""
for dir in ~/Downloads ~/Desktop /tmp; do
    if [ -f "$dir/blog-covers.zip" ]; then
        ZIP_PATH="$dir/blog-covers.zip"
        break
    fi
done

if [ -n "$ZIP_PATH" ]; then
    echo "   Found: $ZIP_PATH"
    unzip -o "$ZIP_PATH" -d "$PROJECT/public/blog/"
    echo "   ✅ Extracted covers to public/blog/"
else
    echo "   ⚠️  blog-covers.zip not found in Downloads/Desktop/tmp"
    echo "   📋 Download it from Claude, then run:"
    echo "   unzip blog-covers.zip -d $PROJECT/public/blog/"
fi

# 4. Verify
echo ""
echo "🔍 Step 4: Verifying..."
echo ""
echo "   Blog images:"
for slug in what-is-google-business-profile how-to-respond-to-google-reviews local-seo-ranking-factors google-business-profile-optimization-guide google-business-profile-guide; do
    if [ -f "$PROJECT/public/blog/$slug/cover.jpg" ]; then
        echo "   ✅ /public/blog/$slug/cover.jpg"
    else
        echo "   ❌ /public/blog/$slug/cover.jpg — MISSING"
    fi
done

echo ""
echo "   SEO files:"
[ -f "$PROJECT/app/robots.ts" ] && echo "   ✅ app/robots.ts" || echo "   ❌ app/robots.ts"
[ ! -f "$PROJECT/public/robots.txt" ] && echo "   ✅ public/robots.txt deleted" || echo "   ⚠️  public/robots.txt still exists"
[ -f "$PROJECT/app/sitemap.ts" ] && echo "   ✅ app/sitemap.ts" || echo "   ❌ app/sitemap.ts"
[ -f "$PROJECT/SEO-AUDIT-REPORT.md" ] && echo "   ✅ SEO-AUDIT-REPORT.md" || echo "   ❌ SEO-AUDIT-REPORT.md"
[ -f "$PROJECT/SEARCH-CONSOLE-CHECKLIST.md" ] && echo "   ✅ SEARCH-CONSOLE-CHECKLIST.md" || echo "   ❌ SEARCH-CONSOLE-CHECKLIST.md"
[ -f "$PROJECT/components/seo/json-ld.tsx" ] && echo "   ✅ components/seo/json-ld.tsx" || echo "   ❌ components/seo/json-ld.tsx"

echo ""
echo "   Pages (server component check):"
for page in privacy terms status; do
    if grep -q "use client" "$PROJECT/app/$page/page.tsx" 2>/dev/null; then
        echo "   ❌ app/$page/page.tsx — still 'use client'"
    else
        echo "   ✅ app/$page/page.tsx — server component"
    fi
done

# 5. Build test
echo ""
echo "🏗️  Step 5: Running build test..."
cd "$PROJECT"
npm run build 2>&1 | tail -20

echo ""
echo "======================================"
echo "🎉 Done! Next steps:"
echo "   1. Fix any build errors above"
echo "   2. Deploy to production"
echo "   3. Follow SEARCH-CONSOLE-CHECKLIST.md"
echo "======================================"
