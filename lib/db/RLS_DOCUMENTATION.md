# 🔒 Row Level Security (RLS) Documentation

## Overview

All tables in NNH AI Studio have Row Level Security (RLS) enabled to ensure users can only access their own data.

## Security Model

### Authentication
- Uses Supabase Auth (`auth.uid()`)
- User ID from Supabase Auth must match `profiles.id`
- All policies check ownership through the relationship chain

### Access Control Chain
```
auth.uid() → profiles.id → gmb_accounts.profile_id → gmb_locations.account_id → gmb_reviews/gmb_questions.location_id
```

---

## Tables & Policies

### 1. `profiles` Table

**RLS Enabled:** ✅

**Policies:**
- `profiles_select_own`: Users can read their own profile
- `profiles_update_own`: Users can update their own profile
- `profiles_insert_own`: Users can insert their own profile (for signup)

**Rule:** `auth.uid()::text = id::text`

---

### 2. `gmb_accounts` Table

**RLS Enabled:** ✅

**Policies:**
- `gmb_accounts_select_own`: Users can read accounts linked to their profile
- `gmb_accounts_insert_own`: Users can create accounts for their profile
- `gmb_accounts_update_own`: Users can update their own accounts
- `gmb_accounts_delete_own`: Users can delete their own accounts

**Rule:** Checks if `profile_id` belongs to the authenticated user

---

### 3. `gmb_locations` Table

**RLS Enabled:** ✅

**Policies:**
- `gmb_locations_select_own`: Users can read locations of their accounts
- `gmb_locations_insert_own`: Users can create locations for their accounts
- `gmb_locations_update_own`: Users can update locations of their accounts
- `gmb_locations_delete_own`: Users can delete locations of their accounts

**Rule:** Checks ownership through `account_id → profile_id → auth.uid()`

---

### 4. `gmb_reviews` Table

**RLS Enabled:** ✅

**Policies:**
- `gmb_reviews_select_own`: Users can read reviews of their locations
- `gmb_reviews_insert_own`: Users can insert reviews (sync from GMB)
- `gmb_reviews_update_own`: Users can update reviews (e.g., add reply)
- `gmb_reviews_delete_own`: Users can delete reviews of their locations

**Rule:** Checks ownership through `location_id → account_id → profile_id → auth.uid()`

---

### 5. `gmb_questions` Table

**RLS Enabled:** ✅

**Policies:**
- `gmb_questions_select_own`: Users can read questions of their locations
- `gmb_questions_insert_own`: Users can insert questions (sync from GMB)
- `gmb_questions_update_own`: Users can update questions (e.g., add answer)
- `gmb_questions_delete_own`: Users can delete questions of their locations

**Rule:** Checks ownership through `location_id → account_id → profile_id → auth.uid()`

---

## How to Apply RLS

### Option 1: Via Supabase Dashboard (Recommended)

1. Go to Supabase Dashboard → SQL Editor
2. Copy contents of `scripts/apply-rls.sql`
3. Paste and run the SQL script
4. Verify policies are created in Authentication → Policies

### Option 2: Via Command Line

```bash
# Using psql
psql $DATABASE_URL -f scripts/apply-rls.sql

# Or using Supabase CLI
supabase db execute -f scripts/apply-rls.sql
```

---

## Testing RLS

### Test as Authenticated User

```typescript
import { createClient } from '@/lib/supabase/server';

// This will only return the user's own profile
const { data } = await supabase
  .from('profiles')
  .select('*');
```

### Test as Unauthenticated User

```typescript
// This will return empty array (RLS blocks access)
const { data } = await supabase
  .from('profiles')
  .select('*');
```

---

## Important Notes

1. **Service Role Key**: Server-side operations using `SUPABASE_SERVICE_ROLE_KEY` bypass RLS
2. **Anon Key**: Client-side operations using `NEXT_PUBLIC_SUPABASE_ANON_KEY` are subject to RLS
3. **Profile ID Mapping**: Ensure `profiles.id` matches `auth.uid()` when creating profiles
4. **Cascade Behavior**: Deleting a profile cascades to all related data (accounts, locations, reviews, questions)

---

## Troubleshooting

### Issue: "permission denied for table"
**Solution:** Ensure RLS is enabled and policies are created

### Issue: "no rows returned" for authenticated user
**Solution:** Check that `profiles.id` matches `auth.uid()`

### Issue: Policies not working
**Solution:** 
1. Verify policies exist: `SELECT * FROM pg_policies WHERE tablename = 'profiles';`
2. Check RLS is enabled: `SELECT tablename, rowsecurity FROM pg_tables WHERE tablename = 'profiles';`

---

## Security Best Practices

✅ **DO:**
- Always use authenticated Supabase client for user operations
- Use service role key only for server-side admin operations
- Test RLS policies with different user accounts
- Regularly audit policies for security

❌ **DON'T:**
- Disable RLS on production tables
- Use service role key in client-side code
- Create policies that allow cross-user data access
- Skip RLS on sensitive tables

