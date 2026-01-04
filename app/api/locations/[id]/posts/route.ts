import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { posts, locations } from "@/lib/db/schema";
import { eq, desc, count, and, type SQL } from "drizzle-orm";
import { z } from "zod";
import { inngest } from "@/lib/inngest/client";
import { createClient } from "@/lib/supabase/server";

// ============================================================================
// Validation Schemas
// ============================================================================

const CreatePostSchema = z.object({
  summary: z.string().min(1, "Post content is required").max(1500, "Post content too long"),
  topicType: z.enum(["STANDARD", "EVENT", "OFFER", "ALERT"]),
  
  callToAction: z.object({
    actionType: z.enum(["BOOK", "ORDER", "SHOP", "LEARN_MORE", "SIGN_UP", "CALL"]),
    url: z.string().url().optional(),
  }).optional(),
  
  event: z.object({
    title: z.string(),
    schedule: z.object({
      startDate: z.string(),
      startTime: z.string().optional(),
      endDate: z.string().optional(),
      endTime: z.string().optional(),
    }),
  }).optional(),
  
  offer: z.object({
    couponCode: z.string().optional(),
    redeemOnlineUrl: z.string().url().optional(),
    termsConditions: z.string().optional(),
  }).optional(),

  mediaUrls: z.array(z.string().url()).optional(),
  scheduledAt: z.string().datetime().optional(),
});

// ============================================================================
// GET - Fetch all posts for a location
// ============================================================================

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;
    const { searchParams } = new URL(req.url);

    // 1. Parse pagination params (defaults: page 1, 20 items)
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20")));
    const offset = (page - 1) * limit;

    // 2. Parse filter params
    const typeFilter = searchParams.get("type"); // STANDARD, EVENT, OFFER, ALERT
    const stateFilter = searchParams.get("state"); // LIVE, SCHEDULED, EXPIRED, REJECTED

    // Verify auth
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 3. Build filter conditions
    const conditions: SQL[] = [eq(posts.locationId, locationId)];

    if (typeFilter && ["STANDARD", "EVENT", "OFFER", "ALERT"].includes(typeFilter)) {
      conditions.push(eq(posts.topicType, typeFilter as "STANDARD" | "EVENT" | "OFFER" | "ALERT"));
    }

    if (stateFilter && ["LIVE", "SCHEDULED", "EXPIRED", "REJECTED"].includes(stateFilter)) {
      conditions.push(eq(posts.state, stateFilter as "LIVE" | "SCHEDULED" | "EXPIRED" | "REJECTED"));
    }

    const whereClause = conditions.length === 1 ? conditions[0] : and(...conditions);

    // 4. Get total count (all posts for this location - for stats)
    const [{ allPostsCount }] = await db
      .select({ allPostsCount: count() })
      .from(posts)
      .where(eq(posts.locationId, locationId));

    // 5. Get filtered count (for pagination)
    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(posts)
      .where(whereClause);

    // 6. Fetch posts with pagination and filters
    const locationPosts = await db.query.posts.findMany({
      where: whereClause,
      orderBy: [desc(posts.createdAt)],
      limit: limit,
      offset: offset,
    });

    // 7. Map to UI format
    const mappedPosts = locationPosts.map(post => ({
      id: post.id,
      googlePostId: post.googlePostId,
      topicType: post.topicType,
      summary: post.summary,
      callToAction: post.callToAction,
      event: post.event,
      offer: post.offer,
      mediaItems: post.mediaItems,
      state: post.state,
      searchUrl: post.searchUrl,
      createTime: post.createdAt?.toISOString() || new Date().toISOString(),
      updateTime: post.updatedAt?.toISOString() || new Date().toISOString(),
      scheduledAt: post.scheduledAt?.toISOString() || null,
      viewCount: post.viewCount || 0,
      clickCount: post.clickCount || 0,
    }));

    // 8. Get stats (from ALL posts, not filtered)
    const allPosts = await db.query.posts.findMany({
      where: eq(posts.locationId, locationId),
      columns: {
        state: true,
        viewCount: true,
      },
    });

    const liveCount = allPosts.filter(p => p.state === "LIVE").length;
    const scheduledCount = allPosts.filter(p => p.state === "SCHEDULED").length;
    const totalViews = allPosts.reduce((acc, p) => acc + (p.viewCount || 0), 0);

    // 9. Determine if there are more pages
    const hasMore = offset + locationPosts.length < filteredCount;
    const totalPages = Math.ceil(filteredCount / limit);

    return NextResponse.json({
      posts: mappedPosts,
      totalCount: allPostsCount,      // Total posts (unfiltered)
      filteredCount,                   // Posts matching current filter
      page,
      pageSize: limit,
      totalPages,
      hasMore,
      stats: {
        live: liveCount,
        scheduled: scheduledCount,
        totalViews,
      }
    });

  } catch (error) {
    console.error("GET Posts Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch posts" },
      { status: 500 }
    );
  }
}

// ============================================================================
// POST - Create a new post
// ============================================================================

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;

    // Verify auth
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify location exists and user has access
    const location = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: {
        account: true,
      },
    });

    if (!location) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    // Parse and validate request body
    const body = await req.json();
    const validatedData = CreatePostSchema.parse(body);

    // Determine initial state
    const initialState = validatedData.scheduledAt ? "SCHEDULED" : "PROCESSING";

    // Create the post
    const [newPost] = await db.insert(posts).values({
      locationId,
      summary: validatedData.summary,
      topicType: validatedData.topicType,
      callToAction: validatedData.callToAction || null,
      event: validatedData.event || null,
      offer: validatedData.offer || null,
      mediaItems: validatedData.mediaUrls?.map(url => ({
        googleUrl: url,
        mediaFormat: "PHOTO"
      })) || [],
      state: initialState,
      scheduledAt: validatedData.scheduledAt ? new Date(validatedData.scheduledAt) : null,
    }).returning();

    // Trigger Inngest for immediate publishing
    if (initialState === "PROCESSING") {
      await inngest.send({
        name: "resource/post.publish",
        data: {
          postId: newPost.id,
          locationId: locationId,
        },
      });
    }

    // For scheduled posts, trigger a delayed event
    if (initialState === "SCHEDULED" && validatedData.scheduledAt) {
      await inngest.send({
        name: "resource/post.scheduled",
        data: {
          postId: newPost.id,
          locationId: locationId,
          scheduledAt: validatedData.scheduledAt,
        },
      });
    }

    return NextResponse.json(newPost, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.issues },
        { status: 400 }
      );
    }
    
    console.error("POST Create Error:", error);
    return NextResponse.json(
      { error: "Failed to create post" },
      { status: 500 }
    );
  }
}
