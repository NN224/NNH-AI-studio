// lib/google/demo-attributes.ts
// The attribute catalogue Google would return for the demo account's categories, so the
// demo profiles' attribute editor has content without calling Google. The seed
// (scripts/seed-demo-account.ts) sets values only for attributes listed here.

type ValueType = "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";

interface DemoAttributeMetadata {
  parent: string;
  displayName: string;
  groupDisplayName: string;
  valueType: ValueType;
  valueMetadata?: Array<{ value: string; displayName: string }>;
}

const meta = (
  id: string,
  displayName: string,
  groupDisplayName: string,
  valueType: ValueType = "BOOL",
  valueMetadata?: Array<{ value: string; displayName: string }>,
): DemoAttributeMetadata => ({
  parent: `attributes/${id}`,
  displayName,
  groupDisplayName,
  valueType,
  ...(valueMetadata === undefined ? {} : { valueMetadata }),
});

const COMMON: readonly DemoAttributeMetadata[] = [
  meta(
    "has_wheelchair_accessible_entrance",
    "Wheelchair accessible entrance",
    "Accessibility",
  ),
  meta(
    "has_wheelchair_accessible_restroom",
    "Wheelchair accessible toilet",
    "Accessibility",
  ),
  meta("has_restroom", "Toilets", "Amenities"),
  meta("wi_fi", "Wi-Fi", "Amenities", "ENUM", [
    { value: "free_wi_fi", displayName: "Free Wi-Fi" },
    { value: "paid_wi_fi", displayName: "Paid Wi-Fi" },
  ]),
  meta("pay_credit_card", "Credit cards", "Payments"),
  meta("pay_debit_card", "Debit cards", "Payments"),
  meta("pay_mobile_nfc", "NFC mobile payments", "Payments"),
  meta("has_valet_parking", "Valet parking", "Parking"),
  meta("url_instagram", "Instagram", "Social", "URL"),
  meta("url_facebook", "Facebook", "Social", "URL"),
  meta("url_tiktok", "TikTok", "Social", "URL"),
  meta("url_whatsapp", "WhatsApp", "Social", "URL"),
];

const FOOD: readonly DemoAttributeMetadata[] = [
  meta("url_menu", "Menu link", "Links", "URL"),
  meta("has_seating_outdoors", "Outdoor seating", "Amenities"),
  meta("has_takeout", "Takeaway", "Service options"),
  meta("has_delivery", "Delivery", "Service options"),
  meta("serves_vegetarian", "Vegetarian options", "Offerings"),
];

const BY_CATEGORY: Record<string, readonly DemoAttributeMetadata[]> = {
  "gcid:night_club": [
    ...COMMON,
    meta("url_menu", "Menu link", "Links", "URL"),
    meta("serves_cocktails", "Cocktails", "Offerings"),
    meta("has_live_performances", "Live performances", "Highlights"),
    meta("accepts_reservations", "Accepts reservations", "Planning"),
  ],
  "gcid:restaurant": [
    ...COMMON,
    ...FOOD,
    meta("serves_dinner", "Dinner", "Dining options"),
    meta("serves_lunch", "Lunch", "Dining options"),
    meta("accepts_reservations", "Accepts reservations", "Planning"),
  ],
  "gcid:cafe": [
    ...COMMON,
    ...FOOD,
    meta("serves_breakfast", "Breakfast", "Dining options"),
    meta("serves_coffee", "Coffee", "Offerings"),
  ],
  "gcid:beauty_salon": [
    ...COMMON,
    meta("url_appointment", "Appointment link", "Links", "URL"),
    meta("accepts_reservations", "Appointments recommended", "Planning"),
  ],
  "gcid:gym": [
    ...COMMON,
    meta("has_lockers", "Lockers", "Amenities"),
    meta("has_showers", "Showers", "Amenities"),
  ],
};

/** "categories/gcid:night_club" or "gcid:night_club" -> its demo catalogue. */
export function demoAttributeMetadata(
  categoryName: string,
): readonly DemoAttributeMetadata[] {
  return BY_CATEGORY[categoryName.replace(/^categories\//, "")] ?? COMMON;
}
