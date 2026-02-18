"use server";

import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { profiles, googleAccounts, locations } from "@/lib/db/schema";
import { isOwnerEmail } from "@/lib/config/owner";
import { desc, like, or, eq, count, inArray, and } from "drizzle-orm";
import { listUsersSchema } from "./types";
import { z } from "zod";
import { logAdminActivity, formatActionDetails } from "@/lib/admin-logger";
import ExcelJS from "exceljs";

/**
 * List all users with pagination and search
 */
export const listUsers = createSafeAction(
  listUsersSchema,
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { page, limit, search } = input;
    const offset = (page - 1) * limit;

    // Build query with explicit fields selection
    let query = db
      .select({
        id: profiles.id,
        email: profiles.email,
        fullName: profiles.fullName,
        avatarUrl: profiles.avatarUrl,
        subscriptionTier: profiles.subscriptionTier,
        onboardingCompleted: profiles.onboardingCompleted,
        createdAt: profiles.createdAt,
        updatedAt: profiles.updatedAt,
        isSuspended: profiles.isSuspended,
        isDeleted: profiles.isDeleted,
        suspendedAt: profiles.suspendedAt,
        deletedAt: profiles.deletedAt,
      })
      .from(profiles);

    if ((search ?? "").trim() !== "") {
      query = query.where(
        or(
          like(profiles.email, `%${search}%`),
          like(profiles.fullName, `%${search}%`),
        ),
      ) as typeof query;
    }

    // Get users with pagination
    const users = await query
      .orderBy(desc(profiles.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    const totalResult = await db.select({ count: count() }).from(profiles);
    const total = totalResult[0]?.count ?? 0;

    // Get real counts for accounts and locations
    const usersWithCounts = await Promise.all(
      users.map(async (user) => {
        // Count Google accounts
        const accountsResult = await db
          .select({ count: count() })
          .from(googleAccounts)
          .where(eq(googleAccounts.profileId, user.id));
        const accountsCount = accountsResult[0]?.count ?? 0;

        // Count locations via accounts
        const userAccountIds = await db
          .select({ id: googleAccounts.id })
          .from(googleAccounts)
          .where(eq(googleAccounts.profileId, user.id));

        let locationsCount = 0;
        if (userAccountIds.length > 0) {
          const locationResult = await db
            .select({ count: count() })
            .from(locations)
            .where(
              inArray(
                locations.accountId,
                userAccountIds.map((a) => a.id),
              ),
            );
          locationsCount = locationResult[0]?.count ?? 0;
        }

        return {
          ...user,
          accountsCount,
          locationsCount,
        };
      }),
    );

    return {
      users: usersWithCounts,
      total,
      page,
      limit,
    };
  },
);

/**
 * Get user details by ID with stats
 */
export const getUserDetails = createSafeAction(
  z.object({ userId: z.string().uuid() }),
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { userId } = input;

    // Get user
    const targetUser = await db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
    });

    if (targetUser === undefined || targetUser === null) {
      throw new Error("User not found");
    }

    // Get user's accounts
    const accounts = await db.query.googleAccounts.findMany({
      where: eq(googleAccounts.profileId, userId),
    });

    // Get user's locations
    const accountIds = accounts.map((a) => a.id);
    const userLocations =
      accountIds.length > 0
        ? await db.query.locations.findMany({
            where: (locations, { inArray }) =>
              inArray(locations.accountId, accountIds),
          })
        : [];

    // Calculate stats
    const { reviews } = await import("@/lib/db/schema");
    const locationIds = userLocations.map((l) => l.id);

    // Get reviews count
    const reviewsCount =
      locationIds.length > 0
        ? await db
            .select({ count: count() })
            .from(reviews)
            .where(eq(reviews.locationId, locationIds[0]))
        : [{ count: 0 }];

    // Get AI responses count (reviews with replies)
    const aiResponsesCount =
      locationIds.length > 0
        ? await db
            .select({ count: count() })
            .from(reviews)
            .where(
              and(
                eq(reviews.locationId, locationIds[0]),
                eq(reviews.isReplied, true),
              ),
            )
        : [{ count: 0 }];

    const stats = {
      totalAccounts: accounts.length,
      totalLocations: userLocations.length,
      totalReviews: reviewsCount[0]?.count || 0,
      totalAiResponses: aiResponsesCount[0]?.count || 0,
    };

    return {
      user: targetUser,
      accounts,
      locations: userLocations,
      stats,
    };
  },
);

/**
 * Suspend user account
 */
export const suspendUser = createSafeAction(
  z.object({
    userId: z.string().uuid(),
    reason: z.string().min(10, "Reason must be at least 10 characters"),
    duration: z.number().optional(), // in days
  }),
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { userId, reason, duration } = input;

    // Don't allow suspending yourself
    if (userId === user.id) {
      throw new Error("Cannot suspend your own account");
    }

    // Get user to verify existence
    const targetUser = await db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
    });

    if (targetUser === undefined || targetUser === null) {
      throw new Error("User not found");
    }

    // Calculate suspension end date if duration provided
    const suspendedUntil =
      duration !== undefined &&
      duration !== null &&
      typeof duration === "number" &&
      duration > 0
        ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000)
        : null;

    // Update user with suspension status
    await db
      .update(profiles)
      .set({
        isSuspended: true,
        suspendedAt: new Date(),
        suspendedUntil,
        suspensionReason: reason,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, userId));

    // Log admin activity
    await logAdminActivity({
      adminId: user.id,
      adminEmail: user.email!,
      action: "user_suspended",
      resourceType: "user",
      resourceId: userId,
      details: formatActionDetails("user_suspended", {
        reason,
        duration,
        suspendedUntil: suspendedUntil?.toISOString(),
        targetEmail: targetUser.email,
      }),
    });

    return {
      message: `User suspended successfully${
        duration !== undefined && duration !== null && duration > 0
          ? ` for ${duration} days`
          : ""
      }`,
    };
  },
);

/**
 * Reactivate suspended user
 */
export const reactivateUser = createSafeAction(
  z.object({
    userId: z.string().uuid(),
  }),
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { userId } = input;

    // Get user to verify existence
    const targetUser = await db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
    });

    if (targetUser === undefined || targetUser === null) {
      throw new Error("User not found");
    }

    // Reactivate user
    await db
      .update(profiles)
      .set({
        isSuspended: false,
        suspendedAt: null,
        suspendedUntil: null,
        suspensionReason: null,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, userId));

    // TODO: Log admin activity
    await logAdminActivity({
      adminId: user.id,
      adminEmail: user.email!,
      action: "user_reactivated",
      resourceType: "user",
      resourceId: userId,
      details: {
        targetEmail: targetUser.email,
        previouslySuspended: targetUser.isSuspended,
      },
    });
    // TODO: Send notification email to user

    return {
      message: "User reactivated successfully",
    };
  },
);

/**
 * Delete user account (soft delete)
 */
export const deleteUser = createSafeAction(
  z.object({
    userId: z.string().uuid(),
    reason: z.string().min(10, "Reason must be at least 10 characters"),
    deleteData: z.boolean().default(false),
  }),
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { userId, reason, deleteData } = input;

    // Don't allow deleting yourself
    if (userId === user.id) {
      throw new Error("Cannot delete your own account");
    }

    // Get user to verify existence
    const targetUser = await db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
    });

    if (targetUser === undefined || targetUser === null) {
      throw new Error("User not found");
    }

    if (deleteData) {
      // Hard delete: Remove all associated data
      // Get user's accounts
      const userAccounts = await db.query.googleAccounts.findMany({
        where: eq(googleAccounts.profileId, userId),
      });

      const accountIds = userAccounts.map((a) => a.id);

      // Delete locations first (due to foreign key)
      if (accountIds.length > 0) {
        await db
          .delete(locations)
          .where(inArray(locations.accountId, accountIds));
      }

      // Delete google accounts
      await db
        .delete(googleAccounts)
        .where(eq(googleAccounts.profileId, userId));

      // Finally delete the user
      await db.delete(profiles).where(eq(profiles.id, userId));
    } else {
      // Soft delete: Mark as deleted
      await db
        .update(profiles)
        .set({
          isDeleted: true,
          deletedAt: new Date(),
          deletionReason: reason,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, userId));
    }

    // TODO: Log admin activity
    await logAdminActivity({
      adminId: user.id,
      adminEmail: user.email!,
      action: "user_deleted",
      resourceType: "user",
      resourceId: userId,
      details: formatActionDetails("user_deleted", {
        reason,
        deleteData,
        targetEmail: targetUser.email,
      }),
    });
    // TODO: Send notification email to user

    return {
      message: deleteData
        ? "User and all data permanently deleted"
        : "User account deleted (soft delete)",
    };
  },
);

/**
 * Bulk suspend multiple users
 */
export const bulkSuspendUsers = createSafeAction(
  z.object({
    userIds: z.array(z.string().uuid()).min(1),
    reason: z.string().min(10),
    duration: z.number().positive().optional(),
  }),
  async (input, ctx) => {
    const { user } = ctx;
    const { userIds, reason, duration } = input;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Prevent suspending self
    if (userIds.includes(user.id)) {
      throw new Error("Cannot suspend your own account");
    }

    const suspendedAt = new Date();
    const suspendedUntil =
      duration !== undefined &&
      duration !== null &&
      typeof duration === "number" &&
      duration > 0
        ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000)
        : null;

    // Suspend all users
    await db
      .update(profiles)
      .set({
        isSuspended: true,
        suspendedAt,
        suspendedUntil,
        suspensionReason: reason,
        updatedAt: new Date(),
      })
      .where(inArray(profiles.id, userIds));

    // TODO: Log admin activity for each user
    // TODO: Send notification emails

    return {
      message: `Successfully suspended ${userIds.length} user(s)`,
      count: userIds.length,
    };
  },
);

/**
 * Bulk delete multiple users
 */
export const bulkDeleteUsers = createSafeAction(
  z.object({
    userIds: z.array(z.string().uuid()).min(1),
    reason: z.string().min(10),
    deleteData: z.boolean().default(false),
  }),
  async (input, ctx) => {
    const { user } = ctx;
    const { userIds, reason, deleteData } = input;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Prevent deleting self
    if (userIds.includes(user.id)) {
      throw new Error("Cannot delete your own account");
    }

    if (deleteData) {
      // Hard delete: Remove all associated data for each user
      for (const userId of userIds) {
        // Get user's accounts
        const userAccounts = await db.query.googleAccounts.findMany({
          where: eq(googleAccounts.profileId, userId),
        });

        const accountIds = userAccounts.map((a) => a.id);

        // Delete locations first (due to foreign key)
        if (accountIds.length > 0) {
          await db
            .delete(locations)
            .where(inArray(locations.accountId, accountIds));
        }

        // Delete google accounts
        await db
          .delete(googleAccounts)
          .where(eq(googleAccounts.profileId, userId));

        // Finally delete the user
        await db.delete(profiles).where(eq(profiles.id, userId));
      }
    } else {
      // Soft delete: Mark as deleted
      const deletedAt = new Date();
      await db
        .update(profiles)
        .set({
          isDeleted: true,
          deletedAt,
          deletionReason: reason,
          updatedAt: new Date(),
        })
        .where(inArray(profiles.id, userIds));
    }

    // TODO: Log admin activity for each user
    // TODO: Send notification emails

    return {
      message: deleteData
        ? `Successfully deleted ${userIds.length} user(s) permanently`
        : `Successfully soft deleted ${userIds.length} user(s)`,
      count: userIds.length,
    };
  },
);

/**
 * Export users to CSV or Excel
 */
export const exportUsers = createSafeAction(
  z.object({
    format: z.enum(["csv", "xlsx"]),
    fields: z.array(z.string()).min(1),
    userIds: z.array(z.string().uuid()).optional(),
    search: z.string().optional(),
    status: z.enum(["active", "suspended", "deleted"]).optional(),
  }),
  async (input, ctx) => {
    const { user } = ctx;
    const { format, fields, userIds, search, status } = input;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Build query
    let query = db
      .select({
        id: profiles.id,
        email: profiles.email,
        fullName: profiles.fullName,
        subscriptionTier: profiles.subscriptionTier,
        onboardingCompleted: profiles.onboardingCompleted,
        createdAt: profiles.createdAt,
        updatedAt: profiles.updatedAt,
        isSuspended: profiles.isSuspended,
        suspendedAt: profiles.suspendedAt,
        suspensionReason: profiles.suspensionReason,
        isDeleted: profiles.isDeleted,
        deletedAt: profiles.deletedAt,
      })
      .from(profiles);

    // Apply filters
    if (userIds && userIds.length > 0) {
      query = query.where(inArray(profiles.id, userIds)) as typeof query;
    } else {
      // Apply search filter if no specific users
      if ((search ?? "").trim() !== "") {
        query = query.where(
          or(
            like(profiles.email, `%${search}%`),
            like(profiles.fullName, `%${search}%`),
          ),
        ) as typeof query;
      }

      // Apply status filter
      if (status === "suspended") {
        query = query.where(eq(profiles.isSuspended, true)) as typeof query;
      } else if (status === "deleted") {
        query = query.where(eq(profiles.isDeleted, true)) as typeof query;
      } else if (status === "active") {
        query = query.where(
          or(eq(profiles.isSuspended, false), eq(profiles.isDeleted, false)),
        ) as typeof query;
      }
    }

    // Fetch users
    const users = await query.orderBy(desc(profiles.createdAt));

    // Filter fields based on selection
    const filteredData = users.map((user) => {
      const filteredUser: Record<string, unknown> = {};
      fields.forEach((field) => {
        if (field in user) {
          const value = user[field as keyof typeof user];
          // Format dates for export
          if (value instanceof Date) {
            filteredUser[field] = value.toISOString();
          } else {
            filteredUser[field] = value;
          }
        }
      });
      return filteredUser;
    });

    // Generate Excel file on server if format is xlsx
    if (format === "xlsx" && filteredData.length > 0) {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Users");

      // Field label mapping
      const fieldLabels: Record<string, string> = {
        id: "User ID",
        email: "Email",
        fullName: "Full Name",
        subscriptionTier: "Subscription",
        onboardingCompleted: "Onboarding Status",
        createdAt: "Created Date",
        updatedAt: "Updated Date",
        isSuspended: "Suspended",
        suspendedAt: "Suspended Date",
        suspensionReason: "Suspension Reason",
        isDeleted: "Deleted",
        deletedAt: "Deleted Date",
      };

      // Set column headers
      const headers = fields.map((field) => fieldLabels[field] || field);
      worksheet.addRow(headers);

      // Style header row
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE0E0E0" },
      };

      // Add data rows
      filteredData.forEach((row) => {
        const rowData = fields.map((field) => {
          const value = row[field];
          return value ?? "";
        });
        worksheet.addRow(rowData);
      });

      // Auto-size columns with max width limit
      worksheet.columns.forEach((column) => {
        if (column?.header !== undefined && column?.header !== null) {
          let maxLength = 10;
          column.eachCell?.({ includeEmpty: false }, (cell) => {
            const columnLength =
              cell.value !== undefined && cell.value !== null
                ? String(cell.value).length
                : 10;
            if (columnLength > maxLength) {
              maxLength = Math.min(columnLength, 50); // Cap at 50
            }
          });
          if (column !== undefined && column !== null) {
            column.width = maxLength + 2;
          }
        }
      });

      // Generate buffer
      const buffer = await workbook.xlsx.writeBuffer();

      // Convert to base64 for transmission
      const base64 = Buffer.from(buffer).toString("base64");

      // TODO: Log admin activity

      return {
        data: filteredData,
        count: filteredData.length,
        format,
        excelBase64: base64,
      };
    }

    // TODO: Log admin activity

    return {
      data: filteredData,
      count: filteredData.length,
      format,
    };
  },
);
