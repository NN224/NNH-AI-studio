# 🚨 SECURITY AUDIT - CRITICAL FINDINGS

**تاريخ الفحص:** 22 يناير 2026
**Severity:** **CRITICAL - Immediate Action Required**

---

## ⚠️ EXECUTIVE SUMMARY

**Status:** 🔴 **CRITICAL SECURITY VULNERABILITIES FOUND**

Found **13 security issues** during comprehensive audit:

- 🔴 **2 CRITICAL** (immediate exploitation possible)
- 🟠 **6 HIGH** (severe impact)
- 🟡 **5 MEDIUM** (moderate risk)

**IMMEDIATE ACTION REQUIRED (Next 24 hours):**

1. Rotate ALL API keys and secrets
2. Add rate limiting to Inngest webhook
3. Fix API key transmission in URLs
4. Enable security headers

---

## 🔴 CRITICAL VULNERABILITIES

### 1. 🚨 `.env.local` File Contains Live Production Secrets (CRITICAL)

**Severity:** 🔴 **CRITICAL**
**Risk Level:** **System Compromise**
**Likelihood:** High (if accessed)

**The Problem:**
The file `.env.local` contains **LIVE production credentials** including:

```bash
# Database (Full Admin Access)
DATABASE_URL="postgresql://postgres.voamxrtytcmdhmpdztyx:NsCRBSlROgzjucy2@..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ..."

# Payment Processing (Live Keys)
STRIPE_SECRET_KEY="sk_live_51SDhQdK0Ev35OPTiQc2fkFpWeyqk6v7M..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_51SDhQdK0Ev35..."

# AI Services
GEMINI_API_KEY="AIzaSyCbmWGE5LQbIB..."
ANTHROPIC_API_KEY="sk-ant-api03-qT2LqAoW2JqG..."

# OAuth Credentials
GOOGLE_CLIENT_SECRET="GOCSPX-H5AWYt-6HFW..."
```

**What Can Happen:**

- ✅ **Good news:** File is in `.gitignore` (not in git)
- ❌ **Bad news:** If anyone gets server access, they have:
  - Full database control (read/write/delete ALL data)
  - Can charge ANY amount via Stripe
  - Can access ALL Google Business Profiles
  - Can impersonate your company (send emails)
  - Can make unlimited AI calls (racking up costs)

**IMMEDIATE FIX (TODAY):**

```bash
# Step 1: Rotate ALL keys immediately

# Database - Create new password
# Go to: Supabase Dashboard → Database Settings → Reset Password
# Update: DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

# Stripe - Create new keys
# Go to: Stripe Dashboard → Developers → API Keys → "+" Create
# Update: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET

# Gemini - Create new key
# Go to: Google AI Studio → Get API Key → Create new
# Update: GEMINI_API_KEY

# Anthropic - Create new key
# Go to: Anthropic Console → API Keys → Create
# Update: ANTHROPIC_API_KEY

# Google OAuth - Create new credentials
# Go to: Google Cloud Console → APIs & Services → Credentials
# Update: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET

# Step 2: Update production environment variables
# Railway/Vercel: Update all env vars with new values

# Step 3: Test deployment with new keys
npm run build
npm run start

# Step 4: Verify old keys are revoked
# Try using old keys - should fail
```

**Prevention:**

```bash
# Add to .gitignore (already there - good!)
.env.local
.env*.local

# Never commit secrets
git rm --cached .env.local 2>/dev/null || true

# Use environment-specific files:
.env.production  # Production secrets (encrypted)
.env.staging     # Staging secrets
.env.development # Development (fake/test keys)
```

---

### 2. 🚨 Inngest Webhook Has NO Rate Limiting (CRITICAL)

**Severity:** 🔴 **CRITICAL**
**Risk Level:** **Resource Exhaustion / Financial Loss**
**Likelihood:** High

**The Problem:**

```typescript
// middleware.ts - Line 25
matcher: ["/((?!api/inngest|api/webhooks|_next/static|...).*)"];
// ↑ Inngest is EXCLUDED from rate limiting!

// app/api/inngest/route.ts
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    // 28 functions including:
    // - syncAllReviews (calls Google API)
    // - generateDailyBrief (calls Gemini AI)
    // - autonomousAgent (runs AI checks)
    // - sendEmail (sends emails)
  ],
});
```

**Attack Scenario:**

```bash
# Attacker sends 10,000 POST requests to /api/inngest
for i in {1..10000}; do
  curl -X POST https://yourdomain.com/api/inngest \
    -H "Content-Type: application/json" \
    -d '{"name": "app/sync.all_reviews", "data": {}}'
done

# Result:
# - 10,000 Google API calls → Quota exhausted → $$$
# - 10,000 Gemini AI calls → $1000+ bill
# - Database overload → Site down
# - Email quota exhausted
```

**IMMEDIATE FIX (TODAY):**

```typescript
// File: app/api/inngest/route.ts
// Add rate limiting BEFORE Inngest serve

import { applyRateLimit } from '@/lib/rate-limit';
import { inngest } from '@/lib/inngest/client';
import { serve } from 'inngest/next';

export async function POST(request: Request) {
  // 1. Verify Inngest signature (CRITICAL!)
  const signature = request.headers.get('x-inngest-signature');
  if (!signature) {
    return new Response('Missing signature', { status: 401 });
  }

  // 2. Apply rate limiting (10 requests per minute max)
  const clientIp = request.headers.get('x-forwarded-for') || 'unknown';
  const rateLimitResponse = await applyRateLimit(clientIp, 'strict');
  if (rateLimitResponse) return rateLimitResponse;

  // 3. Continue to Inngest handler
  const handler = serve({
    client: inngest,
    functions: [...],
  });

  return handler.POST(request);
}

export async function GET(request: Request) {
  // Health check - no rate limit needed
  const handler = serve({
    client: inngest,
    functions: [...],
  });
  return handler.GET(request);
}
```

**Additional Protection:**

```typescript
// File: lib/inngest/client.ts
// Add event validation

import { EventSchemas, Inngest } from "inngest";
import { z } from "zod";

// Define schemas for ALL events
const schemas = new EventSchemas().fromZod({
  "app/sync.all_reviews": {
    data: z.object({
      locationId: z.string().uuid(),
    }),
  },
  "app/sync.account_locations": {
    data: z.object({
      accountId: z.string().uuid(),
    }),
  },
  // ... all other events
});

export const inngest = new Inngest({
  id: "nnh-ai-studio",
  schemas,
  // Reject invalid events
  validateEventPayloads: true,
});
```

---

## 🟠 HIGH SEVERITY VULNERABILITIES

### 3. Gemini API Key Transmitted in URL (HIGH)

**Location:** `app/api/health/route.ts:163`

**Problem:**

```typescript
const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`,
  { method: "GET" },
);
```

**Risk:** API key appears in:

- Server logs
- Load balancer logs
- CDN logs
- Browser history (if endpoint accidentally visited)

**FIX:**

```typescript
const response = await fetch(
  "https://generativelanguage.googleapis.com/v1beta/models",
  {
    method: "GET",
    headers: {
      "X-Goog-Api-Key": process.env.GEMINI_API_KEY!,
    },
  },
);
```

---

### 4. Weak Internal API Authentication (HIGH)

**Location:** `app/api/internal/sync-google-categories/route.ts`

**Problem:**

```typescript
const apiKey = process.env.INTERNAL_API_KEY;

if (authHeader === `Bearer ${apiKey}` && apiKey) {
  // apiKey is undefined → undefined === undefined = true!
  const anyAccount = await db.select().from(googleAccounts).limit(1);
  // Uses FIRST Google account - no ownership check!
}
```

**Risks:**

1. If `INTERNAL_API_KEY` not set → auth bypassed
2. Uses first Google account without verification
3. No rate limiting
4. Endpoint is public

**FIX:**

```typescript
// 1. Generate strong API key
// Add to .env.local:
INTERNAL_API_KEY = "$(openssl rand -base64 32)";

// 2. Fix validation
const REQUIRED_API_KEY = process.env.INTERNAL_API_KEY;

if (!REQUIRED_API_KEY) {
  throw new Error("INTERNAL_API_KEY must be set");
}

if (!authHeader || authHeader !== `Bearer ${REQUIRED_API_KEY}`) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

// 3. Add rate limiting
const rateLimitResponse = await applyRateLimit("internal-sync", "strict");
if (rateLimitResponse) return rateLimitResponse;

// 4. Use service account OR require account ID in request
const { accountId } = await request.json();
if (!accountId) {
  return NextResponse.json({ error: "accountId required" }, { status: 400 });
}
```

---

### 5. Error Messages Leak System Information (HIGH)

**Problem:** Multiple locations expose internal details

**Examples:**

```typescript
// Exposes Zod schema structure
if (error instanceof z.ZodError) {
  return NextResponse.json(
    { error: "Invalid query", details: error.errors }, // ← Leaks schema!
    { status: 400 }
  );
}

// Exposes exception messages
catch (error) {
  return NextResponse.json({
    error: "Internal error",
    message: error instanceof Error ? error.message : "Unknown", // ← Leaks internals!
  }, { status: 500 });
}
```

**What Attackers Learn:**

- Database column names
- Table structures
- API structure
- File paths
- System configuration

**FIX:**

```typescript
// File: lib/error-handler.ts

export class APIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errorCode: string,
  ) {
    super(message);
  }
}

export function handleAPIError(error: unknown): NextResponse {
  // Log full error server-side
  console.error("[API Error]", error);

  // Zod validation errors
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        code: "VALIDATION_ERROR",
        // Only in development
        ...(process.env.NODE_ENV === "development" && {
          details: error.errors,
        }),
      },
      { status: 400 },
    );
  }

  // Known API errors
  if (error instanceof APIError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.errorCode,
      },
      { status: error.statusCode },
    );
  }

  // Unknown errors - generic message
  return NextResponse.json(
    {
      error: "Internal server error",
      code: "INTERNAL_ERROR",
      // Generate error ID for tracking
      errorId: crypto.randomUUID(),
    },
    { status: 500 },
  );
}

// Usage:
try {
  // ... code
} catch (error) {
  return handleAPIError(error);
}
```

---

### 6. IP Spoofing Bypasses Rate Limiting (HIGH)

**Location:** `lib/rate-limit.ts:174-187`

**Problem:**

```typescript
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  // ↑ Attacker can set this to anything!

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return "anonymous"; // ← No limit if headers missing!
}
```

**Attack:**

```bash
# Attacker sends 1000 requests with fake IPs
for i in {1..1000}; do
  curl -H "X-Forwarded-For: 1.2.3.$((i % 255))" \
    https://yourdomain.com/api/chat
done
# Each request appears from different IP → bypasses rate limit!
```

**FIX:**

```typescript
// Option 1: Fingerprinting (multi-factor)
import { createHash } from "crypto";

export function getClientFingerprint(request: Request): string {
  // Combine multiple factors
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") || "";
  const acceptLang = request.headers.get("accept-language") || "";

  // Create hash of combined factors
  const fingerprint = createHash("sha256")
    .update(ip + userAgent + acceptLang)
    .digest("hex");

  return fingerprint;
}

// Option 2: Cloudflare/CDN integration
// Use CF-Connecting-IP (can't be spoofed via CF)
export function getTrustedClientIp(request: Request): string {
  // Trust Cloudflare's IP header
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp;

  // Trust X-Real-IP from trusted proxy
  const realIp = request.headers.get("x-real-ip");
  if (realIp && isTrustedProxy(realIp)) return realIp;

  // Fallback to connection IP
  return "anonymous";
}

// Option 3: CAPTCHA for suspicious patterns
export async function checkAndChallenge(
  request: Request,
  identifier: string,
): Promise<NextResponse | null> {
  const result = await checkRateLimit(identifier, "public");

  if (!result?.success) {
    // Rate limit exceeded - require CAPTCHA
    return NextResponse.json(
      {
        error: "Rate limit exceeded",
        challenge: "captcha",
        captchaUrl: "/api/captcha/verify",
      },
      { status: 429 },
    );
  }

  return null;
}
```

---

### 7. Autonomous Agent Lacks Sufficient Guardrails (HIGH)

**Location:** `app/api/autonomous/trigger/route.ts`, `lib/ai/autonomous/index.ts`

**Problems:**

1. **Any authenticated user can trigger:**

```typescript
const {
  data: { user },
} = await supabase.auth.getUser();
if (!user) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
// ↑ Only checks authentication - not authorization!
// User A could trigger actions on User B's locations
```

2. **Empty guardrails allowed:**

```typescript
conditions: conditions || {}, // ← Empty object = NO guardrails!
```

3. **Actions execute without human review:**

```typescript
if (status === "approved" && !requiresApproval) {
  // Auto-execute immediately
  inngest.send("app/autonomous.execute_action");
}
```

**FIX:**

```typescript
// File: app/api/autonomous/trigger/route.ts

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { locationId, action } = await request.json();

  // 1. Verify user OWNS this location
  const ownership = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, user.id)),
    )
    .limit(1);

  if (ownership.length === 0) {
    return NextResponse.json(
      { error: "Forbidden - You do not own this location" },
      { status: 403 },
    );
  }

  // 2. Require explicit confirmation for sensitive actions
  const { userConfirmed } = await request.json();

  if (action.type === "reply_to_review" || action.type === "create_post") {
    if (!userConfirmed) {
      return NextResponse.json({
        requiresConfirmation: true,
        preview: action.data,
        message: "Please confirm this action",
      });
    }
  }

  // 3. Enforce mandatory guardrails
  const guardrails = await getGuardrails(locationId);

  if (!guardrails || Object.keys(guardrails).length === 0) {
    return NextResponse.json(
      {
        error: "Guardrails must be configured before enabling autonomous mode",
        hint:
          "Set guardrails at /dashboard/locations/" + locationId + "/settings",
      },
      { status: 400 },
    );
  }

  // ... continue
}
```

---

### 8. Admin Routes Use Email-Based Authorization (MEDIUM-HIGH)

**Location:** `app/api/admin/revenue/by-period/route.ts`

**Problem:**

```typescript
if (!user?.email || !isOwnerEmail(user.email)) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
```

**Risks:**

- If user account compromised → attacker is admin
- No MFA
- No audit logging
- Email can be changed via account takeover

**FIX:**

```typescript
// 1. Add admin role to database
ALTER TABLE profiles ADD COLUMN role TEXT DEFAULT 'user';
CREATE INDEX profiles_role_idx ON profiles(role);

// 2. Verify role instead of email
export async function verifyAdminAccess(userId: string): Promise<boolean> {
  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.id, userId),
    columns: { role: true, mfaEnabled: true },
  });

  // Require admin role + MFA
  if (profile?.role !== 'admin') {
    return false;
  }

  if (!profile.mfaEnabled) {
    throw new Error('MFA required for admin access');
  }

  return true;
}

// 3. Add audit logging
export async function logAdminAction(
  userId: string,
  action: string,
  details: Record<string, unknown>,
) {
  await db.insert(adminAuditLog).values({
    userId,
    action,
    details,
    ipAddress: getClientIp(request),
    timestamp: new Date(),
  });
}

// Usage in admin route:
const isAdmin = await verifyAdminAccess(user.id);
if (!isAdmin) {
  await logAdminAction(user.id, 'unauthorized_admin_access', {
    endpoint: '/api/admin/revenue',
  });
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

await logAdminAction(user.id, 'view_revenue', { period });
```

---

## 🟡 MEDIUM SEVERITY ISSUES

### 9. Missing CORS Configuration

### 10. File Upload Security Not Validated

### 11. Stripe Webhook Error Leakage

### 12. Server Actions Bypass RLS with Service Role

### 13. Weak Webhook Payload Validation

_(Details in full security report)_

---

## 📊 IMPACT SUMMARY

| Issue                 | Severity | Exploitation | Impact               | Financial Risk |
| --------------------- | -------- | ------------ | -------------------- | -------------- |
| Exposed Secrets       | CRITICAL | Easy         | Total compromise     | $10,000+       |
| No Inngest Rate Limit | CRITICAL | Easy         | Resource exhaustion  | $1,000+        |
| API Key in URL        | HIGH     | Medium       | Key exposure         | $500+          |
| Weak Internal Auth    | HIGH     | Easy         | Data manipulation    | High           |
| Error Leakage         | HIGH     | Easy         | Info disclosure      | Medium         |
| IP Spoofing           | HIGH     | Easy         | DoS, abuse           | Medium         |
| Agent Guardrails      | HIGH     | Medium       | Unauthorized actions | Medium         |
| Admin Email Auth      | MEDIUM   | Hard         | Account takeover     | High           |

**Total Financial Exposure:** $11,500+ (if all exploited)

---

## 🎯 IMMEDIATE ACTION CHECKLIST

### ✅ TODAY (Next 4 hours):

- [ ] **Rotate ALL secrets** (2 hours)
  - [ ] Database credentials
  - [ ] Stripe keys
  - [ ] Gemini API key
  - [ ] Anthropic API key
  - [ ] Google OAuth credentials
  - [ ] All other API keys in `.env.local`

- [ ] **Add Inngest rate limiting** (1 hour)
  - [ ] Implement POST rate limit
  - [ ] Verify signature checking
  - [ ] Test with valid/invalid requests

- [ ] **Fix Gemini API key transmission** (30 min)
  - [ ] Use header instead of URL
  - [ ] Test health check still works

- [ ] **Generate INTERNAL_API_KEY** (15 min)
  - [ ] Generate strong random key
  - [ ] Add to production environment
  - [ ] Test internal endpoint

### ✅ THIS WEEK:

- [ ] **Implement error handler** (3 hours)
- [ ] **Add fingerprinting to rate limiter** (2 hours)
- [ ] **Add agent guardrail enforcement** (2 hours)
- [ ] **Configure security headers** (1 hour)
- [ ] **Set up CORS** (1 hour)

### ✅ THIS MONTH:

- [ ] **Implement MFA for admins** (8 hours)
- [ ] **Add audit logging** (6 hours)
- [ ] **File upload validation** (4 hours)
- [ ] **Penetration testing** (ongoing)

---

## 🔒 LONG-TERM SECURITY ROADMAP

### Month 1:

- Automated security scanning (Snyk, Dependabot)
- Security headers (CSP, HSTS, etc.)
- WAF setup (Cloudflare, AWS WAF)

### Month 2:

- Comprehensive audit logging
- Anomaly detection system
- Security incident response plan

### Month 3:

- External penetration testing
- Bug bounty program
- Security training for team

---

## 📞 EMERGENCY CONTACTS

**If breach detected:**

1. Rotate ALL secrets immediately
2. Check audit logs for suspicious activity
3. Notify affected users (if PII exposed)
4. Contact security team

**Need help?**

- Supabase Support: support@supabase.io
- Stripe Security: security@stripe.com
- Google Cloud: cloud-security@google.com

---

**Created by:** Claude Sonnet 4.5
**Last Updated:** 2026-01-22
**Next Review:** Immediate (after fixes applied)

---

## 🎓 APPENDIX: Security Best Practices

### Environment Variables:

```bash
# ✅ DO:
- Store secrets in secure vault (Doppler, AWS Secrets Manager)
- Use different keys for dev/staging/prod
- Rotate keys regularly (every 90 days)
- Never commit .env.local to git

# ❌ DON'T:
- Hardcode secrets in code
- Share keys via Slack/email
- Reuse keys across environments
- Use weak or default keys
```

### API Security:

```bash
# ✅ DO:
- Always verify authentication
- Check authorization (ownership)
- Validate ALL inputs with Zod
- Apply rate limiting
- Use HTTPS only
- Return generic error messages

# ❌ DON'T:
- Trust user input
- Expose internal errors
- Skip input validation
- Allow unlimited requests
- Use HTTP
```

### Database:

```bash
# ✅ DO:
- Use RLS policies on ALL tables
- Use prepared statements (Drizzle ORM)
- Encrypt sensitive data at rest
- Regular backups
- Monitor for anomalies

# ❌ DON'T:
- Use raw SQL with user input
- Store passwords in plaintext
- Give service role to users
- Skip RLS policies
```

---

**END OF SECURITY AUDIT**

_This is a living document. Update after each security fix._
