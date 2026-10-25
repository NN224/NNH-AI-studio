export interface StarterTemplate {
  id: string;
  minRating: number;
  maxRating: number;
  starOnly: boolean;
  content: { ar: string; en: string };
}

/** Built-in reply texts approved by the owner (.scratch/reviews/starter-templates.md). */
export const STARTER_TEMPLATES: readonly StarterTemplate[] = [
  {
    id: "starter-t1",
    minRating: 4,
    maxRating: 5,
    starOnly: false,
    content: {
      ar: "شكرًا لك {{first_name}} على كلماتك الجميلة. يسعدنا أنك قضيت وقتًا ممتعًا في {{business_name}}، ونتطلع إلى استقبالك مجددًا قريبًا.",
      en: "Thank you, {{first_name}}, for your kind words. We're glad you had a great time at {{business_name}} and look forward to welcoming you back soon.",
    },
  },
  {
    id: "starter-t2",
    minRating: 4,
    maxRating: 5,
    starOnly: false,
    content: {
      ar: "{{first_name}}، سعدنا كثيرًا بتقييمك. ملاحظاتك تعني الكثير لفريقنا، وننتظر زيارتك القادمة.",
      en: "{{first_name}}, we really appreciate your review. Your feedback means a lot to our team, and we can't wait for your next visit.",
    },
  },
  {
    id: "starter-t3",
    minRating: 4,
    maxRating: 5,
    starOnly: false,
    content: {
      ar: "شكرًا لمشاركتك تجربتك يا {{first_name}}. سننقل كلماتك إلى الفريق، فهي أكبر دافع لنا لتقديم الأفضل دائمًا.",
      en: "Thanks for sharing your experience, {{first_name}}. We'll pass your words on to the team; they're what keeps us doing our best.",
    },
  },
  {
    id: "starter-t4",
    minRating: 4,
    maxRating: 5,
    starOnly: true,
    content: {
      ar: "شكرًا على تقييمك! يسعدنا استقبالك مجددًا قريبًا.",
      en: "Thank you for your rating! We'd love to see you again soon.",
    },
  },
  {
    id: "starter-t5",
    minRating: 4,
    maxRating: 5,
    starOnly: true,
    content: {
      ar: "شكرًا لك على التقييم الرائع. نتطلع إلى زيارتك القادمة في {{business_name}}.",
      en: "Thank you for the great rating. We look forward to your next visit to {{business_name}}.",
    },
  },
  {
    id: "starter-t6",
    minRating: 3,
    maxRating: 3,
    starOnly: false,
    content: {
      ar: "شكرًا لك {{first_name}} على تقييمك. يسعدنا أن جوانب من زيارتك نالت إعجابك، ونودّ أن نعرف ما الذي كان يمكن أن يجعلها أفضل حتى نحسّنه في زيارتك القادمة.",
      en: "Thank you for your review, {{first_name}}. We're glad parts of your visit worked for you, and we'd love to know what would have made it better so we can improve it next time.",
    },
  },
  {
    id: "starter-t7",
    minRating: 3,
    maxRating: 3,
    starOnly: false,
    content: {
      ar: "نقدّر ملاحظاتك يا {{first_name}}. نعمل باستمرار على تحسين تجربة ضيوفنا، ونأمل أن نراك قريبًا لنقدّم لك تجربة أفضل.",
      en: "We appreciate your feedback, {{first_name}}. We're always working to improve our guests' experience and hope to see you again soon for a better visit.",
    },
  },
  {
    id: "starter-t8",
    minRating: 1,
    maxRating: 2,
    starOnly: false,
    content: {
      ar: "{{first_name}}، نأسف لأن تجربتك لم تكن بالمستوى الذي نسعى إليه. نأخذ ملاحظاتك بجدية، ونرجو أن تتواصل معنا عبر رقم الهاتف أو البريد الإلكتروني المذكورين في ملفنا على Google حتى نتمكن من معالجة الأمر.",
      en: "{{first_name}}, we're sorry your experience wasn't what we aim for. We take your feedback seriously; please contact us through the phone number or email on our Google profile so we can put it right.",
    },
  },
  {
    id: "starter-t9",
    minRating: 1,
    maxRating: 2,
    starOnly: false,
    content: {
      ar: "شكرًا لأنك أخبرتنا يا {{first_name}}، ونعتذر عمّا حدث. شاركنا ملاحظاتك مع الإدارة، ونودّ أن نسمع منك مباشرة لنفهم ما جرى ونمنع تكراره.",
      en: "Thank you for telling us, {{first_name}}, and we apologise for what happened. We've shared your feedback with management and would like to hear from you directly to understand what went wrong and stop it happening again.",
    },
  },
  {
    id: "starter-t10",
    minRating: 1,
    maxRating: 2,
    starOnly: true,
    content: {
      ar: "نأسف لأن زيارتك لم تكن كما توقعت. يسعدنا أن تخبرنا بما حدث عبر وسائل التواصل في ملفنا على Google حتى نتمكن من التحسين.",
      en: "We're sorry your visit didn't meet your expectations. Please tell us what happened through the contact details on our Google profile so we can improve.",
    },
  },
];

/** Starters for this rating; for a star-only review the star-only ones come first. */
export function pickStarterTemplates(
  rating: number,
  hasComment: boolean,
): StarterTemplate[] {
  const band = STARTER_TEMPLATES.filter(
    (t) => rating >= t.minRating && rating <= t.maxRating,
  );
  const wantStarOnly = !hasComment;
  return [
    ...band.filter((t) => t.starOnly === wantStarOnly),
    ...band.filter((t) => t.starOnly !== wantStarOnly),
  ];
}

const NAME = "\\{\\{first_name\\}\\}";
const BUSINESS = "\\{\\{business_name\\}\\}";

function dropName(text: string): string {
  return text
    .replace(new RegExp(`^${NAME}\\s*[،,]\\s*`), "")
    .replace(new RegExp(`,\\s*${NAME}\\s*,`, "g"), "")
    .replace(new RegExp(`,\\s*${NAME}(?=[.!?])`, "g"), "")
    .replace(new RegExp(`\\s+يا ${NAME}`, "g"), "")
    .replace(new RegExp(`\\s*${NAME}`, "g"), "");
}

/** Fills {{first_name}} / {{business_name}}; a missing value is removed together with its glue words and commas. */
// Google shows these instead of a real name; greeting "A" or "Anonymous" reads wrong.
const NO_NAME = new Set([
  "a google user",
  "anonymous",
  "مستخدم google",
  "مستخدم من google",
]);

/** First name to greet the reviewer with, or undefined when Google gives no real name. */
export function reviewerFirstName(
  reviewerName: string | null | undefined,
): string | undefined {
  const name = (reviewerName ?? "").trim();
  if (name === "" || NO_NAME.has(name.toLowerCase())) return undefined;
  return name.split(/\s+/)[0];
}

export function fillStarterTemplate(
  text: string,
  values: { firstName?: string; businessName?: string },
): string {
  const firstName = values.firstName?.trim() ?? "";
  const businessName = values.businessName?.trim() ?? "";
  let out = text;
  out =
    firstName === ""
      ? dropName(out)
      : out.split("{{first_name}}").join(firstName);
  out =
    businessName === ""
      ? out
          .replace(new RegExp(`\\s+(?:في|at|to)\\s+${BUSINESS}`, "g"), "")
          .replace(new RegExp(`\\s*${BUSINESS}`, "g"), "")
      : out.split("{{business_name}}").join(businessName);
  out = out
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,،!?])/g, "$1")
    .trim();
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/** Starter language: Arabic when the comment has Arabic letters, English for other text, else the UI locale. */
export function replyLanguageFor(
  comment: string | null | undefined,
  uiLocale: string,
): "ar" | "en" {
  const text = (comment ?? "").trim();
  if (text === "") return uiLocale === "ar" ? "ar" : "en";
  return /[؀-ۿ]/.test(text) ? "ar" : "en";
}
