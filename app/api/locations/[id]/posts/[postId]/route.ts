import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { inngest } from "@/lib/inngest/client";

// ============================================================================
// GET - Fetch a single post
// ============================================================================

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const { id: locationId, postId } = await params;

    // Verify auth
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const post = await db.query.posts.findFirst({
      where: and(
        eq(posts.id, postId),
        eq(posts.locationId, locationId)
      ),
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    return NextResponse.json(post);

  } catch (error) {
    console.error("GET Post Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch post" },
      { status: 500 }
    );
  }
}

// ============================================================================
// DELETE - Delete a post
// ============================================================================

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const { id: locationId, postId } = await params;

    // Verify auth
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find the post first
    const post = await db.query.posts.findFirst({
      where: and(
        eq(posts.id, postId),
        eq(posts.locationId, locationId)
      ),
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // If post is published on Google, trigger deletion there too
    if (post.googlePostId && post.state === "LIVE") {
      await inngest.send({
        name: "resource/post.delete",
        data: {
          postId: post.id,
          locationId: locationId,
          googlePostId: post.googlePostId,
        },
      });
    }

    // Delete from our database
    await db.delete(posts).where(eq(posts.id, postId));

    return NextResponse.json({ success: true, message: "Post deleted" });

  } catch (error) {
    console.error("DELETE Post Error:", error);
    return NextResponse.json(
      { error: "Failed to delete post" },
      { status: 500 }
    );
  }
}

// ============================================================================
// PATCH - Update a post
// ============================================================================

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const { id: locationId, postId } = await params;

    // Verify auth
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    // Find existing post
    const existingPost = await db.query.posts.findFirst({
      where: and(
        eq(posts.id, postId),
        eq(posts.locationId, locationId)
      ),
    });

    if (!existingPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Update the post
    const [updatedPost] = await db.update(posts)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId))
      .returning();

    return NextResponse.json(updatedPost);

  } catch (error) {
    console.error("PATCH Post Error:", error);
    return NextResponse.json(
      { error: "Failed to update post" },
      { status: 500 }
    );
  }
}
