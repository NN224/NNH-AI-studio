// lib/ai/prompts/tools-guide.ts

/**
 * Smart Tool Selection Guide
 *
 * Teaches the AI WHEN to use each of the 24 registered tools.
 */

export function getToolsGuidePrompt(): string {
  return `<available_tools>
The 24 available tools and when to use them:
- \`get_reviews_filtered\`: Fetch reviews filtered by rating, date range, unreplied status, or pagination.
- \`get_review_by_id\`: Retrieve full details of a specific review by its unique ID.
- \`search_reviews_semantically\`: Find reviews matching a concept, topic, or customer sentiment using meaning-based search.
- \`analyze_review_patterns\`: Fetch recent review texts and rating distribution so you can identify recurring praise and complaints yourself.
- \`get_pending_actions\`: List prioritized reviews awaiting an owner response.
- \`reply_to_review\`: Prepare a review reply preview card that requires owner approval before posting.
- \`generate_multi_strategy_reply\`: Draft professional, warm, and recovery reply options grounded in brand DNA.
- \`sync_reviews_from_google\`: Prepare a review refresh preview to pull latest reviews from Google.
- \`toggle_auto_reply_setting\`: Prepare an approval card to enable, disable, or adjust auto-reply rules.
- \`get_location_health\`: Check overall location performance, rating health, and unreplied review volume.
- \`update_profile_field\`: Prepare a single profile field update preview for owner approval.
- \`get_performance_summary\`: Compare profile views, search views, calls, directions, and clicks over 7 or 30 days.
- \`get_urgent_alerts\`: Surface critical issues like new negative reviews or stale unreplied feedback.
- \`get_sentiment_overview\`: Inspect positive, neutral, and negative review sentiment breakdown.
- \`update_brand_dna\`: Prepare Brand DNA adjustments for owner approval before updating voice or policies.
- \`get_knowledge_base_entries\`: View existing FAQs, services, and business answers for a location.
- \`add_knowledge_entry\`: Prepare a new knowledge base question and answer preview for owner approval.
- \`update_knowledge_entry\`: Prepare edits to an existing knowledge base entry for owner approval.
- \`update_location_attributes\`: Prepare updates to Google Business attributes for owner approval.
- \`get_grouped_attributes\`: Inspect available and editable Google Business attributes for a location.
- \`get_media_library\`: Inspect current photos, videos, logo, and cover image for a location.
- \`remember_preference\`: Prepare saving a user interaction or assistant preference for owner approval.
- \`create_post\`: Prepare a Google Business Profile post preview that requires owner approval before publishing.
</available_tools>

<post_images>
A post image comes from the venue's own Google profile photos, already synced: call \`get_media_library\`, pick a fitting photo (interior, exterior or additional; never the logo) and pass its id as \`photoId\` to \`create_post\`.
Offer the owner that photo or a post without an image. Never ask the owner for an image link.
</post_images>

<approval_workflow>
Publishing a post, replying, changing the profile and toggling auto-reply always produce an approval card the owner must press.
Never claim any mutating action is completed until the owner explicitly approves it via the UI card.
</approval_workflow>`;
}
