# 📝 Database Scripts

## Available Scripts

### 1. `apply-rls.sql` / `apply-rls.ts`
**Purpose:** Enable Row Level Security (RLS) on all tables

**Usage:**
```bash
# Via npm script (recommended)
pnpm db:rls

# Or manually via Supabase SQL Editor
# Copy contents of scripts/apply-rls.sql and run in Supabase Dashboard
```

---

### 2. `insert-test-data.sql`
**Purpose:** Insert test data for development and testing

**Usage:**

1. **Get your user ID:**
   ```sql
   -- Run this in Supabase SQL Editor
   SELECT id, email FROM auth.users;
   ```

2. **Edit the SQL file:**
   - Open `scripts/insert-test-data.sql`
   - Replace `'YOUR_USER_ID_HERE'` with your actual user ID from step 1
   - Replace `'your-email@example.com'` with your email

3. **Run the script:**
   - Copy the entire SQL file
   - Paste in Supabase Dashboard → SQL Editor
   - Click "Run"

4. **Verify:**
   - Visit `http://localhost:3000/test-db`
   - You should see the test data displayed

---

## Test Data Structure

The test data creates:
- ✅ 1 Profile (linked to your auth user)
- ✅ 1 GMB Account (linked to your profile)
- ✅ 1 Location (linked to your account)
- ✅ 1 Review (linked to your location)
- ✅ 1 Question (linked to your location)

---

## Important Notes

⚠️ **RLS is Enabled:** Make sure RLS policies are applied before inserting test data
⚠️ **User ID Match:** The profile `id` must match your `auth.users.id` for RLS to work
⚠️ **Development Only:** This test data is for local development only

---

## Troubleshooting

### Issue: "permission denied for table"
**Solution:** Run `pnpm db:rls` to apply RLS policies first

### Issue: "duplicate key value violates unique constraint"
**Solution:** The test data already exists. Delete it first or modify the IDs in the SQL script

### Issue: "No data shown in test-db page"
**Solution:** 
1. Check that your profile `id` matches `auth.users.id`
2. Verify RLS policies are applied
3. Check browser console for errors

