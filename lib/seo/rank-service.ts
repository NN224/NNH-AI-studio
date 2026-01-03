// lib/seo/rank-service.ts
import { db } from "@/lib/db";
import { keywords, rankHistory } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// تأكد من وضع هذه في .env
const LOGIN = process.env.DATAFORSEO_LOGIN;
const PASSWORD = process.env.DATAFORSEO_PASSWORD;

/**
 * Get the base URL for webhook callbacks
 */
function getWebhookBaseUrl(): string {
  // Try NEXT_PUBLIC_APP_URL first, then VERCEL_URL, then default
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
    "https://nnh.ae";
  return baseUrl;
}

// Types for DataForSEO API
interface DataForSEOTask {
  id: string;
  status_code: number;
  status_message: string;
  time: string;
  cost: number;
  result_count: number;
  path: string[];
  data: {
    api: string;
    function: string;
    se: string;
    se_type: string;
    language_code: string;
    location_code: number;
    location_name: string;
    keyword: string;
    device: string;
    os: string;
  }[];
  result?: DataForSEOResult[];
}

interface DataForSEOResult {
  type: string;
  se_type: string;
  check_url: string;
  datetime: string;
  datetime_difference: number;
  items?: DataForSEOItem[];
}

interface DataForSEOItem {
  type: string;
  rank_group: number;
  rank_absolute: number;
  position: string;
  xpath: string;
  domain: string;
  title: string;
  url: string;
  breadcrumb?: string;
  website_name?: string;
  is_featured_snippet?: boolean;
  is_paid?: boolean;
  is_web_story?: boolean;
}

interface DataForSEOResponse {
  version: string;
  status_code: number;
  status_message: string;
  time: string;
  cost: number;
  tasks_count: number;
  tasks_error: number;
  tasks: DataForSEOTask[];
}

interface CheckRankResult {
  success: boolean;
  rank?: number | null;
  error?: string;
}

/**
 * Convert location name to DataForSEO location code
 * DataForSEO requires numeric location codes, not location names
 */
function getLocationCode(locationName: string): number {
  // Common location codes for DataForSEO
  // UAE: 2826, Dubai: 2826, Abu Dhabi: 2826
  // Saudi Arabia: 2824, Riyadh: 2824
  // Default to UAE (2826) if not found
  const locationMap: Record<string, number> = {
    "dubai": 2826,
    "abu dhabi": 2826,
    "sharjah": 2826,
    "ajman": 2826,
    "uae": 2826,
    "united arab emirates": 2826,
    "riyadh": 2824,
    "jeddah": 2824,
    "dammam": 2824,
    "saudi arabia": 2824,
    "kuwait": 2825,
    "qatar": 2827,
    "doha": 2827,
    "bahrain": 2828,
    "oman": 2829,
    "muscat": 2829,
  };

  const normalized = locationName.toLowerCase().trim();
  
  // Check for exact matches first
  if (locationMap[normalized]) {
    return locationMap[normalized];
  }

  // Check for partial matches (e.g., "Dubai, UAE" -> "dubai")
  for (const [key, code] of Object.entries(locationMap)) {
    if (normalized.includes(key) || key.includes(normalized.split(",")[0]?.trim() || "")) {
      return code;
    }
  }

  // Default to UAE (2826)
  return 2826;
}

/**
 * دالة تقوم بإنشاء مهمة غير متزامنة للتحقق من الترتيب عبر DataForSEO
 * تستخدم Standard endpoint مع webhook callback بدلاً من Live endpoint لتجنب timeout
 * 
 * @param keywordId - ID الكلمة المفتاحية من قاعدة البيانات
 * @param locationName - اسم الموقع الجغرافي (مثال: "Dubai, United Arab Emirates")
 * @param targetDomain - الدومين المستهدف للبحث (مثال: "example.com" أو "www.example.com")
 * @returns Promise<CheckRankResult> - Returns success with task_id saved to DB
 */
export async function checkKeywordRank(
  keywordId: string,
  locationName: string,
  targetDomain: string
): Promise<CheckRankResult> {
  const startTime = Date.now();

  // Log start (using console.warn for structured logging in production)
  console.warn("\n🔍 [Rank Check] Starting (Async)", {
    timestamp: new Date().toISOString(),
    keywordId,
    locationName,
    targetDomain,
  });

  // Validate environment variables
  if (!LOGIN || !PASSWORD) {
    const error = "DataForSEO credentials not configured. Please set DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD in .env";
    console.error("❌ [Rank Check] Configuration Error", { error });
    return { success: false, error };
  }

  try {
    // 1. جلب الكلمة من قاعدة البيانات
    const keywordData = await db.query.keywords.findFirst({
      where: eq(keywords.id, keywordId),
    });

    if (!keywordData) {
      const error = "Keyword not found";
      console.error("❌ [Rank Check] Keyword Not Found", { keywordId });
      return { success: false, error };
    }

    // 2. تجهيز الطلب لـ DataForSEO (Standard endpoint)
    // Convert location name to location code (DataForSEO requires numeric codes)
    const locationCode = getLocationCode(locationName);
    const pingbackUrl = `${getWebhookBaseUrl()}/api/webhooks/dataforseo`;
    
    const postData = [
      {
        language_code: "en",
        location_code: locationCode,
        keyword: keywordData.term,
        depth: 100, // جلب أول 100 نتيجة
        device: "desktop",
        os: "windows",
        pingback_url: pingbackUrl, // Webhook URL for async callback
      },
    ];

    // 3. الاتصال بالـ API (Standard endpoint - returns task_id immediately)
    const response = await fetch(
      "https://api.dataforseo.com/v3/serp/google/organic/task_post",
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " + Buffer.from(`${LOGIN}:${PASSWORD}`).toString("base64"),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(postData),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      const error = `DataForSEO API Error: ${response.status} - ${errorText}`;
      console.error("❌ [Rank Check] API Error", {
        status: response.status,
        error: errorText,
      });
      return { success: false, error };
    }

    const data = (await response.json()) as DataForSEOResponse;

    // Check for API-level errors
    if (data.status_code !== 20000 || data.tasks_error > 0) {
      const task = data.tasks?.[0];
      const errorMessage = task?.status_message || data.status_message || "Unknown error from DataForSEO";
      const error = `DataForSEO Error: ${errorMessage} (Code: ${task?.status_code || data.status_code})`;
      console.error("❌ [Rank Check] API Error", {
        status_code: data.status_code,
        tasks_error: data.tasks_error,
        task_status: task?.status_code,
        task_message: task?.status_message,
        data,
      });
      return { success: false, error };
    }

    // Check for task-level errors
    const task = data.tasks?.[0];
    if (!task || task.status_code !== 20000) {
      const errorMessage = task?.status_message || "Task failed";
      const error = `DataForSEO Task Error: ${errorMessage} (Code: ${task?.status_code || "unknown"})`;
      console.error("❌ [Rank Check] Task Error", {
        task_status: task?.status_code,
        task_message: task?.status_message,
        task,
      });
      return { success: false, error };
    }

    // 4. Save task_id and set status to 'pending' in database
    const taskId = task.id;
    if (!taskId) {
      const error = "DataForSEO returned task without ID";
      console.error("❌ [Rank Check] Missing Task ID", { task });
      return { success: false, error };
    }

    await db
      .update(keywords)
      .set({
        lastTaskId: taskId,
        taskStatus: "pending",
        updatedAt: new Date(),
      })
      .where(eq(keywords.id, keywordId));

    const duration = Date.now() - startTime;
    console.warn("✅ [Rank Check] Task Created (Async)", {
      keywordId,
      keyword: keywordData.term,
      taskId,
      pingbackUrl,
      duration: `${duration}ms`,
    });

    // Return success - actual rank will be updated via webhook
    return { success: true, rank: null };
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error("❌ [Rank Check] Failed", {
      keywordId,
      duration: `${duration}ms`,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to check rank",
    };
  }
}

