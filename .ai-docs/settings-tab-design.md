# Settings Tab Design

> **Paths:**
> - Global: `/dashboard/settings`
> - Location: `/dashboard/locations/[id]/settings`
> **File map:** `.context/settings-tab-files.md`

---

## Purpose

Configure user preferences, location settings, Business DNA, notifications, billing, and connected accounts. Two distinct settings pages: global (user-level) and location-specific.

---

## Global Settings Features

1. **Profile Settings** - User name, email, avatar
2. **Security** - Password change, 2FA
3. **Notification Preferences** - Email settings, digest timing
4. **Billing** - Subscription plan, payment method, invoices
5. **Connected Accounts** - Google account connection status

---

## Location Settings Features

1. **Business DNA Editor** - Voice tone, language style, key phrases
2. **Auto-Reply Configuration** - Rules per rating level
3. **Notification Settings** - Location-specific alerts
4. **Danger Zone** - Delete location

---

## Component Structure

### Global Settings
```
settings/page.tsx (Server Component)
├── Settings Header
│   └── User name + avatar
├── Settings Client
│   ├── Sidebar Navigation
│   │   ├── Profile
│   │   ├── Security
│   │   ├── Notifications
│   │   ├── Billing
│   │   └── Connected Accounts
│   └── Settings Content
│       ├── Profile Section
│       ├── Security Section
│       ├── Notification Preferences
│       │   └── NotificationSettings (reused)
│       ├── Billing Section
│       │   ├── Current Plan
│       │   ├── Upgrade Options
│       │   └── Payment Method
│       └── Connected Accounts
│           └── GoogleConnectionCard
```

### Location Settings
```
locations/[id]/settings/page.tsx
├── Settings Header
│   └── Location name
├── Settings Client
│   ├── Business DNA Editor
│   │   ├── Voice Tone Selector
│   │   ├── Language Style Selector
│   │   ├── Key Phrases Editor
│   │   ├── Avoid Phrases Editor
│   │   └── Custom Instructions
│   ├── Auto-Reply Settings
│   │   └── Rules per rating (5★, 4★, 3★, 1-2★)
│   ├── Notification Settings
│   │   ├── New Review Alerts
│   │   ├── Negative Review Alerts
│   │   └── Weekly Digest
│   └── Danger Zone
│       └── Delete Location Button
```

---

## Business DNA Configuration

```typescript
interface BusinessDna {
  voiceTone: "formal" | "casual" | "friendly" | "witty" | "empathetic";
  languageStyle: "modern" | "traditional" | "direct";
  keyPhrases: string[];      // Phrases to use
  avoidPhrases: string[];    // Phrases to avoid
  customInstructions: string; // Special instructions
  signatureStyle?: string;    // Reply signature
}
```

---

## Auto-Reply Rules

```typescript
interface AutoReplyRules {
  enabled: boolean;
  rules: {
    fiveStar: {
      action: "auto" | "manual";
      tone?: string;
      delay?: "immediate" | "1h" | "24h";
    };
    fourStar: {
      action: "auto" | "manual";
      tone?: string;
    };
    threeStar: {
      action: "manual";
      notify: boolean;
    };
    negative: {
      action: "manual";
      notifyEmail: boolean;
      escalate: boolean;
    };
  };
}
```

---

## Data Flow

```
┌─────────────────┐     ┌──────────────────┐
│  Settings Form  │────►│  Server Action   │
│                 │     │                  │
└─────────────────┘     └────────┬─────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
         ▼                       ▼                       ▼
┌────────────────┐     ┌────────────────┐     ┌────────────────┐
│  profiles      │     │  businessDna   │     │  locations     │
│  (user prefs)  │     │  (DNA config)  │     │  (settings)    │
└────────────────┘     └────────────────┘     └────────────────┘
```

---

## Key Actions

| Action | File | Purpose |
|--------|------|---------|
| `updateNotificationSettings` | notification-settings.ts | Location notifications |
| `updateNotificationPreferencesAction` | notification-preferences.ts | User preferences |
| `deleteLocationAction` | location-settings.ts | Delete location |
| `createPortalSession` | stripe.ts | Stripe billing portal |
| `updateBusinessDna` | brand-dna.ts | Update DNA settings |

---

## User Interactions

### Global Settings
1. **Edit Profile** - Update name, avatar
2. **Change Notifications** - Toggle email preferences, set digest time
3. **Manage Billing** - View plan, upgrade, update payment
4. **Reconnect Google** - Fix expired connection

### Location Settings
1. **Configure DNA** - Set voice tone, phrases
2. **Set Auto-Reply Rules** - Configure per rating
3. **Toggle Notifications** - Enable/disable alerts
4. **Delete Location** - Remove (with confirmation)

---

_See `.context/settings-tab-files.md` for complete file list._
