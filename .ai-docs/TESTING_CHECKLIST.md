# Testing Checklist for Critical Bug Fixes

**Date:** January 2025  
**Bugs Fixed:** 8/8  
**Testing Status:** Pending

---

## Testing Overview

This checklist covers all critical areas that need testing after fixing 8 critical bugs.

### Testing Levels

- 🔴 **Critical** - Must test before deployment
- 🟡 **Important** - Should test before deployment
- 🟢 **Nice-to-have** - Can test after deployment

---

## 🔴 Critical Tests (Must Complete)

### 1. Competitor Service - Trend Calculation

**Bug Fixed:** Typo in calculateTrend() + NaN validation

**Test Cases:**

- [ ] Test with valid competitor data (normal case)
- [ ] Test with null current value
- [ ] Test with null previous value
- [ ] Test with NaN values
- [ ] Test with Infinity values
- [ ] Test with zero values (division by zero)
- [ ] Verify "stable" trend for invalid data
- [ ] Verify "up" trend for positive change
- [ ] Verify "down" trend for negative change

**Expected Results:**

```typescript
// Valid data
calculateTrend(100, 80) → "up" (25% increase)
calculateTrend(80, 100) → "down" (20% decrease)
calculateTrend(100, 100) → "stable" (0% change)

// Invalid data (should return "stable")
calculateTrend(null, 100) → "stable"
calculateTrend(100, null) → "stable"
calculateTrend(NaN, 100) → "stable"
calculateTrend(Infinity, 100) → "stable"
```

**How to Test:**

```bash
# Run unit tests
pnpm test lib/services/competitor-service.test.ts

# Or test manually in browser console
# Navigate to competitor tracking page
# Check trend indicators
```

---

### 2. Batch Sync - Promise Rejection Handling

**Bug Fixed:** Unhandled promise rejection in batch operations

**Test Cases:**

- [ ] Sync 5 valid locations (all should succeed)
- [ ] Sync 5 locations with 2 invalid IDs (3 succeed, 2 fail)
- [ ] Sync with no permissions (all should fail gracefully)
- [ ] Sync with network error (should handle gracefully)
- [ ] Verify error messages are descriptive
- [ ] Check that successful syncs complete despite failures
- [ ] Verify results summary is accurate

**Expected Results:**

```typescript
// Mixed success/failure
{
  total: 5,
  synced: 3,
  failed: 2,
  errors: [
    { locationId: "xxx", error: "No permission" },
    { locationId: "yyy", error: "Not found" }
  ]
}
```

**How to Test:**

```bash
# 1. Navigate to locations page
# 2. Select multiple locations
# 3. Click "Sync Selected"
# 4. Check results in UI
# 5. Verify in Network tab that all requests completed
```

---

### 3. Business Preview - Rating Display

**Bug Fixed:** Unsafe parseFloat without NaN validation

**Test Cases:**

- [ ] Display location with valid rating (e.g., "4.5")
- [ ] Display location with invalid rating (e.g., "invalid")
- [ ] Display location with null rating
- [ ] Display location with "0" rating
- [ ] Display location with "5.0" rating
- [ ] Verify star rendering is correct
- [ ] Check "No reviews yet" message appears when appropriate

**Expected Results:**

```typescript
// Valid rating
averageRating: "4.5" → Shows 4.5 with 5 stars (4 filled, 1 empty)

// Invalid rating
averageRating: "invalid" → Shows "No reviews yet"
averageRating: null → Shows "No reviews yet"

// Edge cases
averageRating: "0" → Shows 0.0 with 0 stars filled
averageRating: "5.0" → Shows 5.0 with 5 stars filled
```

**How to Test:**

```bash
# 1. Navigate to location profile page
# 2. Check business preview card
# 3. Verify rating display
# 4. Test with different locations
```

---

### 4. Prediction Service - Date Immutability

**Bug Fixed:** Date mutation in prediction calculations

**Test Cases:**

- [ ] Generate predictions for 7 days
- [ ] Verify start date doesn't change
- [ ] Verify end date doesn't change
- [ ] Check prediction dates are sequential
- [ ] Test with different date ranges
- [ ] Verify no date object is mutated

**Expected Results:**

```typescript
const endDate = new Date("2025-01-15");
const predictions = await generatePredictions(locationId, "views", 7);

// endDate should still be 2025-01-15 (not mutated)
console.log(endDate); // 2025-01-15

// Predictions should be sequential
predictions[0].date; // 2025-01-16
predictions[1].date; // 2025-01-17
// ... etc
```

**How to Test:**

```bash
# 1. Navigate to insights page
# 2. View predictions chart
# 3. Check dates are correct
# 4. Verify no console errors
```

---

### 5. AI Learning - String Length Validation

**Bug Fixed:** Levenshtein distance without bounds checking

**Test Cases:**

- [ ] Test with normal strings (< 1000 chars)
- [ ] Test with long strings (5000 chars)
- [ ] Test with very long strings (10000 chars)
- [ ] Test with oversized strings (> 10000 chars) - should throw error
- [ ] Test with empty strings
- [ ] Verify performance is acceptable
- [ ] Check error handling for oversized input

**Expected Results:**

```typescript
// Normal strings - should work
learnFromEdit({
  originalText: "Thank you! 😊" (14 chars),
  editedText: "Thank you." (10 chars)
}) → Success

// Long strings - should work
learnFromEdit({
  originalText: "..." (5000 chars),
  editedText: "..." (5000 chars)
}) → Success

// Oversized strings - should fail gracefully
learnFromEdit({
  originalText: "..." (15000 chars),
  editedText: "..." (15000 chars)
}) → Error: "String length exceeds maximum"
```

**How to Test:**

```bash
# 1. Generate a review response
# 2. Edit it (normal edit)
# 3. Approve - should learn successfully
# 4. Try with very long review (paste 10k+ chars)
# 5. Should show error message
```

---

### 6. JSON Parsing - Safe Utilities

**Bug Fixed:** Unsafe JSON.parse throughout codebase

**Test Cases:**

- [ ] Test safeJsonParse with valid JSON
- [ ] Test safeJsonParse with invalid JSON
- [ ] Test safeJsonParse with null
- [ ] Test safeJsonParse with undefined
- [ ] Test safeJsonParseWithValidation with valid data
- [ ] Test safeJsonParseWithValidation with invalid structure
- [ ] Test safeJsonStringify with circular references
- [ ] Verify fallback values are returned
- [ ] Check logging of parse failures

**Expected Results:**

```typescript
// Valid JSON
safeJsonParse('{"key":"value"}', {}) → { key: "value" }

// Invalid JSON
safeJsonParse('invalid', {}) → {}
safeJsonParse('null', { default: true }) → { default: true }

// With validation
safeJsonParseWithValidation(
  '{"id":"123"}',
  (val): val is MyType => 'id' in val,
  { id: 'default' }
) → { id: "123" }

// Invalid structure
safeJsonParseWithValidation(
  '{"wrong":"field"}',
  (val): val is MyType => 'id' in val,
  { id: 'default' }
) → { id: "default" }
```

**How to Test:**

```bash
# Test in browser console or unit tests
import { safeJsonParse } from '@/lib/utils/safe-json';

// Test cases
console.log(safeJsonParse('{"test":true}', {}));
console.log(safeJsonParse('invalid', {}));
console.log(safeJsonParse('null', { default: 'value' }));
```

---

## 🟡 Important Tests (Should Complete)

### 7. Memory Leak - Location Polling

**Status:** Already fixed (cleanup exists)

**Test Cases:**

- [ ] Navigate to locations page
- [ ] Wait 30 seconds (polling should occur)
- [ ] Navigate away from page
- [ ] Check browser DevTools Memory tab
- [ ] Verify no memory leak
- [ ] Verify interval is cleared

**How to Test:**

```bash
# 1. Open Chrome DevTools → Memory tab
# 2. Take heap snapshot
# 3. Navigate to locations page
# 4. Wait 30 seconds
# 5. Navigate away
# 6. Take another heap snapshot
# 7. Compare - should not show growing memory
```

---

### 8. Integration Tests

**Test Cases:**

- [ ] Full sync workflow (trigger → poll → complete)
- [ ] Review response generation → edit → learn
- [ ] Competitor tracking → trend calculation → display
- [ ] Predictions generation → display → refresh
- [ ] Batch operations → error handling → results

---

## 🟢 Nice-to-Have Tests (Post-Deployment)

### 9. Performance Tests

**Test Cases:**

- [ ] Batch sync with 50 locations
- [ ] Levenshtein with 5000 char strings
- [ ] JSON parsing with large objects (1MB+)
- [ ] Prediction generation for 30 days
- [ ] Concurrent user operations

---

### 10. Edge Cases

**Test Cases:**

- [ ] Network timeout during sync
- [ ] Browser refresh during operation
- [ ] Concurrent edits to same location
- [ ] Invalid API responses
- [ ] Rate limiting scenarios

---

## Testing Commands

### Unit Tests

```bash
# Run all tests
pnpm test

# Run specific test file
pnpm test lib/services/competitor-service.test.ts

# Run with coverage
pnpm test:coverage

# Watch mode
pnpm test:watch
```

### Integration Tests

```bash
# Run integration tests
pnpm test:integration

# Run specific integration test
pnpm test:integration -- --testNamePattern="Batch Sync"
```

### E2E Tests

```bash
# Run E2E tests
pnpm test:e2e

# Run specific E2E test
pnpm test:e2e tests/e2e/locations.spec.ts

# Run in headed mode (see browser)
pnpm test:e2e:headed
```

---

## Manual Testing Checklist

### Setup

- [ ] Pull latest code
- [ ] Install dependencies: `pnpm install`
- [ ] Build project: `pnpm build`
- [ ] Start dev server: `pnpm dev`
- [ ] Open browser to http://localhost:5050

### Test Flow

1. **Login**
   - [ ] Login with test account
   - [ ] Verify dashboard loads

2. **Locations**
   - [ ] View locations list
   - [ ] Check business preview cards
   - [ ] Verify ratings display correctly
   - [ ] Test sync functionality

3. **Reviews**
   - [ ] Generate review response
   - [ ] Edit response
   - [ ] Approve (should trigger learning)
   - [ ] Check no errors in console

4. **Insights**
   - [ ] View predictions
   - [ ] Check dates are correct
   - [ ] Verify trends display

5. **Competitor Tracking**
   - [ ] View competitor data
   - [ ] Check trend indicators
   - [ ] Verify no NaN values

---

## Success Criteria

### All Critical Tests Must Pass

- ✅ No runtime errors
- ✅ No console errors
- ✅ Proper error messages shown to users
- ✅ Data displays correctly
- ✅ Operations complete successfully

### Performance Benchmarks

- ✅ Page load < 3 seconds
- ✅ Sync operations < 10 seconds
- ✅ No memory leaks
- ✅ No UI freezing

### User Experience

- ✅ Clear error messages
- ✅ Loading states shown
- ✅ Success confirmations
- ✅ No data loss

---

## Bug Tracking

If any test fails, create a GitHub issue with:

- Test case that failed
- Expected vs actual result
- Steps to reproduce
- Screenshots/logs
- Priority level

---

## Sign-Off

### Testing Completed By

- [ ] Developer: ******\_\_\_******
- [ ] QA Engineer: ******\_\_\_******
- [ ] Product Owner: ******\_\_\_******

### Deployment Approval

- [ ] All critical tests passed
- [ ] No blocking issues found
- [ ] Performance acceptable
- [ ] Ready for production

**Approved By:** ******\_\_\_******  
**Date:** ******\_\_\_******

---

**Next Steps After Testing:**

1. Fix any issues found
2. Re-test failed cases
3. Deploy to staging
4. Monitor for 24 hours
5. Deploy to production
