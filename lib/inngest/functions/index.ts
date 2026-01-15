// lib/inngest/functions/index.ts
export { cronScheduler } from "./cron-scheduler";
export { syncLocations } from "./sync-locations";
export { syncReviews } from "./sync-reviews";
export { syncLocationMedia } from "./sync-media";
export { syncOrchestrator } from "./sync-orchestrator";
export { syncLocationDna } from "./sync-location-dna";
export { syncLocationKb } from "./sync-location-kb";
export { processReviewsAI } from "./ai-processor";
export { publishPost, handleScheduledPost, deletePost } from "./post-publisher";
export { syncPosts } from "./sync-posts";
export { processMemoryLearning } from "./memory-processor";
export { analyzeReviewJob, batchAnalyzeReviews } from "./review-analyzer";
export { batchGenerateReplies } from "./batch-reply";
// Phase 3: Autonomous Agent
export {
  autonomousAgentScheduler,
  autonomousLocationCheck,
  autonomousActionExecutor,
  triggerAutonomousCheck,
  handleNewReview,
} from "./autonomous-agent";

// Phase 4: Predictive Intelligence
export {
  recordHistoricalMetricsJob,
  recordLocationMetrics,
  generateDailyPredictionsJob,
  generateLocationPredictions,
  evaluatePredictionsJob,
  triggerPredictionGeneration,
} from "./predictions";

// Phase 5: Competitive Intelligence
export {
  competitorSyncScheduler,
  syncCompetitor,
  generateInsights,
  triggerCompetitorSync,
  weeklyInsightsGeneration,
} from "./competitive";

// Phase 6: Notifications
export {
  processNotification,
  dailyDigestScheduler,
  sendDailyDigest,
  cleanupOldNotifications,
} from "./notifications";

// Phase 7: Embedding Processor
export {
  embeddingProcessorScheduler,
  processTableEmbeddings,
  triggerEmbeddingProcessing,
} from "./embedding-processor";

// Phase 8: Overview Automation
export { generateDailyBrief } from "./generate-daily-brief";
export {
  generateReviewDraft,
  urgentReviewAlert,
  generateDailyPostSuggestions,
  generateSinglePostSuggestion,
  overviewDailyDigestScheduler,
  sendOverviewDailyDigest,
} from "./overview-automation";

// Admin: System Health Monitoring
export { monitorSystemHealth } from "./monitor-system-health";
export { cleanupOldLogs } from "./cleanup-old-logs";
export { sendCriticalAlert } from "./send-critical-alert";
export { sendDailySummary } from "./send-daily-summary";
