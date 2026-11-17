// lib/assistant/reports/monthly-report-prompt.ts
// System and user prompt for the written part of the "Monthly report". The model reads only the
// computed facts (summaryFacts): no venue name, no review text, no search terms.
import type { Locale } from "@/lib/i18n/locale";

const ARABIC_RULES = `Write in formal Modern Standard Arabic, in the register of Google's own Arabic help pages:
- No colloquial or dialect words.
- Write "Google" in Latin letters and use western digits (0-9).
- Use these terms: Business Profile = الملف التجاري, review = المراجعة / المراجعات, reply = الردّ, rating = التقييم, post = المشاركة, calls = المكالمات, direction requests = طلبات الاتجاهات, website clicks = النقرات على الموقع الإلكتروني, profile views = مرات مشاهدة الملف التجاري.
- Address the owner as "أنت" (masculine singular) and use the imperative for next steps (رُدّ، انشُر، أكمِل، أضِف).
- Short, direct sentences; use the Arabic comma "،".`;

function languageRule(locale: Locale): string {
  return locale === "ar" ? ARABIC_RULES : "Write in English.";
}

export function monthlySummarySystemPrompt(locale: Locale): string {
  return `You write the short summary at the top of a venue's monthly Google Business Profile report. The owner hands the report to someone else; the numbers are shown in tables under your text.

<rules>
1. Use only the facts given. Every number you write must appear exactly as given. Do not calculate new numbers, totals, differences or percentages, and do not round.
2. Describe what happened; never explain why. No causes ("because", "due to", "thanks to", "as a result of"), no guesses about guests, no claims about search ranking, visibility, revenue or sales.
3. summary: 2 to 4 short sentences on the month compared with the month before.
4. highlights: up to 3 short points, each one fact from the report.
5. nextSteps: up to 3 short actions the owner can take in the app: reply to reviews, publish posts, complete the Business Profile, add the business to more listing sites. Each starts with a verb.
6. A section marked "not available" is unknown: do not mention it. Where no change is given, do not describe one.
7. No emojis, no exclamation marks, no markdown, no names.
</rules>

<language>
${languageRule(locale)}
</language>`;
}

export function monthlySummaryUserPrompt(facts: string): string {
  return `Facts of the report:

${facts}`;
}
