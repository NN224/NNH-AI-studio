import { z } from "zod";

export const dayOfWeekEnum = z.enum([
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
]);
export type DayOfWeek = z.infer<typeof dayOfWeekEnum>;

const timePeriodSchema = z.object({
  hours: z.number().int().min(0).max(24).optional(),
  minutes: z.number().int().min(0).max(59).optional(),
});

const regularHoursPeriodSchema = z.object({
  openDay: dayOfWeekEnum,
  closeDay: dayOfWeekEnum,
  openTime: timePeriodSchema.optional(),
  closeTime: timePeriodSchema.optional(),
});

const dateSchema = z.object({
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
});

const specialHourPeriodSchema = z.object({
  startDate: dateSchema,
  endDate: dateSchema.optional(),
  isClosed: z.boolean().optional(),
  openTime: timePeriodSchema.optional(),
  closeTime: timePeriodSchema.optional(),
});

const categorySchema = z.object({
  displayName: z.string(),
  categoryId: z.string(),
});

const serviceAreaPlaceSchema = z.object({
  placeName: z.string(),
  placeId: z.string(),
});

const serviceAreaSchema = z
  .object({
    businessType: z.string().optional(),
    places: z
      .object({
        places: z.array(serviceAreaPlaceSchema),
      })
      .optional(),
    regionCode: z.string().optional(),
  })
  .nullable()
  .optional();

const websiteUrlSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "") return null;
    if (!/^https?:\/\//i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return trimmed;
  }
  return val;
}, z.string().url("Invalid website URL").nullable().optional());

export const profileChangesSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  phone: z.string().nullable().optional(),
  websiteUrl: websiteUrlSchema,
  primaryCategory: categorySchema.nullable().optional(),
  additionalCategories: z.array(categorySchema).max(9).nullable().optional(),
  regularHours: z
    .object({
      periods: z.array(regularHoursPeriodSchema),
    })
    .nullable()
    .optional(),
  specialHours: z.array(specialHourPeriodSchema).nullable().optional(),
  description: z.string().max(750, "Description must not exceed 750 characters").nullable().optional(),
  socialProfiles: z.record(z.string(), z.string().nullable()).nullable().optional(),
  serviceArea: serviceAreaSchema,
});

export type ProfileChanges = z.infer<typeof profileChangesSchema>;

export type ProfileSaveResult =
  | { status: "saved"; savedFields: string[] }
  | { status: "unchanged" }
  | { status: "reconnect" }
  | {
      status: "invalid";
      field: "phone" | "websiteUrl" | "description" | "regularHours" | "specialHours";
      reason: string;
    }
  | { status: "rejected"; googleMessage: string };
