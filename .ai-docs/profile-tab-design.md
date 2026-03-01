# Profile Tab Design

> **Path:** `/dashboard/locations/[id]/profile`
> **File map:** `.context/profile-tab-files.md`

---

## Purpose

Manage Google Business Profile information including basic info, hours, location, description, branding, and social links. Features profile score tracking and AI-powered suggestions.

---

## Key Features

1. **Profile Score Hero** - Visual score with improvement suggestions
2. **Basic Info Section** - Name, phone, website, categories
3. **Hours Section** - Business hours, special hours
4. **Location Section** - Address, coordinates, service area
5. **Description Section** - Business description with AI generation
6. **Branding Section** - Logo and cover image upload
7. **Social Section** - Social media profile links
8. **Quick Fix Dialog** - Fast profile improvements

---

## Component Structure

```
profile/page.tsx (Server Component)
├── Profile Score Hero
│   ├── Score Circle (0-100)
│   ├── Improvement List
│   └── Quick Fix Button
├── Profile Sections
│   ├── Basic Info Section
│   │   ├── Business Name
│   │   ├── Phone Number
│   │   ├── Website URL
│   │   ├── Primary Category
│   │   └── Additional Categories
│   ├── Hours Section
│   │   ├── Regular Hours Grid
│   │   ├── Special Hours List
│   │   └── Business Type Toggle
│   ├── Location Section
│   │   ├── Address Fields
│   │   ├── Map Preview
│   │   └── Service Area Config
│   ├── Description Section
│   │   ├── Text Editor
│   │   └── AI Generate Button
│   ├── Branding Section
│   │   ├── Logo Uploader
│   │   └── Cover Image Uploader
│   └── Social Section
│       └── Social Profiles Editor
└── Quick Fix Dialog (modal)
    └── Priority Improvements List
```

---

## Profile Score Calculation

```typescript
// lib/profile/score-calculator.ts
const score = calculateHealthScore({
  hasPhone: !!location.phone,           // +10
  hasWebsite: !!location.website,       // +10
  hasDescription: !!description,         // +15
  hasLogo: !!branding?.logo,            // +10
  hasCover: !!branding?.cover,          // +10
  hasHours: hours.length > 0,           // +15
  hasCategories: categories.length > 1, // +10
  hasSocialLinks: socials.length > 0,   // +10
  hasServiceArea: !!serviceArea,        // +10
});
```

---

## Data Flow

```
┌─────────────────┐     ┌──────────────────┐
│  Profile Form   │────►│  updateLocation  │
│  Sections       │     │  action          │
└─────────────────┘     └────────┬─────────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │   locations    │
                        │   table        │
                        └────────┬───────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  Google BPM    │
                        │  (on sync)     │
                        └────────────────┘
```

---

## Key Actions

| Action | File | Purpose |
|--------|------|---------|
| `updateLocation` | locations.ts | Update profile fields |
| `generateDescription` | ai-description.ts | AI-generate description |
| `searchPlacesAction` | search.ts | Category search |
| `uploadMediaToGoogleAction` | media.ts | Upload logo/cover |

---

## Section Wrapper Pattern

Each section uses a common wrapper for edit/save functionality:

```typescript
// components/section-wrapper.tsx
<SectionWrapper
  title="Basic Information"
  isEditing={isEditing}
  onEdit={() => setIsEditing(true)}
  onSave={handleSave}
  onCancel={() => setIsEditing(false)}
>
  {isEditing ? <EditForm /> : <DisplayView />}
</SectionWrapper>
```

---

## User Interactions

1. **View Score** - See profile completeness score
2. **Quick Fix** - Click suggestions to fix issues fast
3. **Edit Section** - Click edit → Modify → Save → Syncs to Google
4. **Generate Description** - AI creates based on business info
5. **Upload Branding** - Drag & drop logo/cover images
6. **Add Social Links** - Add Facebook, Instagram, etc.

---

_See `.context/profile-tab-files.md` for complete file list._
