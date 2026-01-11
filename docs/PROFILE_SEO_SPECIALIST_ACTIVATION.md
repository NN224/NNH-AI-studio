# Profile SEO Specialist Activation

**Date:** 2026-01-11  
**Status:** ✅ Complete  
**Feature:** Context-Aware Profile Page SEO Expert

## Overview

Activated the "Profile SEO Specialist" agent for the Profile page (`/dashboard/locations/[id]/profile`). When users navigate to the Profile tab, the AI agent transforms into a Local SEO expert focused on Google Business Profile optimization, completeness, and search visibility.

## Implementation

### 1. Profile-Specific Tools

Created two new tools in `lib/ai/tools.ts` for comprehensive profile analysis:

#### `audit_profile`

Comprehensive profile audit that analyzes:

- **Critical Fields** (40 points): Phone, website, hours, description
- **SEO & Categories** (30 points): Primary and additional categories
- **Visual Content** (20 points): Logo and cover photo
- **Reviews & Reputation** (10 points): Review count and rating

**Returns:**

```typescript
{
  success: boolean;
  locationId: string;
  locationName: string;
  completenessScore: number;
  maxScore: 100;
  percentage: number;
  summary: string; // "Excellent!" | "Good progress!" | "Needs attention" | "Critical"
  criticalIssues: string[]; // ❌ Missing fields
  warnings: string[]; // ⚠️ Could be improved
  strengths: string[]; // ✅ What's working well
  seoRecommendations: string[]; // 💡 SEO optimization tips
  priorityActions: string[]; // 🔴 🟡 🟢 Prioritized action items
  nextSteps: string; // Guidance on what to do next
}
```

**SEO Checks:**

- Location keywords in description
- Services/products mentioned
- Call-to-action present
- Keyword optimization
- Description length (250-750 chars optimal)

#### `get_profile_data`

Fetches complete profile information for review:

- Basic info (name, description, contact)
- Categories (primary + additional)
- Location and service area
- Business hours
- Media (logo, cover)
- Reputation metrics
- Social profiles

**Use Cases:**

- "Show me my current profile"
- "What does my profile look like?"
- Before making optimization suggestions

### 2. Enhanced Profile Optimizer Specialist Prompt

Updated `lib/ai/prompts/specialists.ts` with:

**New Title:** "Profile SEO Specialist" (was "Profile Optimizer")

**Enhanced Expertise:**

- Profile completeness scoring
- Local SEO best practices
- Conversion optimization
- NAP (Name, Address, Phone) consistency

**Available Tools:**

- `audit_profile` - Comprehensive audit with scoring
- `get_profile_data` - Current profile state
- `update_location_info` - Update profile fields
- `get_location_health` - Overall location metrics

**Response Protocol:**

1. Always start with `audit_profile` when asked to review/optimize
2. Present findings in priority order (Critical → Medium → SEO Enhancement)
3. Provide specific, actionable recommendations
4. Give examples of improved content
5. Explain the "why" behind each recommendation

**SEO Best Practices Guidance:**

- Include city/neighborhood name in description
- Mention specific services or products
- Use natural language (avoid keyword stuffing)
- Add clear call-to-action
- Keep information accurate and up-to-date

### 3. Updated Profile Page Actions

Modified `components/agent/empty-chat-state.tsx` to show:

| Emoji | Action               | Description              | Prompt                                                    |
| ----- | -------------------- | ------------------------ | --------------------------------------------------------- |
| 🔍    | Audit My Profile     | Check completeness & SEO | "Run a full SEO audit on my profile - what am I missing?" |
| 📝    | Optimize Description | Improve your bio         | "Help me rewrite my business description for better SEO"  |
| 📈    | SEO Tips             | Improve visibility       | "How can I improve my profile for better SEO?"            |

**Priority Change:** Moved "Audit My Profile" to first position for immediate value delivery.

### 4. Translation Keys

Added new keys to both `messages/en.json` and `messages/ar.json`:

**English:**

```json
{
  "action_audit_profile": "Audit My Profile",
  "action_audit_profile_desc": "Check completeness & SEO",
  "prompt_audit_profile": "Run a full SEO audit on my profile - what am I missing?"
}
```

**Arabic:**

```json
{
  "action_audit_profile": "تدقيق ملفي الشخصي",
  "action_audit_profile_desc": "فحص الاكتمال وتحسين محركات البحث",
  "prompt_audit_profile": "أجرِ تدقيقاً كاملاً لتحسين محركات البحث على ملفي الشخصي - ماذا ينقصني؟"
}
```

Updated existing prompts for better clarity and alignment with new tools.

## Files Modified

### `lib/ai/tools.ts`

- **Lines 46-62:** Added `AuditProfileSchema` for profile auditing
- **Lines 4006-4256:** Added `audit_profile` tool with comprehensive scoring system
- **Lines 4258-4354:** Added `get_profile_data` tool for fetching profile information

### `lib/ai/prompts/specialists.ts`

- **Lines 252-303:** Enhanced `getProfileOptimizerPrompt()` with:
  - New title: "Profile SEO Specialist"
  - Updated available tools list
  - Added audit framework
  - SEO best practices guidelines
  - Response protocol

### `components/agent/empty-chat-state.tsx`

- **Lines 133-145:** Reordered profile actions, added "Audit My Profile" as first action

### `messages/en.json`

- **Lines 6051-6056:** Added/updated profile action translations
- Updated `prompt_optimize_desc` with "rewrite" language

### `messages/ar.json`

- **Lines 6040-6045:** Added/updated Arabic profile action translations

## Audit Scoring System

### Completeness Score Breakdown (100 points total)

| Category                 | Points | Criteria                                               |
| ------------------------ | ------ | ------------------------------------------------------ |
| **Critical Fields**      | 40     | Phone (10), Website (10), Hours (10), Description (10) |
| **SEO & Categories**     | 30     | Primary category (15), Additional categories (15)      |
| **Visual Content**       | 20     | Logo (10), Cover photo (10)                            |
| **Reviews & Reputation** | 10     | Review count and rating quality                        |

### Score Interpretation

| Score  | Summary                                        | Recommendation             |
| ------ | ---------------------------------------------- | -------------------------- |
| 80-100 | 🎉 Excellent! Well-optimized                   | Keep fresh with updates    |
| 60-79  | 👍 Good progress! A few improvements will help | Fill optional fields       |
| 40-59  | ⚠️ Needs attention - several fields missing    | Fix warnings               |
| 0-39   | ❌ Critical: Needs significant work            | Start with critical issues |

### Priority Action System

**🔴 HIGH PRIORITY (Critical Issues)**

- Missing phone, website, hours, or description
- These must be fixed first for basic functionality

**🟡 MEDIUM PRIORITY (Warnings)**

- Short description (<150 chars)
- Missing additional categories
- No logo or cover photo

**🟢 SEO OPTIMIZATION (Enhancements)**

- Add location keywords
- Mention specific services
- Include call-to-action
- Optimize for local search

## User Experience Flow

### Profile Tab Entry

1. User navigates to **Profile** tab
2. Agent header shows: "Profile SEO Specialist"
3. Empty state shows 3 suggested actions (Audit, Optimize, SEO Tips)

### Audit Flow

1. User clicks "🔍 Audit My Profile" or asks "Check my profile"
2. Agent calls `audit_profile` tool
3. **Results displayed:**

   ```
   📊 Profile Completeness: 65/100 (65%)

   👍 Good progress! A few improvements will help.

   ✅ Strengths:
   - Phone number provided
   - Business hours configured
   - Primary category set: Restaurant

   ❌ Critical Issues:
   - Missing website URL - losing potential conversions
   - Business description is too short - aim for 250-750 characters

   ⚠️ Warnings:
   - No additional categories - consider adding 2-3 relevant categories
   - Missing logo - adds credibility and brand recognition

   💡 SEO Recommendations:
   - Include your city/neighborhood in the description
   - Add a call-to-action (e.g., 'Call today', 'Visit us')

   🔴 PRIORITY ACTIONS:
   1. Add website URL
   2. Expand description to 250+ characters
   3. Add 2-3 additional categories
   ```

### Optimization Flow

1. User clicks "📝 Optimize Description"
2. Agent calls `get_profile_data` to see current description
3. Agent provides rewritten version with:
   - Optimal length (250-750 chars)
   - Location keywords
   - Service mentions
   - Call-to-action
4. User can copy and paste to profile

## Technical Details

### Database Queries

Both tools use optimized SELECT queries with specific field projection:

- No unnecessary JOINs
- Fetches only needed fields
- Single query per tool
- Proper UUID validation

### Error Handling

All tools include:

```typescript
try {
  // Tool logic
  return { success: true, ...data };
} catch (error) {
  console.error("[tool_name] Error:", error);
  return {
    success: false,
    locationId,
    message: `Failed: ${error.message}`,
  };
}
```

### Type Safety

- Uses Zod schemas for input validation
- TypeScript interfaces for return types
- Proper type inference with `z.infer<typeof Schema>`

## SEO Best Practices Implemented

### Description Optimization

- **Length:** 250-750 characters (optimal for SEO)
- **Keywords:** Include city/neighborhood name
- **Services:** Mention what you offer
- **CTA:** Call-to-action phrase
- **Natural:** Avoid keyword stuffing

### Category Strategy

- **Primary:** Most specific, relevant category
- **Additional:** 2-3 complementary categories
- **Coverage:** Broader visibility in search

### Visual Content

- **Logo:** Brand recognition and credibility
- **Cover:** Attention-grabbing in search results
- **Quality:** High-resolution, professional

### Reviews

- **Quantity:** Aim for 25+ reviews
- **Rating:** Maintain 4.0+ average
- **Responses:** Reply to build engagement

## Testing Checklist

- [x] TypeScript compiles with no errors
- [ ] Navigate to Profile page
- [ ] Verify "Profile SEO Specialist" appears in header
- [ ] See 3 profile-specific actions in empty state
- [ ] Click "Audit My Profile"
- [ ] Verify completeness score is calculated correctly
- [ ] Check critical issues, warnings, and strengths display
- [ ] Test SEO recommendations are relevant
- [ ] Click "Optimize Description"
- [ ] Verify current profile data is fetched
- [ ] Test description rewrite suggestions
- [ ] Verify translations work in Arabic
- [ ] Test with incomplete profile (low score)
- [ ] Test with complete profile (high score)

## Known Limitations

1. **Static Scoring:** Weights are fixed, not customizable per business type
2. **No Photos Count:** Doesn't count how many photos are uploaded beyond logo/cover
3. **No Attributes:** Doesn't check business attributes yet
4. **No Real-Time Sync:** Changes require manual sync or background job

## Future Enhancements

### Advanced Auditing

- Attribute completeness check
- Photo count and quality analysis
- Competitor comparison
- Historical trend tracking

### AI-Powered Optimization

- Automatic description generation
- Keyword research integration
- A/B testing suggestions
- Performance prediction

### Integration Features

- Direct profile updates via tool
- Real-time Google sync
- Automatic monitoring
- Email reports

## Related Documentation

- `docs/CONTEXT_AWARE_AGENT_REFACTORING.md` - Architecture overview
- `docs/GENERAL_MANAGER_REAL_DATA.md` - General Manager specialist
- `docs/REVIEW_SPECIALIST_ACTIVATION.md` - Review Specialist details
- `lib/ai/prompts/specialists.ts` - All specialist prompts
- `lib/ai/tools.ts` - Complete tool implementations

## Success Metrics

- ✅ Two profile-specific tools implemented (`audit_profile`, `get_profile_data`)
- ✅ Enhanced specialist prompt with SEO focus
- ✅ Three contextual actions for Profile page
- ✅ Bilingual support (EN + AR)
- ✅ Comprehensive scoring system (100 points)
- ✅ Priority-based action recommendations
- ✅ TypeScript type-safe implementation
- 🔄 Pending: Real-world testing with actual profiles

## Conclusion

The Profile SEO Specialist is now active and ready to help users optimize their Google Business Profile for better search visibility. The comprehensive audit system provides actionable insights with clear priorities, making it easy for users to improve their profile step-by-step.
