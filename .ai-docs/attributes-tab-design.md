# Attributes Tab Design

> **Path:** `/dashboard/locations/[id]/attributes`
> **File map:** `.context/attributes-tab-files.md`

---

## Purpose

Manage Google Business Profile attributes including services, amenities, accessibility features, and other business characteristics. Attributes are grouped by category for easy management.

---

## Key Features

1. **Grouped Attributes** - Organized by category (Accessibility, Amenities, etc.)
2. **Multiple Input Types** - Boolean toggles, dropdowns, multi-select, URLs
3. **Bulk Edit** - Edit multiple attributes at once
4. **Sync with Google** - Push changes to GBP

---

## Component Structure

```
attributes/page.tsx (Client Component)
├── Page Header
│   ├── Title
│   └── Save All Button
├── Attribute Groups
│   └── Attribute Group Card (per category)
│       ├── Group Header (icon + name)
│       └── Attribute List
│           └── Attribute Item (per attribute)
│               ├── Label
│               ├── Input (varies by type)
│               │   ├── Switch (BOOL)
│               │   ├── Select (ENUM)
│               │   ├── Multi-Select (REPEATED_ENUM)
│               │   └── Input (URL)
│               └── Status Badge
└── Loading Skeleton
```

---

## Attribute Types

| Type | UI Component | Example |
|------|--------------|---------|
| `BOOL` | Switch toggle | "Wheelchair accessible" |
| `ENUM` | Select dropdown | "Wi-Fi type: Free/Paid" |
| `REPEATED_ENUM` | Multi-select popover | "Payment methods accepted" |
| `URL` | Text input | "Menu URL" |

---

## Attribute Categories

- **Accessibility** - Wheelchair access, parking, entrances
- **Amenities** - Wi-Fi, restrooms, outdoor seating
- **Crowd** - Good for groups, kids, LGBTQ+ friendly
- **Dining** - Reservations, delivery, takeout
- **From the Business** - Identifies as, highlights
- **Health & Safety** - Mask required, sanitization
- **Payments** - Cards accepted, cash only
- **Planning** - Appointments, booking required
- **Service Options** - Delivery, curbside, dine-in

---

## Data Flow

```
┌─────────────────┐     ┌──────────────────┐
│  Google BPM     │────►│  getGrouped      │
│  Attributes API │     │  Attributes      │
└─────────────────┘     └────────┬─────────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  Attributes    │
                        │  Form UI       │
                        └────────┬───────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  updateLocation│
                        │  Attributes    │
                        └────────┬───────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  Google BPM    │
                        │  (push update) │
                        └────────────────┘
```

---

## Key Actions

| Action | File | Purpose |
|--------|------|---------|
| `getGroupedAttributes` | attributes.ts | Fetch grouped attributes |
| `updateLocationAttributes` | attributes.ts | Update attributes |
| `getLocationAttributesAction` | attributes.ts | Get available options |

---

## Attribute Data Structure

```typescript
interface AttributeGroup {
  groupId: string;
  displayName: string; // "Accessibility"
  attributes: AttributeMetadata[];
}

interface AttributeMetadata {
  attributeId: string;
  displayName: string;  // "Wheelchair accessible entrance"
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  values?: EnumValue[];  // For ENUM types
  currentValue?: any;
}

interface LocationAttribute {
  attributeId: string;
  value: boolean | string | string[];
}
```

---

## User Interactions

1. **View Attributes** - Browse grouped attribute categories
2. **Toggle Boolean** - Click switch to enable/disable
3. **Select Enum** - Choose from dropdown options
4. **Multi-Select** - Open popover, check multiple options
5. **Enter URL** - Type menu/booking URL
6. **Save Changes** - Click save → Updates sync to Google

---

## Notes

- Attributes are fetched fresh from Google API (not cached locally)
- Available attributes depend on business category
- Some attributes may be read-only (set by Google)
- Changes may take up to 24 hours to reflect on Google Maps

---

_See `.context/attributes-tab-files.md` for complete file list._
