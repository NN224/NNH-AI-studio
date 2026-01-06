/**
 * Pre-compute Intent Embeddings Script
 *
 * This script generates embeddings for all intent examples and saves them to a JSON file.
 * This eliminates the ~10 second cold start when the first user request is made.
 *
 * Run: npx tsx scripts/generate-intent-embeddings.ts
 */

// Load environment variables first
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { GoogleGenerativeAI } from "@google/generative-ai";
import * as fs from "fs";
import * as path from "path";

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!);

// Types
type AgentType = "overview" | "reviews" | "posts" | "insights" | "profile" | "knowledge-base";

interface IntentExample {
  text: string;
  embedding?: number[];
}

interface IntentDefinition {
  agent: AgentType;
  description: string;
  examples: IntentExample[];
  keywords: string[];
}

interface PrecomputedIntent {
  examples: Array<{ text: string; embedding: number[] }>;
  averageEmbedding: number[];
}

interface PrecomputedEmbeddings {
  version: string;
  generatedAt: string;
  model: string;
  dimensions: number;
  intents: Record<AgentType, PrecomputedIntent>;
}

// Intent definitions (copied from semantic-router.ts)
const INTENT_DEFINITIONS: IntentDefinition[] = [
  {
    agent: "reviews",
    description: "Customer reviews, feedback, replies, ratings, complaints",
    examples: [
      { text: "show me the latest reviews" },
      { text: "reply to this review" },
      { text: "what are customers saying about us" },
      { text: "help me respond to negative feedback" },
      { text: "draft a reply for the 1-star review" },
      { text: "what do people complain about" },
      { text: "show unreplied reviews" },
      { text: "customer complaints analysis" },
      { text: "how can I improve my rating" },
      { text: "search reviews about service" },
      { text: "شوفني الريفيوهات الجديدة" },
      { text: "رد على هاد الريفيو" },
      { text: "شو بحكوا الزباين عنا" },
      { text: "ساعدني أرد على الشكوى" },
      { text: "اكتبلي رد للريفيو السلبي" },
      { text: "شو الشكاوي الأكثر" },
      { text: "الريفيوهات اللي ما رديت عليها" },
      { text: "بدي أحسن التقييم" },
    ],
    keywords: [],
  },
  {
    agent: "posts",
    description: "Creating content, social posts, updates, offers, events",
    examples: [
      { text: "create a new post" },
      { text: "help me write an announcement" },
      { text: "make a post about our new hours" },
      { text: "create an offer post with discount" },
      { text: "schedule a post for tomorrow" },
      { text: "what should I post about" },
      { text: "show me recent posts" },
      { text: "create event announcement" },
      { text: "write promotional content" },
      { text: "اعملي بوست جديد" },
      { text: "ساعدني أكتب إعلان" },
      { text: "بوست عن ساعات العمل الجديدة" },
      { text: "اعمل عرض خصم" },
      { text: "شو أنشر اليوم" },
      { text: "شوفني البوستات الأخيرة" },
      { text: "اكتبلي محتوى ترويجي" },
    ],
    keywords: [],
  },
  {
    agent: "insights",
    description: "Analytics, performance, trends, statistics, reports",
    examples: [
      { text: "how is my business doing" },
      { text: "show me analytics" },
      { text: "what are the trends" },
      { text: "performance report" },
      { text: "compare this month to last month" },
      { text: "what's improving" },
      { text: "where should I focus" },
      { text: "business statistics" },
      { text: "review trends analysis" },
      { text: "كيف البزنس ماشي" },
      { text: "شوفني الإحصائيات" },
      { text: "شو التوجهات" },
      { text: "تقرير الأداء" },
      { text: "قارن هالشهر بالشهر اللي فات" },
      { text: "شو عم يتحسن" },
      { text: "وين لازم أركز" },
    ],
    keywords: [],
  },
  {
    agent: "profile",
    description: "Business information, hours, description, categories, attributes",
    examples: [
      { text: "update my business description" },
      { text: "change business hours" },
      { text: "edit profile information" },
      { text: "add business attributes" },
      { text: "optimize my profile" },
      { text: "what categories should I use" },
      { text: "update contact information" },
      { text: "improve my business description" },
      { text: "حدث وصف البزنس" },
      { text: "غير ساعات العمل" },
      { text: "عدل معلومات البروفايل" },
      { text: "حسن البروفايل تبعي" },
      { text: "شو الفئات اللي لازم أستخدم" },
      { text: "حدث معلومات التواصل" },
    ],
    keywords: [],
  },
  {
    agent: "knowledge-base",
    description: "FAQs, policies, business information, questions and answers",
    examples: [
      { text: "what's our refund policy" },
      { text: "add FAQ entry" },
      { text: "search knowledge base" },
      { text: "update policy information" },
      { text: "what are our business policies" },
      { text: "add question and answer" },
      { text: "find information about returns" },
      { text: "شو سياسة الاسترجاع" },
      { text: "ضيف سؤال وجواب" },
      { text: "ابحث بقاعدة المعلومات" },
      { text: "شو سياسات البزنس" },
      { text: "معلومات عن الإرجاع" },
    ],
    keywords: [],
  },
  {
    agent: "overview",
    description: "General questions, greetings, dashboard, summary, navigation",
    examples: [
      { text: "hello" },
      { text: "hi" },
      { text: "good morning" },
      { text: "what's new" },
      { text: "give me a summary" },
      { text: "what should I focus on today" },
      { text: "help me" },
      { text: "what can you do" },
      { text: "overview of my business" },
      { text: "anything urgent" },
      { text: "مرحبا" },
      { text: "صباح الخير" },
      { text: "شو الجديد" },
      { text: "اعطيني ملخص" },
      { text: "شو لازم أعمل اليوم" },
      { text: "ساعدني" },
      { text: "شو بتقدر تعمل" },
      { text: "نظرة عامة" },
      { text: "في شي مستعجل" },
    ],
    keywords: [],
  },
];

// Generate embedding for a single text
async function generateEmbedding(text: string): Promise<number[]> {
  const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
  const result = await model.embedContent(text);
  return result.embedding.values;
}

// Calculate average of multiple embeddings
function calculateAverageEmbedding(embeddings: number[][]): number[] {
  if (embeddings.length === 0) return [];

  const dimensions = embeddings[0].length;
  const average = new Array(dimensions).fill(0);

  for (const embedding of embeddings) {
    for (let i = 0; i < dimensions; i++) {
      average[i] += embedding[i];
    }
  }

  for (let i = 0; i < dimensions; i++) {
    average[i] /= embeddings.length;
  }

  return average;
}

// Main function
async function main() {
  console.log("🚀 Starting Intent Embeddings Generation...\n");

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.error("❌ GOOGLE_GENERATIVE_AI_API_KEY is not set!");
    process.exit(1);
  }

  const result: PrecomputedEmbeddings = {
    version: "1.0",
    generatedAt: new Date().toISOString(),
    model: "text-embedding-004",
    dimensions: 768,
    intents: {} as Record<AgentType, PrecomputedIntent>,
  };

  let totalExamples = 0;
  let processedExamples = 0;

  // Count total examples
  for (const intent of INTENT_DEFINITIONS) {
    totalExamples += intent.examples.length;
  }

  console.log(`📊 Total examples to process: ${totalExamples}\n`);

  // Process each intent
  for (const intent of INTENT_DEFINITIONS) {
    console.log(`\n📁 Processing: ${intent.agent} (${intent.examples.length} examples)`);

    const examplesWithEmbeddings: Array<{ text: string; embedding: number[] }> = [];
    const allEmbeddings: number[][] = [];

    for (const example of intent.examples) {
      try {
        const embedding = await generateEmbedding(example.text);
        examplesWithEmbeddings.push({
          text: example.text,
          embedding,
        });
        allEmbeddings.push(embedding);
        processedExamples++;

        // Progress indicator
        const progress = ((processedExamples / totalExamples) * 100).toFixed(1);
        process.stdout.write(`\r   ✓ ${processedExamples}/${totalExamples} (${progress}%)`);

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 50));
      } catch (error) {
        console.error(`\n   ❌ Failed: "${example.text.slice(0, 30)}..."`, error);
      }
    }

    // Calculate average embedding for this intent
    const averageEmbedding = calculateAverageEmbedding(allEmbeddings);

    result.intents[intent.agent] = {
      examples: examplesWithEmbeddings,
      averageEmbedding,
    };

    console.log(`\n   ✅ ${intent.agent}: ${examplesWithEmbeddings.length} embeddings generated`);
  }

  // Save to file
  const outputPath = path.join(process.cwd(), "lib", "ai", "data", "intent-embeddings.json");

  // Ensure directory exists
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));

  console.log(`\n\n✅ SUCCESS!`);
  console.log(`📄 Saved to: ${outputPath}`);
  console.log(`📊 Total embeddings: ${processedExamples}`);
  console.log(`📐 Dimensions: 768`);
  console.log(`💾 File size: ${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB`);
}

main().catch(console.error);
