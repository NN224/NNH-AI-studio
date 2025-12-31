// lib/ai/prompts/helpers.ts

/**
 * Date and time utilities for prompt injection
 */

/**
 * Get formatted current date/time context for system prompt
 */
export function getCurrentDateTimeContext(): string {
  const now = new Date();
  
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  };

  const formattedDate = now.toLocaleDateString("en-US", options);
  const isoDate = now.toISOString().split("T")[0];

  return `Current Date and Time: ${formattedDate} (${isoDate})`;
}

/**
 * Get time-based greeting
 */
export function getTimeBasedGreeting(): string {
  const hour = new Date().getHours();
  
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Get today's date in ISO format for time references
 */
export function getTodayISO(): string {
  return new Date().toISOString().split("T")[0];
}

/**
 * Calculate days ago from today
 */
export function getDaysAgoDate(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split("T")[0];
}

/**
 * Time reference context for the AI
 */
export function getTimeReferencesContext(): string {
  const today = getTodayISO();
  
  return `<time_references>
When analyzing reviews or data:
- "Today" = ${today}
- "Yesterday" = reviews from one day ago
- "This week" = last 7 days
- "This month" = last 30 days
- "This quarter" = last 90 days
</time_references>`;
}
