// app/actions/knowledge-base.ts
"use server";

import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createSafeAction } from "@/lib/safe-action";
import {
  knowledgeBase,
  businessDna,
  locations,
  googleAccounts,
} from "@/lib/db/schema";
import { inngest } from "@/lib/inngest/client";
import { logError } from "@/lib/logger";

// ==================== SCHEMAS ====================

const getKnowledgeBaseSchema = z.object({
  dnaId: z.string().uuid("Invalid DNA ID"),
});

const addKnowledgeEntrySchema = z.object({
  dnaId: z.string().uuid("Invalid DNA ID"),
  question: z
    .string()
    .min(1, "Question is required")
    .max(500, "Question too long"),
  answer: z.string().min(1, "Answer is required").max(2000, "Answer too long"),
  category: z.string().optional(),
});

const updateKnowledgeEntrySchema = z.object({
  entryId: z.string().uuid("Invalid entry ID"),
  question: z
    .string()
    .min(1, "Question is required")
    .max(500, "Question too long"),
  answer: z.string().min(1, "Answer is required").max(2000, "Answer too long"),
  category: z.string().optional(),
});

const deleteKnowledgeEntrySchema = z.object({
  entryId: z.string().uuid("Invalid entry ID"),
});

// ==================== HELPER FUNCTIONS ====================

function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[?!.]+$/, "")
    .trim();
}

/**
 * Verify user owns a DNA through ownership chain:
 * user → googleAccounts → locations → businessDna
 */
async function verifyAccountOwnership(
  db: typeof import("@/lib/db").db,
  userId: string,
  dnaId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({ locationId: businessDna.locationId })
    .from(businessDna)
    .innerJoin(locations, eq(businessDna.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(and(eq(businessDna.id, dnaId), eq(googleAccounts.profileId, userId)))
    .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}

/**
 * Verify user owns a knowledge base entry through ownership chain:
 * user → googleAccounts → locations → businessDna → knowledgeBase
 */
async function verifyKnowledgeEntryOwnership(
  db: typeof import("@/lib/db").db,
  userId: string,
  entryId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({ locationId: businessDna.locationId })
    .from(knowledgeBase)
    .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
    .innerJoin(locations, eq(businessDna.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(knowledgeBase.id, entryId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}

/**
 * Verify user owns a location through ownership chain:
 * user → googleAccounts → locations
 */
async function verifyLocationOwnership(
  db: typeof import("@/lib/db").db,
  userId: string,
  locationId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({ locationId: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}

// ==================== ACTIONS ====================

/**
 * Get all knowledge base entries for a DNA
 */
export const getKnowledgeBase = createSafeAction(
  getKnowledgeBaseSchema,
  async (input, ctx) => {
    const { dnaId } = input;
    const { user, db } = ctx;

    try {
      // Verify ownership
      const { isOwner } = await verifyAccountOwnership(db, user.id, dnaId);

      if (!isOwner) {
        throw new Error("Unauthorized: You don't have access to this DNA");
      }

      // Fetch all entries
      const entries = await db
        .select({
          id: knowledgeBase.id,
          question: knowledgeBase.question,
          answer: knowledgeBase.answer,
          category: knowledgeBase.category,
          usageCount: knowledgeBase.usageCount,
          confidenceScore: knowledgeBase.confidenceScore,
          createdAt: knowledgeBase.createdAt,
          updatedAt: knowledgeBase.updatedAt,
        })
        .from(knowledgeBase)
        .where(eq(knowledgeBase.dnaId, dnaId))
        .orderBy(knowledgeBase.createdAt);

      return {
        entries,
        total: entries.length,
      };
    } catch (error) {
      logError("❌ [Get Knowledge Base] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        dnaId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

/**
 * Add a new knowledge base entry
 */
export const addKnowledgeEntry = createSafeAction(
  addKnowledgeEntrySchema,
  async (input, ctx) => {
    const { dnaId, question, answer, category } = input;
    const { user, db } = ctx;

    try {
      // Verify ownership
      const { isOwner } = await verifyAccountOwnership(db, user.id, dnaId);

      if (!isOwner) {
        throw new Error("Unauthorized: You don't have access to this DNA");
      }

      // Insert new entry
      const [newEntry] = await db
        .insert(knowledgeBase)
        .values({
          dnaId,
          question,
          answer,
          category: (category ?? "").trim() !== "" ? category : null,
          usageCount: 0,
          confidenceScore: 1.0,
          source: "manual",
        })
        .returning({
          id: knowledgeBase.id,
          question: knowledgeBase.question,
          answer: knowledgeBase.answer,
          category: knowledgeBase.category,
        });

      // Get location ID for revalidation
      const dnaData = await db
        .select({ locationId: businessDna.locationId })
        .from(businessDna)
        .where(eq(businessDna.id, dnaId))
        .limit(1);

      if (dnaData.length > 0) {
        revalidatePath(`/dashboard/locations/${dnaData[0].locationId}`);
        revalidatePath(
          `/dashboard/locations/${dnaData[0].locationId}/settings`,
        );
      }

      return {
        entry: newEntry,
        message: "Knowledge entry added successfully",
      };
    } catch (error) {
      logError("❌ [Add Knowledge Entry] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        dnaId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

/**
 * Update an existing knowledge base entry
 */
export const updateKnowledgeEntry = createSafeAction(
  updateKnowledgeEntrySchema,
  async (input, ctx) => {
    const { entryId, question, answer, category } = input;
    const { user, db } = ctx;

    try {
      // Verify ownership
      const { isOwner } = await verifyKnowledgeEntryOwnership(
        db,
        user.id,
        entryId,
      );

      if (!isOwner) {
        throw new Error("Unauthorized: You don't have access to this entry");
      }

      // Update entry
      const [updatedEntry] = await db
        .update(knowledgeBase)
        .set({
          question,
          answer,
          category: (category ?? "").trim() !== "" ? category : null,
          source: "manual",
          updatedAt: new Date(),
        })
        .where(eq(knowledgeBase.id, entryId))
        .returning({
          id: knowledgeBase.id,
          question: knowledgeBase.question,
          answer: knowledgeBase.answer,
          category: knowledgeBase.category,
        });

      // Get location ID for revalidation
      const entryData = await db
        .select({ locationId: businessDna.locationId })
        .from(knowledgeBase)
        .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
        .where(eq(knowledgeBase.id, entryId))
        .limit(1);

      if (entryData.length > 0) {
        revalidatePath(`/dashboard/locations/${entryData[0].locationId}`);
        revalidatePath(
          `/dashboard/locations/${entryData[0].locationId}/settings`,
        );
      }

      return {
        entry: updatedEntry,
        message: "Knowledge entry updated successfully",
      };
    } catch (error) {
      logError("❌ [Update Knowledge Entry] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        entryId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

/**
 * Delete a knowledge base entry
 */
export const deleteKnowledgeEntry = createSafeAction(
  deleteKnowledgeEntrySchema,
  async (input, ctx) => {
    const { entryId } = input;
    const { user, db } = ctx;

    try {
      // Verify ownership
      const { isOwner } = await verifyKnowledgeEntryOwnership(
        db,
        user.id,
        entryId,
      );

      if (!isOwner) {
        throw new Error("Unauthorized: You don't have access to this entry");
      }

      // Get location ID before deletion for revalidation
      const entryData = await db
        .select({ locationId: businessDna.locationId })
        .from(knowledgeBase)
        .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
        .where(eq(knowledgeBase.id, entryId))
        .limit(1);

      // Delete entry
      await db.delete(knowledgeBase).where(eq(knowledgeBase.id, entryId));

      if (entryData.length > 0) {
        revalidatePath(`/dashboard/locations/${entryData[0].locationId}`);
        revalidatePath(
          `/dashboard/locations/${entryData[0].locationId}/settings`,
        );
      }

      return {
        message: "Knowledge entry deleted successfully",
      };
    } catch (error) {
      logError("❌ [Delete Knowledge Entry] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        entryId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

// ==================== AUTO-GENERATE FAQ ====================

/**
 * FAQ Templates by Business Category
 */
const FAQ_TEMPLATES: Record<
  string,
  Array<{ question: string; answer: string; category: string }>
> = {
  restaurant: [
    // Basic Info
    {
      question: "What are your opening hours?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "hours",
    },
    {
      question: "Where are you located?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your address?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your phone number?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "How can I contact you?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "Do you have a website?",
      answer: "[AUTO-FILL FROM WEBSITE]",
      category: "contact",
    },
    {
      question: "What type of business are you?",
      answer: "[AUTO-FILL FROM CATEGORY]",
      category: "services",
    },
    // Services
    {
      question: "Do you offer delivery?",
      answer:
        "Yes, we offer delivery. You can order through our website or delivery apps.",
      category: "services",
    },
    {
      question: "Do you offer takeaway?",
      answer: "Yes, takeaway orders are available.",
      category: "services",
    },
    {
      question: "Can I make a reservation?",
      answer:
        "Yes, you can make a reservation by calling us or visiting our website.",
      category: "booking",
    },
    {
      question: "Do you cater for events?",
      answer:
        "Yes, we offer catering services for events. Please contact us for details.",
      category: "services",
    },
    {
      question: "Do you have private dining?",
      answer: "Please contact us to inquire about private dining options.",
      category: "services",
    },
    // Menu
    {
      question: "Do you have vegetarian options?",
      answer:
        "Yes, we offer vegetarian dishes. Please check our menu or ask our staff.",
      category: "menu",
    },
    {
      question: "Do you have vegan options?",
      answer: "Yes, we have vegan-friendly options available.",
      category: "menu",
    },
    {
      question: "Do you have halal food?",
      answer: "Please contact us to confirm halal options.",
      category: "menu",
    },
    {
      question: "Do you have kids menu?",
      answer: "Yes, we have a special menu for children.",
      category: "menu",
    },
    {
      question: "Do you have gluten-free options?",
      answer:
        "Yes, we offer gluten-free options. Please inform our staff about any allergies.",
      category: "menu",
    },
    // Facilities
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    {
      question: "Do you have WiFi?",
      answer: "Yes, we offer free WiFi for our guests.",
      category: "facilities",
    },
    {
      question: "Do you have outdoor seating?",
      answer: "Please contact us to check outdoor seating availability.",
      category: "facilities",
    },
    {
      question: "Is the restaurant wheelchair accessible?",
      answer: "Yes, our restaurant is wheelchair accessible.",
      category: "facilities",
    },
    // Payment
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and digital payments.",
      category: "payment",
    },
    {
      question: "Do you accept credit cards?",
      answer: "Yes, we accept all major credit cards.",
      category: "payment",
    },
  ],
  hotel: [
    // Basic Info
    {
      question: "What are your opening hours?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "hours",
    },
    {
      question: "Where are you located?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your address?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your phone number?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "How can I contact you?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "Do you have a website?",
      answer: "[AUTO-FILL FROM WEBSITE]",
      category: "contact",
    },
    {
      question: "What type of business are you?",
      answer: "[AUTO-FILL FROM CATEGORY]",
      category: "services",
    },
    // Booking
    {
      question: "What are your check-in and check-out times?",
      answer: "Check-in is at 3:00 PM and check-out is at 12:00 PM.",
      category: "booking",
    },
    {
      question: "Can I do early check-in?",
      answer:
        "Early check-in is subject to availability. Please contact us in advance.",
      category: "booking",
    },
    {
      question: "Can I do late check-out?",
      answer:
        "Late check-out is subject to availability and may incur additional charges.",
      category: "booking",
    },
    {
      question: "What is your cancellation policy?",
      answer:
        "Please refer to your booking confirmation for cancellation terms.",
      category: "policies",
    },
    {
      question: "How do I make a reservation?",
      answer:
        "You can book through our website, booking platforms, or by calling us.",
      category: "booking",
    },
    // Amenities
    {
      question: "Do you have free WiFi?",
      answer: "Yes, we offer complimentary WiFi for all guests.",
      category: "amenities",
    },
    {
      question: "Is breakfast included?",
      answer:
        "Breakfast options vary by room type. Please check your booking details.",
      category: "amenities",
    },
    {
      question: "Do you have a swimming pool?",
      answer: "Please contact us for information about our pool facilities.",
      category: "amenities",
    },
    {
      question: "Do you have a gym?",
      answer: "Yes, we have a fitness center available for guests.",
      category: "amenities",
    },
    {
      question: "Do you have a spa?",
      answer: "Please contact us for information about spa services.",
      category: "amenities",
    },
    {
      question: "Do you have room service?",
      answer: "Yes, room service is available.",
      category: "amenities",
    },
    // Facilities
    {
      question: "Do you have parking?",
      answer: "Yes, we offer parking facilities. Please contact us for rates.",
      category: "facilities",
    },
    {
      question: "Do you have airport shuttle?",
      answer: "Please contact us to arrange airport transfers.",
      category: "facilities",
    },
    {
      question: "Is the hotel wheelchair accessible?",
      answer: "Yes, our hotel is wheelchair accessible.",
      category: "facilities",
    },
    // Policies
    {
      question: "Do you allow pets?",
      answer: "Please contact us to confirm our pet policy.",
      category: "policies",
    },
    {
      question: "Do you have smoking rooms?",
      answer:
        "Our hotel is smoke-free. Designated smoking areas are available.",
      category: "policies",
    },
    // Payment
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and bank transfers.",
      category: "payment",
    },
  ],
  salon: [
    // Basic Info
    {
      question: "What are your opening hours?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "hours",
    },
    {
      question: "Where are you located?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your address?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your phone number?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "How can I contact you?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "Do you have a website?",
      answer: "[AUTO-FILL FROM WEBSITE]",
      category: "contact",
    },
    {
      question: "What type of business are you?",
      answer: "[AUTO-FILL FROM CATEGORY]",
      category: "services",
    },
    // Booking
    {
      question: "Do I need an appointment?",
      answer: "We recommend booking an appointment to ensure availability.",
      category: "booking",
    },
    {
      question: "How do I book an appointment?",
      answer:
        "You can book by calling us, through our website, or via WhatsApp.",
      category: "booking",
    },
    {
      question: "Do you accept walk-ins?",
      answer: "Walk-ins are welcome based on availability.",
      category: "booking",
    },
    {
      question: "Can I cancel my appointment?",
      answer: "Yes, please inform us at least 24 hours in advance.",
      category: "booking",
    },
    // Services
    {
      question: "What services do you offer?",
      answer: "[AUTO-FILL FROM KEY SERVICES]",
      category: "services",
    },
    {
      question: "Do you do hair coloring?",
      answer: "Yes, we offer a full range of hair coloring services.",
      category: "services",
    },
    {
      question: "Do you do bridal makeup?",
      answer: "Yes, we offer bridal packages. Please book in advance.",
      category: "services",
    },
    {
      question: "Do you do men's haircuts?",
      answer: "Yes, we offer services for both men and women.",
      category: "services",
    },
    {
      question: "Do you do kids haircuts?",
      answer: "Yes, we welcome children.",
      category: "services",
    },
    {
      question: "Do you do nails?",
      answer: "Yes, we offer manicure and pedicure services.",
      category: "services",
    },
    // Pricing
    {
      question: "What are your prices?",
      answer: "Please contact us or visit our website for our price list.",
      category: "pricing",
    },
    // Facilities
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    // Payment
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and digital payments.",
      category: "payment",
    },
  ],
  gym: [
    // Basic Info
    {
      question: "What are your opening hours?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "hours",
    },
    {
      question: "Where are you located?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your address?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your phone number?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "How can I contact you?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "Do you have a website?",
      answer: "[AUTO-FILL FROM WEBSITE]",
      category: "contact",
    },
    {
      question: "What type of business are you?",
      answer: "[AUTO-FILL FROM CATEGORY]",
      category: "services",
    },
    // Membership
    {
      question: "What membership plans do you offer?",
      answer:
        "We offer daily, monthly, and annual memberships. Contact us for details.",
      category: "membership",
    },
    {
      question: "How much is the membership?",
      answer: "Please contact us for current membership rates.",
      category: "membership",
    },
    {
      question: "Can I get a free trial?",
      answer: "Yes, we offer trial sessions. Please contact us to book.",
      category: "membership",
    },
    {
      question: "Can I freeze my membership?",
      answer:
        "Yes, membership freeze options are available. Please contact us.",
      category: "membership",
    },
    {
      question: "How do I cancel my membership?",
      answer: "Please contact our reception for cancellation procedures.",
      category: "membership",
    },
    // Services
    {
      question: "Do you offer personal training?",
      answer: "Yes, we have certified personal trainers available.",
      category: "services",
    },
    {
      question: "Do you have group classes?",
      answer: "Yes, we offer various group fitness classes.",
      category: "services",
    },
    {
      question: "What facilities do you have?",
      answer: "[AUTO-FILL FROM KEY SERVICES]",
      category: "facilities",
    },
    {
      question: "Do you have a swimming pool?",
      answer: "Please contact us for information about our facilities.",
      category: "facilities",
    },
    {
      question: "Do you have locker rooms?",
      answer: "Yes, we have locker rooms with showers.",
      category: "facilities",
    },
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    // Policies
    {
      question: "Is there an age limit?",
      answer: "Members must be 16+ or accompanied by an adult.",
      category: "policies",
    },
    // Payment
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and bank transfers.",
      category: "payment",
    },
  ],
  clinic: [
    // Basic Info
    {
      question: "What are your opening hours?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "hours",
    },
    {
      question: "Where are you located?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your address?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your phone number?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "How can I contact you?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "Do you have a website?",
      answer: "[AUTO-FILL FROM WEBSITE]",
      category: "contact",
    },
    {
      question: "What type of business are you?",
      answer: "[AUTO-FILL FROM CATEGORY]",
      category: "services",
    },
    // Booking
    {
      question: "How do I book an appointment?",
      answer: "You can book by calling us or through our website.",
      category: "booking",
    },
    {
      question: "Can I walk in without appointment?",
      answer:
        "We recommend booking an appointment. Walk-ins are accepted based on availability.",
      category: "booking",
    },
    {
      question: "How do I cancel my appointment?",
      answer: "Please contact us at least 24 hours in advance to cancel.",
      category: "booking",
    },
    // Services
    {
      question: "What services do you offer?",
      answer: "[AUTO-FILL FROM KEY SERVICES]",
      category: "services",
    },
    {
      question: "Do you offer emergency services?",
      answer: "Please contact us directly for emergency inquiries.",
      category: "emergency",
    },
    {
      question: "Do you do home visits?",
      answer: "Please contact us to inquire about home visit services.",
      category: "services",
    },
    // Insurance
    {
      question: "Do you accept insurance?",
      answer:
        "We accept various insurance providers. Please contact us to verify.",
      category: "insurance",
    },
    {
      question: "Which insurance companies do you accept?",
      answer: "Please contact us with your insurance details for verification.",
      category: "insurance",
    },
    // Facilities
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    {
      question: "Is the clinic wheelchair accessible?",
      answer: "Yes, our clinic is wheelchair accessible.",
      category: "facilities",
    },
    // Payment
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, credit cards, and insurance.",
      category: "payment",
    },
  ],
  nightclub: [
    // Basic Info
    {
      question: "What are your opening hours?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "hours",
    },
    {
      question: "Where are you located?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your address?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your phone number?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "How can I contact you?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "Do you have a website?",
      answer: "[AUTO-FILL FROM WEBSITE]",
      category: "contact",
    },
    {
      question: "What type of business are you?",
      answer: "[AUTO-FILL FROM CATEGORY]",
      category: "services",
    },
    // Policies
    {
      question: "What is the dress code?",
      answer: "Smart casual attire is required. No sportswear or sandals.",
      category: "policies",
    },
    {
      question: "What is the age requirement?",
      answer: "Guests must be 21+ with valid ID.",
      category: "policies",
    },
    {
      question: "Do you have a guest list?",
      answer:
        "Yes, contact us or check our social media for guest list registration.",
      category: "policies",
    },
    // Booking
    {
      question: "Can I book a VIP table?",
      answer: "Yes, VIP table reservations are available. Please contact us.",
      category: "booking",
    },
    {
      question: "How do I make a reservation?",
      answer: "You can book via phone, WhatsApp, or through our website.",
      category: "booking",
    },
    {
      question: "Is there an entry fee?",
      answer:
        "Entry fees vary by night and events. Please check our social media.",
      category: "pricing",
    },
    // Services
    {
      question: "Do you have bottle service?",
      answer: "Yes, we offer premium bottle service for VIP tables.",
      category: "services",
    },
    {
      question: "What drinks do you serve?",
      answer:
        "We offer a full bar with premium spirits, cocktails, and beverages.",
      category: "services",
    },
    {
      question: "Do you serve food?",
      answer: "Please contact us for information about food options.",
      category: "services",
    },
    // Entertainment
    {
      question: "What music do you play?",
      answer:
        "We feature various genres including house, hip-hop, and Arabic music.",
      category: "entertainment",
    },
    {
      question: "Do you have live DJs?",
      answer: "Yes, we feature resident and guest DJs.",
      category: "entertainment",
    },
    {
      question: "Do you host events?",
      answer:
        "Yes, we host regular events and special parties. Check our social media.",
      category: "entertainment",
    },
    {
      question: "Can I book for a private event?",
      answer:
        "Yes, we offer venue hire for private events. Contact us for details.",
      category: "booking",
    },
    // Facilities
    {
      question: "Do you have parking?",
      answer: "Valet parking is available.",
      category: "facilities",
    },
    {
      question: "Do you have a smoking area?",
      answer: "Yes, we have designated smoking areas.",
      category: "facilities",
    },
    // Payment
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash and credit cards.",
      category: "payment",
    },
  ],
  default: [
    // Basic Info
    {
      question: "What are your opening hours?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "hours",
    },
    {
      question: "Where are you located?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your address?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "location",
    },
    {
      question: "What is your phone number?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "How can I contact you?",
      answer: "[AUTO-FILL FROM GOOGLE]",
      category: "contact",
    },
    {
      question: "Do you have a website?",
      answer: "[AUTO-FILL FROM WEBSITE]",
      category: "contact",
    },
    {
      question: "What type of business are you?",
      answer: "[AUTO-FILL FROM CATEGORY]",
      category: "services",
    },
    // Services
    {
      question: "What services do you offer?",
      answer: "[AUTO-FILL FROM KEY SERVICES]",
      category: "services",
    },
    // Facilities
    {
      question: "Do you have parking?",
      answer: "Please contact us for parking information.",
      category: "facilities",
    },
    {
      question: "Is your location wheelchair accessible?",
      answer: "Please contact us for accessibility information.",
      category: "facilities",
    },
    // Payment
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash and credit cards.",
      category: "payment",
    },
    // Booking
    {
      question: "How do I make a booking?",
      answer: "You can contact us by phone or through our website.",
      category: "booking",
    },
  ],
};

/**
 * Format hours from Google Business Profile format
 */
function formatHours(regularHours: unknown): string {
  if (
    regularHours === undefined ||
    regularHours === null ||
    typeof regularHours !== "object"
  ) {
    return "Please contact us for our opening hours.";
  }

  const hours = regularHours as { periods?: unknown[] };
  if (
    hours.periods === undefined ||
    hours.periods === null ||
    Array.isArray(hours.periods) !== true
  ) {
    return "Please contact us for our opening hours.";
  }

  const dayNames = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];

  // Helper to format time from various formats
  const formatTime = (time: unknown): string => {
    if (time === undefined || time === null) return "";
    // If it's a string like "0900"
    if (typeof time === "string") {
      return `${time.slice(0, 2)}:${time.slice(2)}`;
    }
    // If it's an object like { hours: 9, minutes: 0 }
    if (typeof time === "object" && time !== null) {
      const t = time as { hours?: number; minutes?: number };
      const h = String(t.hours ?? 0).padStart(2, "0");
      const m = String(t.minutes ?? 0).padStart(2, "0");
      return `${h}:${m}`;
    }
    return "";
  };

  try {
    const formatted = hours.periods
      .map((period) => {
        const p = period as Record<string, unknown>;
        const dayIndex = dayNames.indexOf(
          String(p.openDay ?? "").toUpperCase(),
        );
        const day =
          dayIndex >= 0 ? dayNames[dayIndex] : String(p.openDay ?? "");
        const open = formatTime(p.openTime);
        const close = formatTime(p.closeTime);
        return `${day}: ${open} - ${close}`;
      })
      .join(", ");

    return (formatted ?? "").trim() !== ""
      ? formatted
      : "Please contact us for our opening hours.";
  } catch {
    return "Please contact us for our opening hours.";
  }
}

const autoGenerateFAQSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Auto-generate FAQ entries based on business type and Google data
 */
export const autoGenerateFAQ = createSafeAction(
  autoGenerateFAQSchema,
  async (input, ctx) => {
    const { locationId } = input;
    const { user, db } = ctx;

    // Verify ownership
    const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);

    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // Get location data
    const locationData = await db
      .select({
        id: locations.id,
        name: locations.locationName,
        address: locations.address,
        phone: locations.phone,
        website: locations.websiteUrl,
        hours: locations.regularHours,
        category: locations.primaryCategory,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (locationData.length === 0) {
      throw new Error("Location not found");
    }

    const location = locationData[0];

    // Get or create Business DNA
    let dna = await db
      .select({
        id: businessDna.id,
        businessType: businessDna.businessType,
        keyServices: businessDna.keyServices,
      })
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    if (dna.length === 0) {
      // Create basic DNA first
      const [newDna] = await db
        .insert(businessDna)
        .values({
          locationId,
          businessType:
            (location.category ?? "").trim() !== ""
              ? (location.category ?? "business")
              : "business",
          voiceTone: "friendly",
          languageStyle: "modern",
          useEmojis: true,
        })
        .returning({
          id: businessDna.id,
          businessType: businessDna.businessType,
          keyServices: businessDna.keyServices,
        });
      dna = [newDna];
    }

    const dnaRecord = dna[0];
    const businessType =
      ((dnaRecord.businessType ?? "").trim() !== ""
        ? dnaRecord.businessType
        : (location.category ?? "").trim() !== ""
          ? location.category
          : "default"
      )?.toLowerCase() ?? "default";

    // Find matching template
    let templateKey = "default";
    for (const key of Object.keys(FAQ_TEMPLATES)) {
      if (businessType.includes(key) || key.includes(businessType)) {
        templateKey = key;
        break;
      }
    }

    const templates =
      FAQ_TEMPLATES[templateKey as keyof typeof FAQ_TEMPLATES] ??
      FAQ_TEMPLATES.default;

    // Prepare actual values from Google data
    const hoursAnswer = formatHours(location.hours);

    // Format address from jsonb to string
    const formatAddress = (addr: unknown): string => {
      if (addr === undefined || addr === null)
        return "Please contact us for our address.";
      if (typeof addr === "string") return addr;
      if (typeof addr === "object" && addr !== null) {
        const a = addr as Record<string, unknown>;
        const parts: string[] = [];
        if (Array.isArray(a.addressLines)) {
          parts.push(...a.addressLines.map(String));
        }
        if (a.locality !== undefined && a.locality !== null)
          parts.push(String(a.locality));
        if (a.administrativeArea !== undefined && a.administrativeArea !== null)
          parts.push(String(a.administrativeArea));
        if (a.postalCode !== undefined && a.postalCode !== null)
          parts.push(String(a.postalCode));
        if (a.regionCode !== undefined && a.regionCode !== null)
          parts.push(String(a.regionCode));
        return parts.length > 0
          ? parts.join(", ")
          : "Please contact us for our address.";
      }
      return "Please contact us for our address.";
    };

    const addressAnswer = formatAddress(location.address);
    const phoneAnswer =
      (location.phone ?? "").trim() !== ""
        ? (location.phone ??
          "Please visit our website for contact information.")
        : "Please visit our website for contact information.";
    const websiteAnswer =
      (location.website ?? "").trim() !== ""
        ? `Yes, visit us at ${location.website}`
        : "Please contact us for our website information.";
    const categoryAnswer =
      (location.category ?? "").trim() !== ""
        ? `We are a ${location.category}.`
        : `We are a ${(dnaRecord.businessType ?? "").trim() !== "" ? dnaRecord.businessType : "business"}.`;
    const servicesAnswer =
      (dnaRecord.keyServices as string[])?.length > 0
        ? `We offer: ${(dnaRecord.keyServices as string[]).join(", ")}.`
        : "Please contact us for information about our services.";

    // Check existing entries to avoid duplicates
    const existingEntries = await db
      .select({ question: knowledgeBase.question })
      .from(knowledgeBase)
      .where(eq(knowledgeBase.dnaId, dnaRecord.id));

    const existingQuestions = new Set(
      existingEntries.map((e) => normalizeQuestion(e.question)),
    );

    // Generate entries
    const entriesToAdd: Array<{
      dnaId: string;
      question: string;
      answer: string;
      category: string;
    }> = [];

    for (const template of templates) {
      // Skip if already exists
      if (existingQuestions.has(normalizeQuestion(template.question))) {
        continue;
      }

      let answer = template.answer;

      // Replace auto-fill placeholders
      if (answer === "[AUTO-FILL FROM GOOGLE]") {
        if (template.question.toLowerCase().includes("hour")) {
          answer = hoursAnswer;
        } else if (
          template.question.toLowerCase().includes("locat") ||
          template.question.toLowerCase().includes("address")
        ) {
          answer = addressAnswer;
        } else if (
          template.question.toLowerCase().includes("phone") ||
          template.question.toLowerCase().includes("contact")
        ) {
          answer = phoneAnswer;
        } else {
          answer = "Please contact us for more information.";
        }
      } else if (answer === "[AUTO-FILL FROM KEY SERVICES]") {
        answer = servicesAnswer;
      } else if (answer === "[AUTO-FILL FROM WEBSITE]") {
        answer = websiteAnswer;
      } else if (answer === "[AUTO-FILL FROM CATEGORY]") {
        answer = categoryAnswer;
      }

      entriesToAdd.push({
        dnaId: dnaRecord.id,
        question: template.question,
        answer,
        category: template.category,
      });
    }

    // Insert all new entries
    if (entriesToAdd.length > 0) {
      await db.insert(knowledgeBase).values(
        entriesToAdd.map((entry) => ({
          ...entry,
          usageCount: 0,
          confidenceScore: 0.9,
          source: "auto" as const,
        })),
      );
    }

    revalidatePath(`/dashboard/locations/${locationId}`);
    revalidatePath(`/dashboard/locations/${locationId}/settings`);

    return {
      dnaId: dnaRecord.id,
      added: entriesToAdd.length,
      skipped: templates.length - entriesToAdd.length,
      businessType: templateKey,
      message: `Generated ${entriesToAdd.length} FAQ entries`,
    };
  },
);

// ==================== REGENERATE KNOWLEDGE BASE ====================

const regenerateKnowledgeBaseSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  dnaId: z.string().uuid("Invalid DNA ID"),
});

/**
 * Regenerate Knowledge Base (Safe Action)
 *
 * Triggers KB regeneration for a location's Business DNA
 * Sends Inngest event with forceRegenerate: true
 */
export const regenerateKnowledgeBase = createSafeAction(
  regenerateKnowledgeBaseSchema,
  async (input, ctx) => {
    const { locationId, dnaId } = input;
    const { user, db } = ctx;

    try {
      // Verify ownership
      const { isOwner } = await verifyAccountOwnership(db, user.id, dnaId);

      if (!isOwner) {
        throw new Error("Unauthorized: You don't have access to this DNA");
      }

      // Get location data for Inngest event
      const ownership = await db
        .select({
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
        })
        .from(businessDna)
        .innerJoin(locations, eq(businessDna.locationId, locations.id))
        .where(
          and(
            eq(businessDna.id, dnaId),
            eq(businessDna.locationId, locationId),
          ),
        )
        .limit(1);

      if (ownership.length === 0) {
        throw new Error("Location data not found");
      }

      const { googleLocationId, accountId } = ownership[0];

      if (!googleLocationId || !accountId) {
        throw new Error(
          "Location data incomplete: missing googleLocationId or accountId",
        );
      }

      // Send Inngest event to trigger KB regeneration
      await inngest.send({
        name: "app/sync.location_kb",
        data: {
          locationId,
          dnaId,
          googleLocationId,
          accountId,
          forceRegenerate: true,
        },
      });

      return {
        success: true,
        message: "Knowledge Base regeneration started",
      };
    } catch (error) {
      logError("❌ [Regenerate Knowledge Base] Failed", {
        userId: user.id,
        locationId,
        dnaId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);
