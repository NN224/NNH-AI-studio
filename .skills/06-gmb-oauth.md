# 🔗 Google My Business OAuth Flow

## 🎯 **Complete OAuth Implementation**

**From Plan:** Day 22 - GMB OAuth Flow (DETAILED).pdf

---

## 📋 **Step 1: Google Cloud Console Setup**

1. Go to: https://console.cloud.google.com
2. Create new project: "NNH AI Studio"
3. Enable APIs:
   - Google My Business API
   - Google My Business Account Management API
4. Create OAuth 2.0 Credentials:
   - Application type: Web application
   - Authorized redirect URIs: `http://localhost:3000/api/auth/gmb/callback`
5. Copy Client ID & Client Secret → `.env.local`

---

## 🔧 **Step 2: OAuth Initiate Route**

### **Create: `app/api/auth/gmb/initiate/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const GOOGLE_OAUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const SCOPES = [
  'https://www.googleapis.com/auth/business.manage',
].join(' ');

export async function GET(request: NextRequest) {
  try {
    // 1. Check auth
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Generate state (CSRF protection)
    const state = crypto.randomUUID();
    
    // TODO: Store state in session/database for verification

    // 3. Build OAuth URL
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/gmb/callback`,
      response_type: 'code',
      scope: SCOPES,
      access_type: 'offline',
      prompt: 'consent',
      state,
    });

    const authUrl = `${GOOGLE_OAUTH_URL}?${params.toString()}`;

    // 4. Redirect to Google
    return NextResponse.redirect(authUrl);

  } catch (error) {
    console.error('OAuth initiate error:', error);
    return NextResponse.json({ error: 'Failed to initiate OAuth' }, { status: 500 });
  }
}
```

---

## 🔄 **Step 3: OAuth Callback Route**

### **Create: `app/api/auth/gmb/callback/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { gmbAccounts } from '@/lib/db/schema';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?error=${error}`
      );
    }

    if (!code) {
      return NextResponse.json({ error: 'No code provided' }, { status: 400 });
    }

    // TODO: Verify state matches stored value

    // 1. Exchange code for tokens
    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/gmb/callback`,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenResponse.json();

    if (!tokens.access_token) {
      throw new Error('No access token received');
    }

    // 2. Get user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/login`);
    }

    // 3. Get profile from database
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, user.email!));

    if (!profile) {
      throw new Error('Profile not found');
    }

    // 4. Save GMB account
    const tokenExpiry = new Date(Date.now() + tokens.expires_in * 1000);

    await db.insert(gmbAccounts).values({
      profileId: profile.id,
      accountName: user.email!, // Will be updated with actual name later
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenExpiry,
    });

    // 5. Redirect to success page
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/gmb-connected`
    );

  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?error=oauth_failed`
    );
  }
}
```

---

## 🔄 **Step 4: Token Refresh Function**

### **Create: `lib/gmb/refresh-token.ts`**

```typescript
import { db } from '@/lib/db';
import { gmbAccounts } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

export async function refreshGmbToken(accountId: string) {
  // 1. Get account
  const [account] = await db
    .select()
    .from(gmbAccounts)
    .where(eq(gmbAccounts.id, accountId));

  if (!account || !account.refreshToken) {
    throw new Error('Account not found or no refresh token');
  }

  // 2. Refresh token
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: account.refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  const tokens = await response.json();

  if (!tokens.access_token) {
    throw new Error('Failed to refresh token');
  }

  // 3. Update database
  const tokenExpiry = new Date(Date.now() + tokens.expires_in * 1000);

  await db
    .update(gmbAccounts)
    .set({
      accessToken: tokens.access_token,
      tokenExpiry,
      updatedAt: new Date(),
    })
    .where(eq(gmbAccounts.id, accountId));

  return tokens.access_token;
}
```

---

## ✅ **Validation Checklist**

```
□ Google Cloud project created
□ OAuth credentials configured
□ Redirect URIs match exactly
□ Environment variables set:
  □ GOOGLE_CLIENT_ID
  □ GOOGLE_CLIENT_SECRET
  □ NEXT_PUBLIC_APP_URL
□ Initiate route works
□ Callback route saves tokens
□ Refresh function tested
```

---

## 🧪 **Testing**

1. Visit: `http://localhost:3000/api/auth/gmb/initiate`
2. Sign in with Google account that has GMB
3. Approve permissions
4. Should redirect to `/dashboard/gmb-connected`
5. Check database: `gmb_accounts` table has new row

---

## 🚨 **Common Issues**

**Error: redirect_uri_mismatch**
```
Solution: Make sure redirect URI in Google Console
matches EXACTLY: http://localhost:3000/api/auth/gmb/callback
```

**Error: invalid_grant**
```
Solution: Token expired or already used
Restart OAuth flow from beginning
```

**Error: access_denied**
```
Solution: User denied permissions
Ask user to try again and approve all permissions
```

---

## 🎯 **Next:** `07-inngest-jobs.md`

For syncing GMB data in background!
