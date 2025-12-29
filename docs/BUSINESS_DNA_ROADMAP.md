# 🚀 AI Agent Development - Complete Implementation Plan

**Last Updated:** December 29, 2025
**Project:** NNH AI Studio - Business Management AI Agent
**Architecture:** Vercel AI SDK + Gemini 2.0 Flash + Business DNA System
**Current Status:** Phase 1-4 Complete ✅ | Phase 5-6 Pending ⏳

---

## 📊 Executive Summary

### **What We're Building:**
A sophisticated AI Business Management Assistant that helps business owners manage their Google Business Profile through intelligent conversation, automated actions, and data-driven insights.

### **Technology Stack:**
- **AI Framework:** Vercel AI SDK (not LangChain)
- **AI Models:** Gemini 2.0 Flash (primary) + Claude Haiku (fallback)
- **Database:** Supabase (PostgreSQL + pgvector)
- **Business DNA:** Custom personality & knowledge system
- **Cost:** ~$0.15 per 1000 conversations (100x cheaper than GPT-4)

### **Key Differentiators:**
✅ Business DNA integration (voice, tone, rules)
✅ Multi-provider fallback (Gemini → Claude)
✅ Type-safe with Zod validation
✅ Streaming responses (real-time)
✅ 8 advanced tools (semantic search, analytics, etc.)
✅ Approval system for critical actions

---

## 📊 Current System Status

### ✅ Completed Features (v1.0)

#### **Phase 1: Database Architecture** ✅
- `business_dna` table (21 columns)
- `knowledge_base` table (9 columns)
- `dna_versions` table (7 columns)
- `dna_performance_metrics` table (6 columns)
- RLS policies, indexes, relations
- Migration: `drizzle/0009_high_korg.sql`

#### **Phase 2: Auto-Creation & Smart Defaults** ✅
- `lib/business-dna/extractors.ts` (380+ lines)
  - `extractBusinessType()`
  - `extractKeyServices()`
  - `extractKeywords()`
  - `inferVoiceTone()`
  - `createInitialKnowledgeBase()`
  - `createSmartDefaultDNA()`
- Auto-creation on location sync
- Smart defaults from Google Business Profile data

#### **Phase 3: Agent Integration** ✅
- Enhanced system prompts with structured context
- DNA-aware responses
- Knowledge Base integration (top 20 entries)
- Business rules enforcement
- Voice tone consistency

#### **Phase 4: Knowledge Base Management** ✅
- CRUD actions (`app/actions/knowledge-base.ts`)
- UI component (`components/business-dna/knowledge-base-manager.tsx`)
- Category grouping
- Usage statistics
- Confidence scores

### 🎯 Agent Capabilities (Current)

**What the Agent CAN do now:**
- ✅ Understand business identity (type, services, keywords)
- ✅ Use appropriate voice tone (friendly/formal/witty/casual/empathetic)
- ✅ Respect business rules (never mention, discount policy)
- ✅ Answer from structured Knowledge Base
- ✅ Maintain brand consistency
- ✅ Generate SEO-friendly responses

**What the Agent CANNOT do yet:**
- ❌ Learn from past conversations
- ❌ Semantic understanding (keyword-only search)
- ❌ Track performance and optimize
- ❌ Handle multiple languages
- ❌ A/B test different approaches
- ❌ Self-optimize based on data

---

## 🎯 Advanced Features Roadmap

---

## 1️⃣ Version Control & History (Priority: Medium)

### **Development Time:** 30 minutes
### **Agent Impact:** ⭐⭐⭐ (6/10)
### **Business Value:** Safety net for experimentation

### **What It Adds:**

#### **Automatic Version Tracking**
Every DNA change is automatically logged with:
- Change timestamp
- User who made the change
- Before/after comparison
- Reason for change (optional)
- Version number (incremental)

#### **One-Click Rollback**
```
DNA v1: tone = "friendly" ✅ (working great)
DNA v2: tone = "formal" ❌ (customers don't like it)
→ Click "Restore v1" → instant rollback
```

#### **Version Comparison**
Side-by-side diff view:
```diff
Version 2 vs Version 1
- tone: friendly
+ tone: formal
- emojis: true
+ emojis: false
+ Added keyword: "professional"
```

### **Technical Implementation:**

#### **File:** `app/actions/location-settings.ts`
```typescript
// Add version tracking to updateLocationSettings
export const updateLocationSettings = createSafeAction(
  updateLocationSettingsSchema,
  async (input, ctx) => {
    // ... existing code ...

    // Get current DNA for comparison
    const currentDNA = await db.query.businessDna.findFirst({
      where: eq(businessDna.locationId, locationId)
    });

    // Update DNA
    const [updatedDNA] = await db.update(businessDna)
      .set({
        voiceTone: input.settings.dna.voice.tone,
        languageStyle: input.settings.dna.voice.languageStyle,
        useEmojis: input.settings.dna.voice.emojis,
        // ... other fields ...
        version: (currentDNA?.version || 0) + 1,
        updatedAt: new Date()
      })
      .where(eq(businessDna.locationId, locationId))
      .returning();

    // Create version history record
    await db.insert(dnaVersions).values({
      dnaId: updatedDNA.id,
      version: updatedDNA.version,
      changedBy: ctx.user.id,
      changes: {
        before: {
          voiceTone: currentDNA?.voiceTone,
          languageStyle: currentDNA?.languageStyle,
          useEmojis: currentDNA?.useEmojis,
          // ... other fields ...
        },
        after: {
          voiceTone: updatedDNA.voiceTone,
          languageStyle: updatedDNA.languageStyle,
          useEmojis: updatedDNA.useEmojis,
          // ... other fields ...
        }
      },
      reason: input.reason || "User update",
      createdAt: new Date()
    });

    return { success: true };
  }
);
```

#### **File:** `app/actions/dna-versions.ts` (NEW)
```typescript
"use server";

import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { dnaVersions, businessDna } from "@/lib/db/schema";

// Get version history
const getVersionHistorySchema = z.object({
  dnaId: z.string().uuid()
});

export const getVersionHistory = createSafeAction(
  getVersionHistorySchema,
  async (input, ctx) => {
    const { dnaId } = input;
    const { db } = ctx;

    const versions = await db
      .select()
      .from(dnaVersions)
      .where(eq(dnaVersions.dnaId, dnaId))
      .orderBy(desc(dnaVersions.createdAt));

    return { versions };
  }
);

// Restore to specific version
const restoreVersionSchema = z.object({
  dnaId: z.string().uuid(),
  versionId: z.string().uuid()
});

export const restoreVersion = createSafeAction(
  restoreVersionSchema,
  async (input, ctx) => {
    const { dnaId, versionId } = ctx;
    const { db } = ctx;

    // Get version data
    const version = await db.query.dnaVersions.findFirst({
      where: eq(dnaVersions.id, versionId)
    });

    if (!version) {
      throw new Error("Version not found");
    }

    const beforeData = version.changes.before;

    // Restore DNA to this version
    await db.update(businessDna)
      .set({
        ...beforeData,
        version: (version.version || 0) + 1,
        updatedAt: new Date()
      })
      .where(eq(businessDna.id, dnaId));

    // Log the restore action
    await db.insert(dnaVersions).values({
      dnaId,
      version: (version.version || 0) + 1,
      changedBy: ctx.user.id,
      changes: {
        before: version.changes.after,
        after: version.changes.before
      },
      reason: `Restored to version ${version.version}`,
      createdAt: new Date()
    });

    return { success: true };
  }
);
```

#### **File:** `components/business-dna/version-history.tsx` (NEW)
```typescript
"use client";

import { useState } from "react";
import { History, RotateCcw, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getVersionHistory, restoreVersion } from "@/app/actions/dna-versions";
import { useToast } from "@/hooks/use-toast";

interface Version {
  id: string;
  version: number;
  changedBy: string;
  changes: {
    before: Record<string, unknown>;
    after: Record<string, unknown>;
  };
  reason: string;
  createdAt: Date;
}

interface VersionHistoryProps {
  dnaId: string;
  currentVersion: number;
}

export function VersionHistory({ dnaId, currentVersion }: VersionHistoryProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const loadHistory = async () => {
    setLoading(true);
    const result = await getVersionHistory({ dnaId });
    if (result.success && result.data) {
      setVersions(result.data.versions);
    }
    setLoading(false);
  };

  const handleRestore = async (versionId: string, versionNumber: number) => {
    if (!confirm(`Restore to version ${versionNumber}?`)) return;

    const result = await restoreVersion({ dnaId, versionId });
    if (result.success) {
      toast({
        title: "Version Restored",
        description: `DNA restored to version ${versionNumber}`
      });
      window.location.reload();
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <History className="size-5" />
          <h3 className="text-lg font-semibold">Version History</h3>
        </div>
        <Button onClick={loadHistory} disabled={loading}>
          {loading ? "Loading..." : "Load History"}
        </Button>
      </div>

      <div className="space-y-3">
        {versions.map((version) => (
          <div
            key={version.id}
            className="flex items-center justify-between p-4 border rounded-lg"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant={version.version === currentVersion ? "default" : "secondary"}>
                  Version {version.version}
                </Badge>
                {version.version === currentVersion && (
                  <Badge variant="outline">Current</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{version.reason}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {new Date(version.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="flex gap-2">
              <Button size="sm" variant="outline">
                <Eye className="size-3 mr-1" />
                Compare
              </Button>
              {version.version !== currentVersion && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRestore(version.id, version.version)}
                >
                  <RotateCcw className="size-3 mr-1" />
                  Restore
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
```

### **Impact on Agent:**
- Agent behavior doesn't change
- **Benefit:** Safe experimentation - easy to rollback if something goes wrong
- **Use Case:** Test new tone/style without fear of breaking things

---

## 2️⃣ Analytics & Performance Metrics (Priority: High)

### **Development Time:** 2 hours
### **Agent Impact:** ⭐⭐⭐⭐⭐ (9/10)
### **Business Value:** Self-optimization & continuous improvement

### **What It Adds:**

#### **Performance Tracking**
Track key metrics:
- **Response Rate:** How often Agent responds successfully
- **Customer Satisfaction:** Based on user feedback/ratings
- **Conversion Rate:** How many users take desired action (booking, purchase, etc.)
- **Engagement:** Average conversation length, return visits

#### **KB Entry Effectiveness**
For each Knowledge Base entry:
- Usage count (how many times used)
- Helpfulness score (user feedback)
- Suggestions for improvement
- Auto-flag low-performing entries

#### **Self-Optimization Suggestions**
AI analyzes performance and suggests:
```
💡 Insights:
• Tone "friendly" outperforms "formal" by 15% in satisfaction
• Keyword "best Italian Dubai" drives 40% of traffic
• KB entry "Parking info" has low satisfaction (40%) - needs improvement
• Response times under 2 seconds get 20% higher engagement
```

### **Technical Implementation:**

#### **File:** `app/actions/dna-analytics.ts` (NEW)
```typescript
"use server";

import { z } from "zod";
import { eq, gte, and, desc, sql } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { dnaPerformanceMetrics, knowledgeBase, businessDna } from "@/lib/db/schema";

// Record metric
const recordMetricSchema = z.object({
  dnaId: z.string().uuid(),
  metricType: z.enum([
    "response_rate",
    "satisfaction",
    "conversion",
    "engagement",
    "kb_usage"
  ]),
  metricValue: z.number(),
  period: z.enum(["hourly", "daily", "weekly", "monthly"])
});

export const recordMetric = createSafeAction(
  recordMetricSchema,
  async (input, ctx) => {
    const { dnaId, metricType, metricValue, period } = input;
    const { db } = ctx;

    await db.insert(dnaPerformanceMetrics).values({
      dnaId,
      metricType,
      metricValue,
      period,
      recordedAt: new Date()
    });

    return { success: true };
  }
);

// Get analytics
const getAnalyticsSchema = z.object({
  dnaId: z.string().uuid(),
  period: z.enum(["7d", "30d", "90d"]).default("30d")
});

export const getAnalytics = createSafeAction(
  getAnalyticsSchema,
  async (input, ctx) => {
    const { dnaId, period } = input;
    const { db } = ctx;

    const daysAgo = period === "7d" ? 7 : period === "30d" ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    // Get performance metrics
    const metrics = await db
      .select({
        metricType: dnaPerformanceMetrics.metricType,
        avgValue: sql<number>`AVG(${dnaPerformanceMetrics.metricValue})`,
        count: sql<number>`COUNT(*)`
      })
      .from(dnaPerformanceMetrics)
      .where(
        and(
          eq(dnaPerformanceMetrics.dnaId, dnaId),
          gte(dnaPerformanceMetrics.recordedAt, startDate)
        )
      )
      .groupBy(dnaPerformanceMetrics.metricType);

    // Get KB effectiveness
    const kbEntries = await db
      .select({
        id: knowledgeBase.id,
        question: knowledgeBase.question,
        usageCount: knowledgeBase.usageCount,
        confidenceScore: knowledgeBase.confidenceScore
      })
      .from(knowledgeBase)
      .where(eq(knowledgeBase.dnaId, dnaId))
      .orderBy(desc(knowledgeBase.usageCount))
      .limit(10);

    // Generate insights
    const insights = generateInsights(metrics, kbEntries);

    return {
      metrics,
      kbEntries,
      insights
    };
  }
);

function generateInsights(
  metrics: Array<{ metricType: string; avgValue: number }>,
  kbEntries: Array<{ id: string; question: string; usageCount: number; confidenceScore: number }>
) {
  const insights: string[] = [];

  // Satisfaction insight
  const satisfaction = metrics.find(m => m.metricType === "satisfaction");
  if (satisfaction && satisfaction.avgValue < 4.0) {
    insights.push("⚠️ Satisfaction below target (4.0). Consider adjusting tone or KB content.");
  } else if (satisfaction && satisfaction.avgValue >= 4.5) {
    insights.push("✅ Excellent satisfaction score! Current DNA is working well.");
  }

  // KB insights
  const lowConfidenceEntries = kbEntries.filter(e => e.confidenceScore < 0.7 && e.usageCount > 50);
  if (lowConfidenceEntries.length > 0) {
    insights.push(
      `⚠️ ${lowConfidenceEntries.length} frequently-used KB entries have low confidence scores. Review and improve.`
    );
  }

  // High-performing entries
  const topEntry = kbEntries[0];
  if (topEntry && topEntry.usageCount > 100) {
    insights.push(`🔥 Top KB entry: "${topEntry.question}" (${topEntry.usageCount} uses)`);
  }

  return insights;
}
```

#### **File:** `components/business-dna/analytics-dashboard.tsx` (NEW)
```typescript
"use client";

import { useEffect, useState } from "react";
import { BarChart3, TrendingUp, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getAnalytics } from "@/app/actions/dna-analytics";

interface AnalyticsDashboardProps {
  dnaId: string;
}

export function AnalyticsDashboard({ dnaId }: AnalyticsDashboardProps) {
  const [data, setData] = useState<{
    metrics: Array<{ metricType: string; avgValue: number }>;
    kbEntries: Array<{ question: string; usageCount: number; confidenceScore: number }>;
    insights: string[];
  } | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, [dnaId]);

  const loadAnalytics = async () => {
    const result = await getAnalytics({ dnaId, period: "30d" });
    if (result.success && result.data) {
      setData(result.data);
    }
  };

  if (!data) return <div>Loading...</div>;

  const satisfactionMetric = data.metrics.find(m => m.metricType === "satisfaction");
  const responseRateMetric = data.metrics.find(m => m.metricType === "response_rate");
  const conversionMetric = data.metrics.find(m => m.metricType === "conversion");

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Satisfaction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {satisfactionMetric ? `${satisfactionMetric.avgValue.toFixed(1)}/5.0` : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Response Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {responseRateMetric ? `${(responseRateMetric.avgValue * 100).toFixed(0)}%` : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Conversion</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {conversionMetric ? `${(conversionMetric.avgValue * 100).toFixed(0)}%` : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Top KB Entries */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="size-5" />
            Top Knowledge Base Entries
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.kbEntries.map((entry, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-medium">{entry.question}</p>
                  <p className="text-sm text-muted-foreground">
                    {entry.usageCount} uses • {(entry.confidenceScore * 100).toFixed(0)}% confidence
                  </p>
                </div>
                {entry.confidenceScore < 0.7 && entry.usageCount > 50 && (
                  <Badge variant="destructive">Needs Review</Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="size-5" />
            AI Insights & Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {data.insights.map((insight, i) => (
              <div key={i} className="flex items-start gap-2 p-3 bg-muted rounded-lg">
                <AlertCircle className="size-4 mt-0.5 shrink-0" />
                <p className="text-sm">{insight}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

#### **Integration with Agent (app/api/chat/route.ts):**
```typescript
// After agent responds
await recordMetric({
  dnaId: locationContext.dna.id,
  metricType: "response_rate",
  metricValue: 1.0, // successful response
  period: "daily"
});

// If user provides feedback
if (userFeedback) {
  await recordMetric({
    dnaId: locationContext.dna.id,
    metricType: "satisfaction",
    metricValue: userFeedback.rating / 5, // normalize to 0-1
    period: "daily"
  });
}

// Track KB usage
if (usedKBEntry) {
  await db.update(knowledgeBase)
    .set({
      usageCount: sql`${knowledgeBase.usageCount} + 1`
    })
    .where(eq(knowledgeBase.id, usedKBEntry.id));
}
```

### **Impact on Agent:**
- Agent learns what works and what doesn't
- **Game Changer:** Data-driven optimization
- **Use Case:** Identify underperforming content and improve it

---

## 3️⃣ Vector Embeddings & Semantic Search (Priority: Very High)

### **Development Time:** 4 hours
### **Agent Impact:** ⭐⭐⭐⭐⭐ (10/10)
### **Business Value:** True AI understanding

### **What It Adds:**

#### **Semantic Understanding**
Agent understands **meaning**, not just keywords:

**Before (Keyword Search):**
```
User: "When can I visit?"
KB Search: "when" OR "visit"
Result: NOT FOUND ❌
Agent: "I don't have that information"
```

**After (Semantic Search):**
```
User: "When can I visit?"
Embedding: [0.23, -0.15, 0.88, ...] (1536 dimensions)
KB Match: "Opening hours" (similar meaning)
Result: FOUND ✅
Agent: "We're open Monday-Friday 9am-5pm!"
```

#### **Better FAQ Matching**
Finds answers even with different phrasing:

| User Question | KB Entry | Match Without Embeddings | Match With Embeddings |
|--------------|----------|-------------------------|---------------------|
| "What time do you open?" | "Opening hours" | ✅ Yes | ✅ Yes |
| "When can I come?" | "Opening hours" | ❌ No | ✅ Yes |
| "Are you available tomorrow?" | "Opening hours" | ❌ No | ✅ Yes |
| "هل أنتم مفتوحون؟" | "Opening hours" | ❌ No | ✅ Yes (multilingual!) |

#### **Multi-Entry Retrieval**
Combines multiple relevant KB entries:

```
User: "I want to book a table for my anniversary"

Embeddings retrieve:
1. "Booking policy" (score: 0.92)
2. "Special occasions packages" (score: 0.88)
3. "Romantic atmosphere" (score: 0.85)

Agent combines all 3 for comprehensive answer
```

### **Technical Implementation:**

#### **Step 1: Enable pgvector in Supabase**
```sql
-- Run in Supabase SQL Editor
CREATE EXTENSION IF NOT EXISTS vector;
```

#### **Step 2: Update schema**

**File:** `lib/db/schema.ts`
```typescript
import { pgTable, uuid, text, timestamp, integer, doublePrecision, vector } from "drizzle-orm/pg-core";

export const knowledgeBase = pgTable("knowledge_base", {
  // ... existing columns ...

  // NEW: Vector embedding column
  embedding: vector("embedding", { dimensions: 1536 }), // OpenAI text-embedding-3-small

  // ... rest of columns ...
});

// Create index for vector similarity search
// Run manually: CREATE INDEX ON knowledge_base USING ivfflat (embedding vector_cosine_ops);
```

#### **File:** `lib/ai/embeddings.ts` (NEW)
```typescript
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
    encoding_format: "float"
  });

  return response.data[0].embedding;
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
    encoding_format: "float"
  });

  return response.data.map(item => item.embedding);
}
```

#### **Step 3: Generate embeddings for existing KB entries**

**File:** `scripts/generate-kb-embeddings.ts` (NEW)
```typescript
import { db } from "@/lib/db";
import { knowledgeBase } from "@/lib/db/schema";
import { generateEmbedding } from "@/lib/ai/embeddings";
import { eq } from "drizzle-orm";

async function generateKBEmbeddings() {
  console.log("Fetching all KB entries...");

  const entries = await db.select().from(knowledgeBase);

  console.log(`Generating embeddings for ${entries.length} entries...`);

  for (const entry of entries) {
    // Combine question + answer for better semantic matching
    const text = `${entry.question}\n${entry.answer}`;

    const embedding = await generateEmbedding(text);

    await db.update(knowledgeBase)
      .set({ embedding })
      .where(eq(knowledgeBase.id, entry.id));

    console.log(`✓ Generated embedding for: ${entry.question}`);
  }

  console.log("Done!");
}

generateKBEmbeddings();
```

**Run:** `npx tsx scripts/generate-kb-embeddings.ts`

#### **Step 4: Update KB actions to auto-generate embeddings**

**File:** `app/actions/knowledge-base.ts`
```typescript
import { generateEmbedding } from "@/lib/ai/embeddings";

export const addKnowledgeEntry = createSafeAction(
  addKnowledgeEntrySchema,
  async (input, ctx) => {
    const { dnaId, question, answer, category } = input;
    const { user, db } = ctx;

    // ... ownership verification ...

    // Generate embedding
    const text = `${question}\n${answer}`;
    const embedding = await generateEmbedding(text);

    // Insert with embedding
    const [newEntry] = await db
      .insert(knowledgeBase)
      .values({
        dnaId,
        question,
        answer,
        category: category || null,
        usageCount: 0,
        confidenceScore: 1.0,
        embedding // NEW
      })
      .returning();

    // ... rest of code ...
  }
);

// Same for updateKnowledgeEntry
```

#### **Step 5: Semantic search function**

**File:** `lib/ai/semantic-search.ts` (NEW)
```typescript
import { db } from "@/lib/db";
import { knowledgeBase } from "@/lib/db/schema";
import { generateEmbedding } from "./embeddings";
import { eq, sql, desc } from "drizzle-orm";

interface SearchResult {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  similarity: number;
}

export async function semanticSearch(
  dnaId: string,
  query: string,
  limit: number = 5
): Promise<SearchResult[]> {
  // Generate embedding for query
  const queryEmbedding = await generateEmbedding(query);

  // Convert to pgvector format
  const embeddingString = `[${queryEmbedding.join(",")}]`;

  // Semantic search using cosine similarity
  const results = await db
    .select({
      id: knowledgeBase.id,
      question: knowledgeBase.question,
      answer: knowledgeBase.answer,
      category: knowledgeBase.category,
      similarity: sql<number>`1 - (${knowledgeBase.embedding} <=> ${embeddingString}::vector)`
    })
    .from(knowledgeBase)
    .where(eq(knowledgeBase.dnaId, dnaId))
    .orderBy(desc(sql`1 - (${knowledgeBase.embedding} <=> ${embeddingString}::vector)`))
    .limit(limit);

  return results;
}

// Hybrid search: combine keyword + semantic
export async function hybridSearch(
  dnaId: string,
  query: string,
  limit: number = 5
): Promise<SearchResult[]> {
  // Get semantic results
  const semanticResults = await semanticSearch(dnaId, query, limit);

  // Get keyword results
  const keywordResults = await db
    .select()
    .from(knowledgeBase)
    .where(
      eq(knowledgeBase.dnaId, dnaId),
      // Use PostgreSQL full-text search
      sql`to_tsvector('english', ${knowledgeBase.question} || ' ' || ${knowledgeBase.answer}) @@ plainto_tsquery('english', ${query})`
    )
    .limit(limit);

  // Merge and deduplicate
  const merged = new Map<string, SearchResult>();

  semanticResults.forEach(r => merged.set(r.id, r));
  keywordResults.forEach(r => {
    if (!merged.has(r.id)) {
      merged.set(r.id, { ...r, similarity: 0.5 });
    }
  });

  return Array.from(merged.values())
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}
```

#### **Step 6: Integrate with Agent**

**File:** `app/api/chat/route.ts`
```typescript
import { semanticSearch, hybridSearch } from "@/lib/ai/semantic-search";

async function fetchLocationContext(locationId: string, userId: string, userMessage?: string) {
  // ... existing code ...

  // If user asked a question, do semantic search
  let relevantKB: Array<{ question: string; answer: string; category: string | null }> = [];

  if (userMessage && dnaRecord) {
    const results = await hybridSearch(dnaRecord.id, userMessage, 5);
    relevantKB = results
      .filter(r => r.similarity > 0.7) // Only high-confidence matches
      .map(r => ({
        question: r.question,
        answer: r.answer,
        category: r.category
      }));
  }

  // If no semantic matches, fall back to top 20 by usage
  if (relevantKB.length === 0 && dnaRecord) {
    const kbEntries = await db.query.knowledgeBase.findMany({
      where: eq(knowledgeBase.dnaId, dnaRecord.id),
      orderBy: desc(knowledgeBase.usageCount),
      limit: 20
    });
    relevantKB = kbEntries;
  }

  return {
    // ... existing context ...
    relevantKB // NEW: Most relevant KB entries for this query
  };
}
```

### **Real-World Examples:**

#### **Example 1: Different Phrasings**
```typescript
KB Entry:
Q: "What are your opening hours?"
A: "Monday-Friday 9am-5pm, closed weekends"

User queries that will NOW match:
✅ "When can I visit?"
✅ "What time do you open?"
✅ "Are you available on Saturday?"
✅ "هل أنتم مفتوحون اليوم؟"
✅ "Can I come at 6pm?"
✅ "Do you work on holidays?"

All these find the "opening hours" entry!
```

#### **Example 2: Complex Questions**
```typescript
User: "I'm planning a birthday party for 20 people next Saturday at 7pm"

Semantic search finds:
1. "Group bookings" (similarity: 0.92)
2. "Birthday packages" (similarity: 0.89)
3. "Saturday availability" (similarity: 0.85)
4. "Evening reservations" (similarity: 0.82)

Agent combines all 4 for complete answer:
"Great! We'd love to host your birthday party! 🎉
For groups of 20+, we require 48-hour advance booking.
We have special birthday packages available.
Saturday evenings are popular - I recommend booking soon.
Would you like me to help you reserve?"
```

#### **Example 3: Implicit Questions**
```typescript
User: "I have a food allergy"

Semantic search finds:
- "Allergy information" (similarity: 0.94)
- "Menu customization" (similarity: 0.78)
- "Chef consultation" (similarity: 0.71)

Agent: "We take allergies seriously! Our menu clearly
marks all allergens, and our chef can customize any dish.
What specific allergy do you have?"
```

### **Impact on Agent:**
- **10/10 Game Changer**
- Agent becomes truly intelligent
- Understands user intent, not just keywords
- Works across languages automatically
- Handles unexpected questions gracefully

---

## 4️⃣ Multi-Language Support (Priority: Medium)

### **Development Time:** 3 hours
### **Agent Impact:** ⭐⭐⭐⭐ (8/10)
### **Business Value:** Global reach

### **What It Adds:**

#### **Auto Language Detection**
```typescript
User: "Bonjour, où êtes-vous situé?"
Agent detects: French
Agent responds in: French
```

#### **Translate KB On-The-Fly**
KB entries stay in English, but Agent translates responses:
```typescript
KB (English): "We're open Monday-Friday 9am-5pm"

User (Arabic): "شو ساعات الدوام؟"
Agent (Arabic): "نحن مفتوحون الإثنين-الجمعة 9ص-5م"

User (Hindi): "आप कब खुले हैं?"
Agent (Hindi): "हम सोमवार-शुक्रवार सुबह 9 बजे से शाम 5 बजे तक खुले हैं"
```

#### **Voice Tone Preservation**
Maintains personality across languages:
```typescript
DNA: tone = "witty", emojis = true

English: "We're in downtown! 📍 Come visit us! 😎"
Arabic: "موقعنا وسط المدينة! 📍 تعال زورنا! 😎"
French: "On est en centre-ville! 📍 Viens nous voir! 😎"
```

### **Technical Implementation:**

#### **File:** `lib/ai/translation.ts` (NEW)
```typescript
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function detectLanguage(text: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

  const prompt = `Detect the language of this text and return ONLY the ISO 639-1 code (e.g., en, ar, fr, es):
"${text}"`;

  const result = await model.generateContent(prompt);
  const languageCode = result.response.text().trim().toLowerCase();

  return languageCode;
}

export async function translateText(
  text: string,
  targetLanguage: string,
  tone?: "formal" | "casual" | "friendly" | "witty" | "empathetic"
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

  const toneInstruction = tone
    ? `Maintain a ${tone} tone in the translation.`
    : "";

  const prompt = `Translate the following text to ${targetLanguage}.
${toneInstruction}
Keep the meaning and emotion intact.
Text: "${text}"

Translation:`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}
```

#### **File:** `app/api/chat/route.ts` (Update)**
```typescript
import { detectLanguage, translateText } from "@/lib/ai/translation";

export async function POST(req: Request) {
  // ... existing code ...

  // Detect user language
  const userLanguage = await detectLanguage(userMessage);

  // Agent generates response in English
  const englishResponse = await generateAgentResponse(locationContext, userMessage);

  // Translate to user's language if not English
  let finalResponse = englishResponse;
  if (userLanguage !== "en") {
    finalResponse = await translateText(
      englishResponse,
      userLanguage,
      locationContext.dna?.voiceTone
    );
  }

  return NextResponse.json({
    message: finalResponse,
    detectedLanguage: userLanguage
  });
}
```

### **Supported Languages:**
- 🇬🇧 English
- 🇸🇦 Arabic
- 🇫🇷 French
- 🇪🇸 Spanish
- 🇩🇪 German
- 🇮🇹 Italian
- 🇯🇵 Japanese
- 🇨🇳 Chinese
- 🇮🇳 Hindi
- 🇷🇺 Russian
- 100+ more via Gemini

### **Impact on Agent:**
- Global customer support
- No need to manage translations manually
- Voice tone preserved across languages
- **Cost:** ~$0.001 per translation (Gemini pricing)

---

## 5️⃣ A/B Testing Infrastructure (Priority: High)

### **Development Time:** 5 hours
### **Agent Impact:** ⭐⭐⭐⭐⭐ (10/10)
### **Business Value:** Scientific optimization

### **What It Adds:**

#### **Test Multiple DNA Versions**
Split traffic between variations:
```
Control (v1): 50% traffic
Test (v2): 50% traffic
```

#### **Automated Winner Selection**
System analyzes results and picks winner:
```
After 1000 conversations:
v1 (friendly): 4.5/5 satisfaction, 12% conversion ✅
v2 (formal): 4.1/5 satisfaction, 8% conversion ❌

Winner: v1
→ Auto-rollout to 100% traffic
```

#### **Gradual Rollout**
Safe deployment strategy:
```
Week 1: New DNA → 10% traffic
Week 2: If successful → 25% traffic
Week 3: If successful → 50% traffic
Week 4: If successful → 100% traffic
```

### **Technical Implementation:**

#### **Database:** Add A/B testing tables

**File:** `lib/db/schema.ts`
```typescript
export const dnaAbTests = pgTable("dna_ab_tests", {
  id: uuid("id").defaultRandom().primaryKey(),
  dnaId: uuid("dna_id").references(() => businessDna.id).notNull(),
  testName: text("test_name").notNull(),
  controlVersion: integer("control_version").notNull(),
  testVersion: integer("test_version").notNull(),
  trafficSplit: doublePrecision("traffic_split").default(0.5), // 0.5 = 50/50
  status: text("status").notNull().default("running"), // running, completed, cancelled
  startedAt: timestamp("started_at").defaultNow(),
  endedAt: timestamp("ended_at"),
  winner: text("winner"), // control, test, or null
});

export const dnaAbTestResults = pgTable("dna_ab_test_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  testId: uuid("test_id").references(() => dnaAbTests.id).notNull(),
  variant: text("variant").notNull(), // control or test
  satisfaction: doublePrecision("satisfaction"),
  conversion: doublePrecision("conversion"),
  engagement: doublePrecision("engagement"),
  sampleSize: integer("sample_size").notNull(),
  recordedAt: timestamp("recorded_at").defaultNow(),
});
```

#### **File:** `app/actions/ab-testing.ts` (NEW)
```typescript
"use server";

import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { dnaAbTests, dnaAbTestResults, businessDna } from "@/lib/db/schema";

// Create A/B test
const createTestSchema = z.object({
  dnaId: z.string().uuid(),
  testName: z.string(),
  testDnaChanges: z.object({
    voiceTone: z.string().optional(),
    useEmojis: z.boolean().optional(),
    // ... other DNA fields ...
  }),
  trafficSplit: z.number().min(0).max(1).default(0.5)
});

export const createAbTest = createSafeAction(
  createTestSchema,
  async (input, ctx) => {
    const { dnaId, testName, testDnaChanges, trafficSplit } = input;
    const { db } = ctx;

    // Get current DNA version (control)
    const currentDna = await db.query.businessDna.findFirst({
      where: eq(businessDna.id, dnaId)
    });

    if (!currentDna) {
      throw new Error("DNA not found");
    }

    // Create test DNA version
    const [testDna] = await db.insert(businessDna)
      .values({
        ...currentDna,
        id: undefined, // Generate new ID
        ...testDnaChanges,
        version: (currentDna.version || 0) + 1,
        isActive: false // Test version, not active yet
      })
      .returning();

    // Create A/B test record
    const [test] = await db.insert(dnaAbTests)
      .values({
        dnaId,
        testName,
        controlVersion: currentDna.version || 1,
        testVersion: testDna.version,
        trafficSplit,
        status: "running"
      })
      .returning();

    return { test, testDnaId: testDna.id };
  }
);

// Assign user to variant
export async function assignVariant(testId: string): Promise<"control" | "test"> {
  const test = await db.query.dnaAbTests.findFirst({
    where: eq(dnaAbTests.id, testId)
  });

  if (!test) {
    return "control";
  }

  // Random assignment based on traffic split
  return Math.random() < (test.trafficSplit || 0.5) ? "test" : "control";
}

// Record test result
const recordTestResultSchema = z.object({
  testId: z.string().uuid(),
  variant: z.enum(["control", "test"]),
  satisfaction: z.number().optional(),
  conversion: z.number().optional(),
  engagement: z.number().optional()
});

export const recordTestResult = createSafeAction(
  recordTestResultSchema,
  async (input, ctx) => {
    const { testId, variant, satisfaction, conversion, engagement } = input;
    const { db } = ctx;

    await db.insert(dnaAbTestResults).values({
      testId,
      variant,
      satisfaction,
      conversion,
      engagement,
      sampleSize: 1
    });

    return { success: true };
  }
);

// Analyze test results
export async function analyzeTest(testId: string) {
  const results = await db
    .select()
    .from(dnaAbTestResults)
    .where(eq(dnaAbTestResults.testId, testId));

  const controlResults = results.filter(r => r.variant === "control");
  const testResults = results.filter(r => r.variant === "test");

  const controlSatisfaction = average(controlResults.map(r => r.satisfaction || 0));
  const testSatisfaction = average(testResults.map(r => r.satisfaction || 0));

  const controlConversion = average(controlResults.map(r => r.conversion || 0));
  const testConversion = average(testResults.map(r => r.conversion || 0));

  // Simple statistical significance test (t-test simulation)
  const sampleSizeThreshold = 100;
  const significanceThreshold = 0.05; // 5% improvement

  let winner: "control" | "test" | "inconclusive" = "inconclusive";

  if (controlResults.length >= sampleSizeThreshold && testResults.length >= sampleSizeThreshold) {
    const satisfactionDiff = (testSatisfaction - controlSatisfaction) / controlSatisfaction;
    const conversionDiff = (testConversion - controlConversion) / controlConversion;

    if (satisfactionDiff > significanceThreshold && conversionDiff > significanceThreshold) {
      winner = "test";
    } else if (satisfactionDiff < -significanceThreshold && conversionDiff < -significanceThreshold) {
      winner = "control";
    }
  }

  return {
    controlResults: {
      satisfaction: controlSatisfaction,
      conversion: controlConversion,
      sampleSize: controlResults.length
    },
    testResults: {
      satisfaction: testSatisfaction,
      conversion: testConversion,
      sampleSize: testResults.length
    },
    winner
  };
}

function average(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}
```

#### **File:** `components/business-dna/ab-test-dashboard.tsx` (NEW)
```typescript
"use client";

import { useState, useEffect } from "react";
import { Flask, TrendingUp, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { analyzeTest } from "@/app/actions/ab-testing";

interface ABTestDashboardProps {
  testId: string;
}

export function ABTestDashboard({ testId }: ABTestDashboardProps) {
  const [results, setResults] = useState<{
    controlResults: { satisfaction: number; conversion: number; sampleSize: number };
    testResults: { satisfaction: number; conversion: number; sampleSize: number };
    winner: "control" | "test" | "inconclusive";
  } | null>(null);

  useEffect(() => {
    loadResults();
    const interval = setInterval(loadResults, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [testId]);

  const loadResults = async () => {
    const data = await analyzeTest(testId);
    setResults(data);
  };

  if (!results) return <div>Loading...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flask className="size-5" />
          A/B Test Results
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          {/* Control */}
          <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold">Control</h4>
              {results.winner === "control" && (
                <Badge>
                  <CheckCircle className="size-3 mr-1" />
                  Winner
                </Badge>
              )}
            </div>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-muted-foreground">Satisfaction</p>
                <p className="text-2xl font-bold">
                  {results.controlResults.satisfaction.toFixed(2)}/5.0
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Conversion</p>
                <p className="text-2xl font-bold">
                  {(results.controlResults.conversion * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Sample Size</p>
                <p className="font-medium">{results.controlResults.sampleSize}</p>
              </div>
            </div>
          </div>

          {/* Test */}
          <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold">Test</h4>
              {results.winner === "test" && (
                <Badge>
                  <CheckCircle className="size-3 mr-1" />
                  Winner
                </Badge>
              )}
            </div>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-muted-foreground">Satisfaction</p>
                <p className="text-2xl font-bold">
                  {results.testResults.satisfaction.toFixed(2)}/5.0
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Conversion</p>
                <p className="text-2xl font-bold">
                  {(results.testResults.conversion * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Sample Size</p>
                <p className="font-medium">{results.testResults.sampleSize}</p>
              </div>
            </div>
          </div>
        </div>

        {results.winner !== "inconclusive" && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <p className="text-sm font-medium text-green-900 dark:text-green-100">
              <TrendingUp className="inline size-4 mr-1" />
              {results.winner === "test" ? "Test" : "Control"} variant is winning with statistical significance!
            </p>
            <Button className="mt-2" size="sm">
              Rollout Winner to 100%
            </Button>
          </div>
        )}

        {results.winner === "inconclusive" && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              Need more data to determine winner. Keep test running.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

### **Impact on Agent:**
- Scientific optimization (no more guessing)
- Safe testing of new approaches
- Data-driven decisions
- Continuous improvement

---

## 📊 Implementation Priority Matrix

| Feature | Time | Impact | Value | Priority | Order |
|---------|------|--------|-------|----------|-------|
| **Analytics** | 2h | 9/10 | Very High | 🔥 Critical | 1st |
| **Vector Embeddings** | 4h | 10/10 | Very High | 🔥 Critical | 2nd |
| **A/B Testing** | 5h | 10/10 | Very High | 🔴 High | 3rd |
| **Multi-Language** | 3h | 8/10 | High | 🟡 Medium | 4th |
| **Version Control** | 30min | 6/10 | Medium | 🟢 Low | 5th |

---

## 🎯 Recommended Implementation Phases

### **Phase 2.1: Self-Learning Foundation (Week 1)**
**Time:** 2 hours
**Focus:** Analytics & Performance Metrics

```
✅ Record metrics (satisfaction, conversion, engagement)
✅ Track KB effectiveness
✅ Generate optimization insights
✅ Analytics dashboard UI

Result: Agent learns what works
```

### **Phase 2.2: Semantic Intelligence (Week 2)**
**Time:** 4 hours
**Focus:** Vector Embeddings

```
✅ Enable pgvector
✅ Generate embeddings for all KB entries
✅ Semantic search implementation
✅ Hybrid search (keyword + semantic)
✅ Integrate with Agent

Result: Agent understands meaning
```

### **Phase 2.3: Scientific Optimization (Week 3)**
**Time:** 5 hours
**Focus:** A/B Testing

```
✅ A/B testing infrastructure
✅ Traffic splitting logic
✅ Automated winner selection
✅ Gradual rollout system
✅ Testing dashboard UI

Result: Agent continuously improves
```

### **Phase 2.4: Global Reach (Week 4)**
**Time:** 3 hours
**Focus:** Multi-Language

```
✅ Language detection
✅ Auto-translation
✅ Tone preservation
✅ Multi-language KB support

Result: Agent serves global customers
```

### **Phase 2.5: Safety Net (Optional)**
**Time:** 30 minutes
**Focus:** Version Control

```
✅ Version tracking
✅ Rollback capability
✅ Version history UI

Result: Safe experimentation
```

---

## 🚀 Quick Start Guide

### **Option 1: Full Package (14 hours)**
Implement all features for a complete AI system

### **Option 2: High-Impact First (6 hours)**
Analytics + Vector Embeddings = Maximum ROI

### **Option 3: Gradual Rollout (Weekly sprints)**
One feature per week, test in production

---

## 🎯 Phase 5 & 6: Agent Action System (PRIORITY)

### **Current Gap Analysis:**

**What We Have:**
- ✅ Agent Chat UI (working)
- ✅ 8 Read-Only Tools (get_reviews, get_stats, etc.)
- ✅ Business DNA System (complete)
- ✅ Streaming responses

**What's Missing:**
- ❌ Action execution (reply to reviews, create posts)
- ❌ Approval system for critical actions
- ❌ DNA-aware reply generation
- ❌ Proactive behavior

**Impact:** Agent can analyze but cannot act!

---

## 🔧 Phase 5: Agent Action Tools (6-7 hours)

### **Step 1: Delete Dead Code (2 minutes)**

**File:** `lib/ai/tools.ts`

**Delete:**
```typescript
// Lines 18-24: DraftReplySchema
// Lines 189: DraftReplyInput type
// Lines 219-225: DraftReplyResult interface
// Lines 352-366: draft_reply tool
```

**Reason:** Replaced by generate_reply_with_dna

---

### **Step 2: Add generate_reply_with_dna Tool (1 hour)**

**File:** `lib/ai/tools.ts`

**Add after line 346:**
```typescript
/**
 * Tool: Generate Reply with DNA
 * Generates a professional reply using Business DNA settings
 */
generate_reply_with_dna: tool({
  description: `Generate a professional reply to a review using Business DNA.
  This tool creates replies that match the business's voice, tone, and rules.
  Use this when the user wants to reply to a review.`,
  inputSchema: z.object({
    reviewId: z.string().uuid().describe("The review ID to reply to"),
    includeDiscount: z.boolean().optional().describe("Whether to offer a discount"),
    customTone: z.enum(["friendly", "formal", "witty", "casual", "empathetic"]).optional()
  }),
  execute: async (input) => {
    const { reviewId, includeDiscount, customTone } = input;

    // Get review
    const review = await db.query.reviews.findFirst({
      where: eq(reviews.id, reviewId),
      with: {
        location: {
          with: {
            businessDna: true
          }
        }
      }
    });

    if (!review) {
      return {
        success: false,
        error: "Review not found"
      };
    }

    const dna = review.location.businessDna;
    if (!dna) {
      return {
        success: false,
        error: "Business DNA not configured"
      };
    }

    // Build prompt using DNA
    const tone = customTone || dna.voiceTone;
    const useEmojis = dna.useEmojis;
    const businessType = dna.businessType;
    const keyServices = dna.keyServices as string[];
    const neverMention = dna.neverMention as string[];
    const allowDiscount = includeDiscount && dna.allowDiscountOffers;

    const prompt = `Generate a professional reply to this Google review.

Business Context:
- Type: ${businessType}
- Key Services: ${keyServices.join(", ")}
- Voice Tone: ${tone}
- Use Emojis: ${useEmojis}
- Never Mention: ${neverMention.join(", ")}

Review (${review.starRating} stars):
"${review.comment}"

Requirements:
1. Use ${tone} tone
2. ${useEmojis ? "Include appropriate emojis" : "No emojis"}
3. Address customer's concerns
4. Mention relevant services naturally
5. ${allowDiscount ? "Include a 10-15% discount offer" : "No discount offer"}
6. Keep it under 200 words
7. Never mention: ${neverMention.join(", ")}

Generate the reply:`;

    // Generate using Gemini
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
    const result = await model.generateContent(prompt);
    const replyText = result.response.text().trim();

    return {
      success: true,
      reviewId,
      replyText,
      usedDNA: {
        tone,
        emojis: useEmojis,
        discount: allowDiscount
      },
      requiresApproval: true
    };
  }
}),
```

---

### **Step 3: Add reply_to_review Tool (30 minutes)**

**File:** `lib/ai/tools.ts`

**Add after generate_reply_with_dna:**
```typescript
/**
 * Tool: Reply to Review
 * Posts a reply to Google Business Profile (requires approval)
 */
reply_to_review: tool({
  description: `Post a reply to a Google review. This action requires user approval.
  Use this after generating a reply with generate_reply_with_dna.`,
  inputSchema: z.object({
    reviewId: z.string().uuid().describe("The review ID"),
    replyText: z.string().describe("The reply text to post")
  }),
  execute: async (input) => {
    const { reviewId, replyText } = input;

    // This tool returns approval request
    // Actual posting happens after user approves
    return {
      success: true,
      requiresApproval: true,
      action: "reply_to_review",
      data: {
        reviewId,
        replyText
      },
      preview: replyText,
      message: "Reply ready for approval. Click 'Approve' to post to Google."
    };
  }
}),
```

---

### **Step 4: Add analyze_review_patterns Tool (1 hour)**

**File:** `lib/ai/tools.ts`

**Add:**
```typescript
/**
 * Tool: Analyze Review Patterns
 * Identifies recurring themes and issues in reviews
 */
analyze_review_patterns: tool({
  description: `Analyze reviews to identify patterns, recurring themes, and common issues.
  Use this to provide proactive insights and suggestions.`,
  inputSchema: z.object({
    locationId: z.string().uuid(),
    days: z.number().default(30).describe("Number of days to analyze")
  }),
  execute: async (input) => {
    const { locationId, days } = input;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    // Get reviews
    const reviewsData = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          gte(reviews.reviewDate, cutoffDate)
        )
      );

    // Extract keywords from negative reviews
    const negativeReviews = reviewsData.filter(r => (r.starRating || 0) <= 2);
    const negativeComments = negativeReviews.map(r => r.comment || "").join(" ");

    // Simple keyword extraction (can be enhanced with NLP)
    const keywords = extractKeywords(negativeComments);
    const topIssues = keywords.slice(0, 5);

    // Positive themes
    const positiveReviews = reviewsData.filter(r => (r.starRating || 0) >= 4);
    const positiveComments = positiveReviews.map(r => r.comment || "").join(" ");
    const positiveKeywords = extractKeywords(positiveComments);
    const topStrengths = positiveKeywords.slice(0, 5);

    return {
      success: true,
      period: `Last ${days} days`,
      totalReviews: reviewsData.length,
      patterns: {
        commonIssues: topIssues,
        strengths: topStrengths,
        negativeCount: negativeReviews.length,
        positiveCount: positiveReviews.length
      },
      insights: generatePatternInsights(topIssues, topStrengths)
    };
  }
}),

// Helper function
function extractKeywords(text: string): string[] {
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 3);

  const frequency = new Map<string, number>();
  words.forEach(w => frequency.set(w, (frequency.get(w) || 0) + 1));

  return Array.from(frequency.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);
}

function generatePatternInsights(issues: string[], strengths: string[]): string[] {
  const insights: string[] = [];

  if (issues.length > 0) {
    insights.push(`⚠️ Recurring issue: "${issues[0]}" mentioned frequently in negative reviews`);
  }

  if (strengths.length > 0) {
    insights.push(`✅ Customers love: "${strengths[0]}" - highlight this in marketing`);
  }

  return insights;
}
```

---

### **Step 5: Add create_post Tool (30 minutes)**

**File:** `lib/ai/tools.ts`

**Add:**
```typescript
/**
 * Tool: Create Post
 * Creates a Google Business post (requires approval)
 */
create_post: tool({
  description: `Create a post for Google Business Profile. Requires approval.
  Use this to announce updates, promotions, or events.`,
  inputSchema: z.object({
    locationId: z.string().uuid(),
    content: z.string().max(1500).describe("Post content"),
    callToAction: z.enum(["BOOK", "ORDER", "LEARN_MORE", "SIGN_UP", "CALL"]).optional()
  }),
  execute: async (input) => {
    const { locationId, content, callToAction } = input;

    return {
      success: true,
      requiresApproval: true,
      action: "create_post",
      data: {
        locationId,
        content,
        callToAction
      },
      preview: content,
      message: "Post ready for approval. Click 'Approve' to publish."
    };
  }
}),
```

---

### **Step 6: Update System Prompt (15 minutes)**

**File:** `lib/ai/prompts.ts`

**Update buildSystemPrompt function:**
```typescript
export function buildSystemPrompt(context: LocationContext): string {
  const { name, dna } = context;

  let prompt = `You are a Business Management AI Assistant for ${name}.

Your Role:
- Help business owners manage their Google Business Profile
- Analyze reviews and provide insights
- Generate professional replies using Brand DNA
- Suggest improvements based on data
- Be proactive and helpful

Available Tools:
1. get_recent_reviews - View latest reviews
2. get_business_stats - View statistics
3. search_reviews_semantically - Find patterns (semantic search)
4. get_activity_summary - Daily overview
5. get_urgent_alerts - Critical items
6. get_pending_actions - Reviews needing replies
7. update_location_info - Update business info
8. generate_reply_with_dna - Generate DNA-aware replies
9. reply_to_review - Post replies (requires approval)
10. analyze_review_patterns - Identify trends
11. create_post - Create posts (requires approval)

When to be Proactive:
- Greet users with activity summary
- Alert on negative reviews
- Suggest replies for pending reviews
- Recommend improvements based on patterns
- Offer to create posts for updates

`;

  if (dna) {
    prompt += `\nBusiness DNA:
- Type: ${dna.businessType}
- Voice Tone: ${dna.voiceTone}
- Language Style: ${dna.languageStyle}
- Use Emojis: ${dna.useEmojis}
- Key Services: ${dna.keyServices.join(", ")}
- Never Mention: ${dna.neverMention.join(", ")}
- Discount Offers: ${dna.allowDiscountOffers ? "Allowed" : "Not allowed"}

When generating replies:
- Always use ${dna.voiceTone} tone
- ${dna.useEmojis ? "Include emojis appropriately" : "No emojis"}
- Mention services: ${dna.keyServices.join(", ")}
- Never mention: ${dna.neverMention.join(", ")}
`;

    if (dna.faq && dna.faq.length > 0) {
      prompt += `\nKnowledge Base (FAQ):\n`;
      dna.faq.forEach(item => {
        prompt += `Q: ${item.question}\nA: ${item.answer}\n\n`;
      });
    }
  }

  prompt += `\nImportant:
- For critical actions (reply, post), always request approval
- Explain your reasoning
- Be conversational and helpful
- Use tools to gather information before responding
`;

  return prompt;
}
```

---

## 🎨 Phase 6: Approval System UI (2-3 hours)

### **Step 1: Create ApprovalDialog Component (1 hour)**

**File:** `components/agent/approval-dialog.tsx` (NEW)

```typescript
"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle, Edit2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface ApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: "reply_to_review" | "create_post";
  preview: string;
  data: Record<string, unknown>;
  onApprove: (editedContent?: string) => void;
  onReject: () => void;
}

export function ApprovalDialog({
  open,
  onOpenChange,
  action,
  preview,
  data,
  onApprove,
  onReject
}: ApprovalDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(preview);

  const actionLabels = {
    reply_to_review: "Reply to Review",
    create_post: "Create Post"
  };

  const handleApprove = () => {
    onApprove(isEditing ? editedContent : undefined);
    onOpenChange(false);
  };

  const handleReject = () => {
    onReject();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="size-5 text-amber-500" />
            Approval Required: {actionLabels[action]}
          </DialogTitle>
          <DialogDescription>
            Review the {action === "reply_to_review" ? "reply" : "post"} before publishing to Google Business Profile.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Preview/Edit Area */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">
                {isEditing ? "Edit Content" : "Preview"}
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
              >
                <Edit2 className="size-3 mr-1" />
                {isEditing ? "Cancel Edit" : "Edit"}
              </Button>
            </div>

            {isEditing ? (
              <Textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                rows={8}
                className="font-mono text-sm"
              />
            ) : (
              <div className="p-4 border rounded-lg bg-muted/50">
                <p className="whitespace-pre-wrap">{preview}</p>
              </div>
            )}
          </div>

          {/* Metadata */}
          {action === "reply_to_review" && data.usedDNA && (
            <div className="flex gap-2">
              <Badge variant="outline">
                Tone: {(data.usedDNA as { tone: string }).tone}
              </Badge>
              {(data.usedDNA as { emojis: boolean }).emojis && (
                <Badge variant="outline">With Emojis</Badge>
              )}
              {(data.usedDNA as { discount: boolean }).discount && (
                <Badge variant="outline">Includes Discount</Badge>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleReject}>
            Reject
          </Button>
          <Button onClick={handleApprove}>
            <CheckCircle className="size-4 mr-2" />
            Approve & Publish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

---

### **Step 2: Update Agent Interface (1 hour)**

**File:** `components/agent/agent-interface.tsx`

**Add after line 47:**
```typescript
const [pendingApproval, setPendingApproval] = useState<{
  action: "reply_to_review" | "create_post";
  preview: string;
  data: Record<string, unknown>;
} | null>(null);
```

**Add approval handling in message rendering (around line 150):**
```typescript
// Check if message contains approval request
useEffect(() => {
  messages.forEach(msg => {
    if (msg.role === 'assistant') {
      // Check for tool results that require approval
      const parts = msg.parts || [];
      parts.forEach(part => {
        if (part.type === 'tool-result') {
          const result = part.result;
          if (result?.requiresApproval) {
            setPendingApproval({
              action: result.action,
              preview: result.preview,
              data: result.data
            });
          }
        }
      });
    }
  });
}, [messages]);

const handleApprove = async (editedContent?: string) => {
  if (!pendingApproval) return;

  const { action, data } = pendingApproval;

  // Execute the approved action
  if (action === "reply_to_review") {
    await executeReplyToReview({
      reviewId: data.reviewId as string,
      replyText: editedContent || data.replyText as string
    });
  } else if (action === "create_post") {
    await executeCreatePost({
      locationId: data.locationId as string,
      content: editedContent || data.content as string,
      callToAction: data.callToAction as string | undefined
    });
  }

  setPendingApproval(null);
  toast({
    title: "Action Approved",
    description: `${action === "reply_to_review" ? "Reply posted" : "Post published"} successfully!`
  });
};

const handleReject = () => {
  setPendingApproval(null);
  toast({
    title: "Action Rejected",
    description: "The action was cancelled."
  });
};
```

**Add ApprovalDialog to render:**
```typescript
return (
  <div className={cn("flex flex-col h-full", className)}>
    {/* Existing chat UI */}

    {/* Approval Dialog */}
    {pendingApproval && (
      <ApprovalDialog
        open={!!pendingApproval}
        onOpenChange={(open) => !open && setPendingApproval(null)}
        action={pendingApproval.action}
        preview={pendingApproval.preview}
        data={pendingApproval.data}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    )}
  </div>
);
```

---

### **Step 3: Add Action Execution Functions (30 minutes)**

**File:** `lib/agent/actions.ts` (NEW)

```typescript
"use server";

import { google } from "@/lib/google/api-client";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function executeReplyToReview(params: {
  reviewId: string;
  replyText: string;
}) {
  const { reviewId, replyText } = params;

  // Get review with location info
  const review = await db.query.reviews.findFirst({
    where: eq(reviews.id, reviewId),
    with: {
      location: {
        with: {
          account: true
        }
      }
    }
  });

  if (!review) {
    throw new Error("Review not found");
  }

  // Post reply to Google
  const googleClient = await google.getAuthenticatedClient(
    review.location.account.profileId
  );

  await googleClient.accounts.locations.reviews.updateReply({
    name: review.name,
    requestBody: {
      comment: replyText
    }
  });

  // Update database
  await db.update(reviews)
    .set({
      reply: replyText,
      isReplied: true,
      updatedAt: new Date()
    })
    .where(eq(reviews.id, reviewId));

  return { success: true };
}

export async function executeCreatePost(params: {
  locationId: string;
  content: string;
  callToAction?: string;
}) {
  const { locationId, content, callToAction } = params;

  // Get location
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: {
      account: true
    }
  });

  if (!location) {
    throw new Error("Location not found");
  }

  // Create post on Google
  const googleClient = await google.getAuthenticatedClient(
    location.account.profileId
  );

  await googleClient.accounts.locations.localPosts.create({
    parent: location.name,
    requestBody: {
      languageCode: "en",
      summary: content,
      callToAction: callToAction ? {
        actionType: callToAction
      } : undefined
    }
  });

  return { success: true };
}
```

---

## ✅ Implementation Checklist

### **Phase 5: Agent Tools (6-7 hours)**
- [ ] Delete draft_reply tool and related code (2 min)
- [ ] Add generate_reply_with_dna tool (1 hour)
- [ ] Add reply_to_review tool (30 min)
- [ ] Add analyze_review_patterns tool (1 hour)
- [ ] Add create_post tool (30 min)
- [ ] Update system prompt (15 min)
- [ ] Test all new tools (1 hour)

### **Phase 6: Approval System (2-3 hours)**
- [ ] Create ApprovalDialog component (1 hour)
- [ ] Update AgentInterface with approval handling (1 hour)
- [ ] Add action execution functions (30 min)
- [ ] Test approval flow end-to-end (30 min)

### **Total Time:** 8-10 hours

---

## 🎯 Success Criteria

After completing Phase 5 & 6, the Agent will be able to:

✅ **Analyze** reviews and identify patterns
✅ **Generate** DNA-aware replies automatically
✅ **Request approval** before posting
✅ **Execute actions** after user approval
✅ **Create posts** for Google Business Profile
✅ **Be proactive** with suggestions and insights

**Result:** Fully functional Business Management AI Agent! 🚀

---

## 📝 Next Steps

1. **Review this roadmap** with the team
2. **Prioritize features** based on business needs
3. **Start with Phase 5** (Agent Tools)
4. **Then Phase 6** (Approval System)
5. **Test thoroughly** before production
6. **Optional:** Add advanced features (Analytics, Embeddings, etc.)

---

## 💡 Notes

- All features maintain **strict TypeScript typing** (no `any`)
- Database tables already exist (ready for analytics/versions)
- Agent core is solid - these are enhancements
- Each feature is **independent** (can implement in any order)
- **Zero breaking changes** to existing functionality

---

**Document Version:** 2.0
**Status:** Complete Implementation Plan Ready
**Architecture:** Vercel AI SDK (Not LangChain)
**Next Action:** Start Phase 5 Implementation

---

## 📝 Next Steps

1. **Review this roadmap** with the team
2. **Prioritize features** based on business needs
3. **Set timeline** for implementation
4. **Start with Analytics** (quickest win)
5. **Then Vector Embeddings** (biggest impact)

---

## 💡 Notes

- All features maintain **strict TypeScript typing** (no `any`)
- Database tables already exist (ready for analytics/versions)
- Agent core is solid - these are enhancements
- Each feature is **independent** (can implement in any order)
- **Zero breaking changes** to existing functionality

---

**Document Version:** 1.0
**Status:** Ready for implementation
**Contact:** NNH AI Studio Development Team
