import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// POST - Upload media (logo or cover)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ locationId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { locationId } = await params;
    
    // Get location
    const [location] = await db
      .select()
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!location) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    // Parse JSON body
    const body = await request.json();
    const { category, base64Data, mediaFormat = "PHOTO" } = body;

    // Validate category - map LOGO to PROFILE
    const apiCategory = category === "LOGO" ? "PROFILE" : category;
    if (!apiCategory || !["COVER", "PROFILE", "EXTERIOR", "INTERIOR", "PRODUCT", "ADDITIONAL"].includes(apiCategory)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    if (!base64Data) {
      return NextResponse.json({ error: "No image data provided" }, { status: 400 });
    }

    // Get Google access token
    const googleAccount = await db.query.accounts.findFirst({
      where: (accounts, { and, eq }) => and(
        eq(accounts.userId, session.user.id),
        eq(accounts.providerId, "google")
      ),
    });

    if (!googleAccount?.accessToken) {
      return NextResponse.json({ error: "Google account not connected" }, { status: 401 });
    }

    const accessToken = googleAccount.accessToken;
    const googleLocationName = location.googleLocationName;

    if (!googleLocationName) {
      return NextResponse.json({ error: "Location not synced with Google" }, { status: 400 });
    }

    // We need account ID - check if stored or get from API
    let accountId = location.googleAccountId;
    
    if (!accountId) {
      // Try to get accounts list
      const accountsResponse = await fetch(
        "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      
      if (accountsResponse.ok) {
        const accountsData = await accountsResponse.json();
        if (accountsData.accounts?.[0]?.name) {
          accountId = accountsData.accounts[0].name.replace("accounts/", "");
        }
      }
    }

    if (!accountId) {
      return NextResponse.json(
        { error: "Could not determine Google account ID" },
        { status: 400 }
      );
    }

    const googleLocationId = googleLocationName.replace("locations/", "");
    console.log("📸 Starting media upload:", { category: apiCategory, accountId, googleLocationId });

    // Step 1: Start upload to get resource name
    const startUploadUrl = `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${googleLocationId}/media:startUpload`;
    console.log("📤 Step 1 - startUpload URL:", startUploadUrl);
    
    const startUploadResponse = await fetch(startUploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!startUploadResponse.ok) {
      const errorText = await startUploadResponse.text();
      console.error("❌ Start upload failed:", startUploadResponse.status, errorText);
      return NextResponse.json(
        { error: "Failed to start upload", details: errorText },
        { status: startUploadResponse.status }
      );
    }

    const { resourceName } = await startUploadResponse.json();
    console.log("✅ Got resource name:", resourceName);

    // Step 2: Upload the bytes
    const imageBuffer = Buffer.from(base64Data, "base64");
    const uploadUrl = `https://mybusiness.googleapis.com/upload/v1/media/${resourceName}?upload_type=media`;
    console.log("📤 Step 2 - Uploading bytes to:", uploadUrl);
    
    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "image/jpeg", // Assuming JPEG, could detect from base64
      },
      body: imageBuffer,
    });

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error("❌ Upload bytes failed:", uploadResponse.status, errorText);
      return NextResponse.json(
        { error: "Failed to upload image", details: errorText },
        { status: uploadResponse.status }
      );
    }

    console.log("✅ Bytes uploaded successfully");

    // Step 3: Create the media item
    const createMediaUrl = `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${googleLocationId}/media`;
    console.log("📤 Step 3 - Creating media item at:", createMediaUrl);
    
    const createMediaResponse = await fetch(createMediaUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mediaFormat: mediaFormat,
        locationAssociation: {
          category: apiCategory,
        },
        dataRef: {
          resourceName: resourceName,
        },
      }),
    });

    if (!createMediaResponse.ok) {
      const errorText = await createMediaResponse.text();
      console.error("❌ Create media failed:", createMediaResponse.status, errorText);
      return NextResponse.json(
        { error: "Failed to create media", details: errorText },
        { status: createMediaResponse.status }
      );
    }

    const mediaItem = await createMediaResponse.json();
    console.log("✅ Media created successfully:", mediaItem.name);

    return NextResponse.json({
      success: true,
      message: `${category === "COVER" ? "Cover photo" : "Logo"} uploaded successfully`,
      mediaItem,
    });

  } catch (error) {
    console.error("❌ Media upload error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: String(error) },
      { status: 500 }
    );
  }
}
