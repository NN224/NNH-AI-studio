export type IdeaLanguage = "ar" | "en";

export interface ReadyPostIdea {
  id: string;
  topicType: "STANDARD" | "EVENT" | "OFFER";
  /** Value of the form's action-button select. */
  cta: "NONE" | "BOOK" | "LEARN_MORE" | "CALL";
  title: Record<IdeaLanguage, string>;
  content: Record<IdeaLanguage, string>;
}

/** Built-in post texts approved by the owner (.scratch/posts/ready-post-ideas.md). */
export const READY_POST_IDEAS: readonly ReadyPostIdea[] = [
  {
    id: "p1",
    topicType: "STANDARD",
    cta: "BOOK",
    title: { ar: "عطلة نهاية الأسبوع", en: "Weekend" },
    content: {
      ar: "عطلة نهاية الأسبوع بدأت! نستقبلكم في {{business_name}} بأجواء مميزة وخدمة نعتزّ بها. نراكم قريبًا.",
      en: "The weekend is here! Join us at {{business_name}} for a great atmosphere and the service we're proud of. See you soon.",
    },
  },
  {
    id: "p2",
    topicType: "STANDARD",
    cta: "NONE",
    title: { ar: "شكرًا لضيوفنا", en: "Thank you" },
    content: {
      ar: "شكرًا لكل ضيوفنا على ثقتهم وكلماتهم الجميلة. وجودكم هو ما يجعل {{business_name}} مكانًا مميزًا كل يوم.",
      en: "Thank you to all our guests for your trust and kind words. You're what makes {{business_name}} special every day.",
    },
  },
  {
    id: "p3",
    topicType: "STANDARD",
    cta: "LEARN_MORE",
    title: { ar: "جديد هذا الأسبوع", en: "New this week" },
    content: {
      ar: "جديد هذا الأسبوع في {{business_name}}! زورونا واكتشفوا ما أعددناه لكم، ويسعدنا سماع رأيكم.",
      en: "Something new this week at {{business_name}}! Come and discover what we've prepared for you, we'd love to hear what you think.",
    },
  },
  {
    id: "p4",
    topicType: "STANDARD",
    cta: "BOOK",
    title: { ar: "احجز مسبقًا", en: "Book ahead" },
    content: {
      ar: "لضمان مكانك في الأوقات المزدحمة، ننصحك بالحجز مسبقًا. فريق {{business_name}} بانتظارك.",
      en: "To make sure you get a spot at busy times, we recommend booking ahead. The {{business_name}} team is waiting for you.",
    },
  },
  {
    id: "p5",
    topicType: "STANDARD",
    cta: "CALL",
    title: { ar: "مواعيد العمل", en: "Opening hours" },
    content: {
      ar: "نذكّركم بأن {{business_name}} يستقبلكم يوميًا وفق مواعيد العمل المذكورة في ملفنا على Google. نتطلع إلى زيارتكم.",
      en: "A reminder that {{business_name}} welcomes you every day during the opening hours on our Google profile. We look forward to your visit.",
    },
  },
  {
    id: "p6",
    topicType: "EVENT",
    cta: "BOOK",
    title: { ar: "أمسية خاصة", en: "Special night" },
    content: {
      ar: "انضموا إلينا في أمسية خاصة في {{business_name}}. أجواء مميزة وتجربة لا تُنسى، والأماكن محدودة.",
      en: "Join us for a special night at {{business_name}}. A great atmosphere and an unforgettable experience, with limited spots.",
    },
  },
  {
    id: "p7",
    topicType: "OFFER",
    cta: "NONE",
    title: { ar: "عرض الأسبوع", en: "This week's offer" },
    content: {
      ar: "عرض خاص لفترة محدودة في {{business_name}}. تفاصيل العرض أدناه، ولا تفوّتوا الفرصة.",
      en: "A limited-time special offer at {{business_name}}. See the offer details below, and don't miss out.",
    },
  },
  {
    id: "p8",
    topicType: "STANDARD",
    cta: "BOOK",
    title: { ar: "لمحة من الداخل", en: "A look inside" },
    content: {
      ar: "لمحة من أجواء {{business_name}}. نسعد باستقبالكم ونتطلع إلى أن نكون جزءًا من أمسياتكم القادمة.",
      en: "A glimpse of the atmosphere at {{business_name}}. We'd love to welcome you and be part of your next night out.",
    },
  },
];

/** Fills {{business_name}}; without a name the " in/at/في {{business_name}}" fragment is dropped. */
export function fillReadyPostIdea(text: string, businessName?: string): string {
  const name = businessName?.trim() ?? "";
  const out =
    name === ""
      ? text
          .replace(/\s+(?:في|at)\s+\{\{business_name\}\}/g, "")
          .replace(/\s*\{\{business_name\}\}/g, "")
      : text.split("{{business_name}}").join(name);
  return out
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,،!?])/g, "$1")
    .trim();
}
