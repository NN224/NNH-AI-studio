# 01: مسح شامل للكود الميت 🔍

## بعد ما تخلص STEP 1 و STEP 2، شغّل هاي الأوامر:

### 1. فحص imports مكسورة

```bash
cd /Users/nabel/Projects/nnh-ai-studio

# ابحث عن أي import لملفات محذوفة
grep -rn "from.*autonomous\|from.*competitive\|from.*predictions\|from.*event-correlation\|from.*prediction-service\|from.*report-service" --include="*.ts" --include="*.tsx" app/ lib/ components/
```

**المتوقع:** 0 نتائج

### 2. فحص API routes ميتة

```bash
# كل API route لازم يكون مستدعى من frontend
for route in $(find app/api -name "route.ts" | sort); do
  endpoint=$(echo "$route" | sed 's|app/api||;s|/route.ts||')
  count=$(grep -rn "api$endpoint\|fetch.*$endpoint" --include="*.ts" --include="*.tsx" app/ lib/ components/ hooks/ 2>/dev/null | grep -v "route.ts" | wc -l)
  [ "$count" -eq 0 ] && echo "⚠️  DEAD ROUTE: $endpoint (0 callers)"
done
```

### 3. فحص components غير مستعملة

```bash
# ابحث عن components بملفاتها بس
for comp in $(find components/ -name "*.tsx" | sort); do
  name=$(basename "$comp" .tsx)
  count=$(grep -rn "$name" --include="*.tsx" --include="*.ts" app/ components/ | grep -v "$(basename $comp)" | wc -l)
  [ "$count" -eq 0 ] && echo "⚠️  UNUSED COMPONENT: $comp"
done
```

### 4. فحص services غير مستعملة

```bash
for service in lib/services/*.ts; do
  name=$(basename "$service" .ts)
  count=$(grep -rn "$name" --include="*.ts" --include="*.tsx" app/ lib/ components/ | grep -v "$service" | wc -l)
  [ "$count" -eq 0 ] && echo "⚠️  UNUSED SERVICE: $service"
done
```

### 5. فحص hooks غير مستعملة

```bash
for hook in hooks/*.ts; do
  name=$(basename "$hook" .ts)
  count=$(grep -rn "$name" --include="*.ts" --include="*.tsx" app/ lib/ components/ | grep -v "$hook" | wc -l)
  [ "$count" -eq 0 ] && echo "⚠️  UNUSED HOOK: $hook"
done
```

### 6. فحص inngest functions

```bash
# كل function بالـ index.ts لازم يكون بالـ route
echo "=== Functions in index but not in route ==="
grep "export" lib/inngest/functions/index.ts | grep -oP '\w+(?=\s*})' | while read fn; do
  grep -q "$fn" app/api/inngest/route.ts || echo "⚠️  NOT REGISTERED: $fn"
done

echo "=== Files in functions/ but not in index ==="
for f in lib/inngest/functions/*.ts; do
  name=$(basename "$f" .ts)
  [ "$name" = "index" ] && continue
  grep -q "$name" lib/inngest/functions/index.ts || echo "⚠️  NOT EXPORTED: $f"
done
```

---

## أي نتيجة ⚠️ = لازم تتحل قبل ما تكمل

- [ ] 0 dead routes
- [ ] 0 unused components
- [ ] 0 unused services
- [ ] 0 unused hooks
- [ ] 0 unregistered inngest functions
- [ ] 0 broken imports
