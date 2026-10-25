export const VENUE = {
  name: "Sample Lounge Dubai",
  rating: 4.8,
  reviews: 145,
  address: "Sheikh Zayed Road, Dubai, United Arab Emirates",
  profileScore: 79,
  needsCount: 3,
};

export interface ReviewDraft {
  id: string;
  reviewer: string;
  stars: number;
  text: string;
  when: string;
  why: string;
  reply: string;
}

export const REVIEW_DRAFTS: readonly ReviewDraft[] = [
  {
    id: "omar",
    reviewer: "Omar K.",
    stars: 2,
    text: "Waited 40 minutes for a table even with a booking.",
    when: "2 days ago",
    why: "Low-star reviews without a reply hurt trust the most.",
    reply:
      "Hi Omar, thank you for telling us. A 40 minute wait with a booking is not the welcome we want for anyone, and we are sorry. We have raised it with the floor team. Please message us and we will make your next visit right.",
  },
  {
    id: "lina",
    reviewer: "Lina S.",
    stars: 5,
    text: "Best rooftop view in the city and lovely staff.",
    when: "3 days ago",
    why: "A quick thank-you keeps happy guests coming back.",
    reply: "Thank you Lina! We are so glad you enjoyed the view. See you soon.",
  },
];

export const POST_DRAFT = {
  why: "No post in 9 days. Profiles that post weekly get more views.",
  text: "Friday night on the rooftop. Skyline views, live DJ and our new cocktail menu. Book your table today.",
};

export const DONE_THIS_WEEK = [
  "Replied to Sara M. (5 stars)",
  "Updated holiday hours for Eid",
];

interface StatRow {
  label: string;
  value: string;
  change: number;
  reason?: string;
  action?: string;
}

export const STATS: readonly StatRow[] = [
  {
    label: "Profile views",
    value: "1,446",
    change: -5,
    reason: "No post in 9 days",
    action: "Draft a post",
  },
  { label: "Searches", value: "980", change: 3 },
  { label: "Calls", value: "64", change: 12 },
  {
    label: "Directions",
    value: "112",
    change: -8,
    reason: "Hours not set for Friday",
    action: "Fix hours",
  },
];

export const SEARCH_TERMS = [
  { term: "night club dubai", impressions: 640, inProfile: true },
  { term: "rooftop bar", impressions: 120, inProfile: false },
  { term: "sheikh zayed road club", impressions: 95, inProfile: true },
  { term: "hip hop night", impressions: 60, inProfile: false },
  { term: "ladies night dubai", impressions: 45, inProfile: true },
] as const;

export type PostKind = "post" | "offer" | "photo";
export const POST_DAYS: Readonly<Record<number, PostKind>> = {
  13: "post",
  14: "photo",
  21: "offer",
};
export const DRAFT_DAYS: readonly number[] = [26, 28, 30];
export const TODAY = 25;
