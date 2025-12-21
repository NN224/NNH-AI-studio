# 🔧 Setup & Validation - Fix Everything First!

## ⚠️ **CRITICAL: Do This BEFORE Anything Else!**

This skill fixes all existing issues in the project and sets up everything correctly.

**Time Required:** 1-2 hours
**Difficulty:** Easy (just follow steps!)
**Impact:** CRITICAL - Everything depends on this!

---

## 🎯 **What We'll Fix**

```
✅ tsconfig.json paths (DONE!)
✅ drizzle.config.ts paths (DONE!)
✅ Install missing packages
✅ Setup Supabase client
✅ Setup database client
✅ Verify everything works
```

---

## 📦 **Step 1: Install Missing Packages**

### **Run this command:**

```bash
cd "/Users/nabel/Library/Mobile Documents/com~apple~CloudDocs/NNH/nnh-ai-studio"

pnpm add zod clsx tailwind-merge date-fns class-variance-authority openai langchain @langchain/openai @langchain/community inngest zustand react-hook-form @hookform/resolvers @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-label @radix-ui/react-select @radix-ui/react-separator @radix-ui/react-slot @radix-ui/react-toast @radix-ui/react-avatar @radix-ui/react-popover @radix-ui/react-tabs lucide-react && pnpm add -D dotenv
```

### **✅ Validation:**

```bash
# Check package.json has these packages:
cat package.json | grep "zod"
cat package.json | grep "langchain"
cat package.json | grep "inngest"

# Expected: Should see version numbers
```

### **❌ Troubleshooting:**

| Error | Solution |
|-------|----------|
| `pnpm: command not found` | Install pnpm: `npm install -g pnpm` |
| `EACCES: permission denied` | Use sudo: `sudo pnpm add...` |
| Package conflicts | Delete node_modules + pnpm-lock.yaml, retry |

---

## 🗄️ **Step 2: Setup Database Client**

### **Create: `lib/db/index.ts`**

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// Get connection string from environment
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Check your .env.local file!'
  );
}

// Create postgres client
const client = postgres(connectionString);

// Create drizzle instance with schema
export const db = drizzle(client, { schema });

// Export types
export type Database = typeof db;
```

### **✅ Validation:**

```bash
# Create test file: test-db.ts
cat > test-db.ts << 'EOF'
import { db } from './lib/db';

async function test() {
  console.log('Testing database connection...');
  const result = await db.select().from(db._.schema.profiles).limit(1);
  console.log('✅ Database connected!', result);
}

test().catch(console.error);
EOF

# Run test
npx tsx test-db.ts

# Expected: "✅ Database connected!"
# Then delete test file: rm test-db.ts
```

### **❌ Troubleshooting:**

| Error | Solution |
|-------|----------|
| `DATABASE_URL is not set` | Add to .env.local from Supabase dashboard |
| `connection refused` | Check DATABASE_URL format: `postgresql://...` |
| `schema not found` | Run: `npx drizzle-kit push` |

---

## 🔐 **Step 3: Setup Supabase Clients**

### **Create: `lib/supabase/client.ts`** (Browser)

```typescript
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

### **Create: `lib/supabase/server.ts`** (Server)

```typescript
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component - can't set cookies
          }
        },
      },
    }
  );
}
```

### **✅ Validation:**

```bash
# Create test file
cat > test-supabase.ts << 'EOF'
import { createClient } from './lib/supabase/client';

const supabase = createClient();
console.log('✅ Supabase client created!', supabase);
EOF

# Run
npx tsx test-supabase.ts

# Expected: "✅ Supabase client created!"
# Then delete: rm test-supabase.ts
```

---

## 🔧 **Step 4: Verify Environment Variables**

### **Check `.env.local`:**

```bash
# Should have these variables:
cat .env.local
```

### **Required variables:**

```env
# Database
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...
DATABASE_URL=postgresql://postgres:[password]@xxx.supabase.co:5432/postgres

# Google OAuth (will add later)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# OpenAI (will add later)
OPENAI_API_KEY=

# Inngest (will add later)
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=
```

### **✅ Validation:**

```bash
# Test environment loading
node -e "require('dotenv').config({ path: '.env.local' }); console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ Set' : '❌ Missing')"

# Expected: "✅ Set"
```

---

## 🏗️ **Step 5: Run Database Migrations**

### **Push schema to database:**

```bash
npx drizzle-kit push
```

### **✅ Validation:**

```
Expected output:
[✓] Checking if database exists...
[✓] Applying migrations...
[✓] Done!
```

### **Verify in Supabase:**

1. Go to Supabase dashboard
2. Click "Table Editor"
3. Should see tables:
   - profiles
   - gmb_accounts
   - gmb_locations
   - gmb_reviews
   - gmb_questions

---

## 🧪 **Step 6: Full System Test**

### **Create: `test-setup.ts`**

```typescript
import { db } from './lib/db';
import { createClient as createBrowserClient } from './lib/supabase/client';

async function testSetup() {
  console.log('🧪 Testing setup...\n');

  // Test 1: Database
  try {
    await db.select().from(db._.schema.profiles).limit(1);
    console.log('✅ Database connection: OK');
  } catch (error) {
    console.error('❌ Database connection: FAILED', error);
    return;
  }

  // Test 2: Supabase
  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.from('profiles').select('count');
    if (error) throw error;
    console.log('✅ Supabase client: OK');
  } catch (error) {
    console.error('❌ Supabase client: FAILED', error);
    return;
  }

  // Test 3: Environment
  const required = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'DATABASE_URL',
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    console.error('❌ Missing env variables:', missing);
    return;
  }

  console.log('✅ Environment variables: OK');

  console.log('\n🎉 ALL TESTS PASSED! Ready to build!');
}

testSetup().catch(console.error);
```

### **Run test:**

```bash
npx tsx test-setup.ts
```

### **Expected output:**

```
🧪 Testing setup...

✅ Database connection: OK
✅ Supabase client: OK
✅ Environment variables: OK

🎉 ALL TESTS PASSED! Ready to build!
```

### **Clean up:**

```bash
rm test-setup.ts
```

---

## ✅ **Final Checklist**

Before moving to next skill:

```
□ All packages installed (check package.json)
□ tsconfig.json paths fixed
□ drizzle.config.ts paths fixed
□ Database client created (lib/db/index.ts)
□ Supabase clients created (lib/supabase/)
□ Utilities created (lib/utils/index.ts)
□ Environment variables set (.env.local)
□ Database migrations pushed
□ All tests passed
□ No TypeScript errors
```

Run this to verify:

```bash
pnpm type-check
```

Expected: **No errors!**

---

## 🚨 **Common Issues**

### **Issue: TypeScript errors in schema.ts**

```
Solution:
1. Make sure drizzle-orm is installed
2. Restart TypeScript server in VSCode
3. Run: pnpm type-check
```

### **Issue: Can't connect to database**

```
Solution:
1. Check DATABASE_URL in .env.local
2. Should be: postgresql://postgres:[password]@[host]:5432/postgres
3. Get it from Supabase > Settings > Database > Connection string
```

### **Issue: Supabase clients not working**

```
Solution:
1. Check NEXT_PUBLIC_SUPABASE_URL
2. Check NEXT_PUBLIC_SUPABASE_ANON_KEY
3. Both should start with your project ID
4. Get them from Supabase > Settings > API
```

---

## 🎯 **Next Steps**

✅ Setup complete!

**Next skill:** `02-contracts-zod.md`

This is where we define API contracts and validation schemas.

**CRITICAL:** Don't skip this! The entire project depends on contracts!

---

**Time spent:** ~1-2 hours
**Status:** ✅ Foundation solid!
**Ready for:** Week 1, Day 1 of actual development!
