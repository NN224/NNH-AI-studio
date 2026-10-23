import {
  generateArabicReviewResponses,
  getArabicKeywordPhrase,
} from "@/lib/review-generator-ui";
import { detectKeywords, getReviewType } from "./keyword-map";
import type { GeneratedResponse, Tone, ReviewType } from "./types";

interface TemplateContext {
  stars: number;
  reviewType: ReviewType;
  keywords: string[];
  businessName: string;
  tone: Tone;
  keywordPhrase: string;
}

function generateKeywordPhrase(
  keywords: string[],
  type: ReviewType,
  locale: "en" | "ar",
): string {
  if (locale === "ar") {
    return getArabicKeywordPhrase(keywords, type);
  }

  const phrases: Record<string, Record<ReviewType, string>> = {
    food: {
      positive: "your kind words about our food",
      mixed: "your feedback about our food",
      negative: "your experience with our food",
    },
    service: {
      positive: "your appreciation of our service",
      mixed: "your feedback on our service",
      negative: "the service issues you experienced",
    },
    staff: {
      positive: "your lovely comments about our team",
      mixed: "your feedback about our staff",
      negative: "your experience with our staff",
    },
    price: {
      positive: "recognizing the value we offer",
      mixed: "your thoughts on our pricing",
      negative: "your concerns about our pricing",
    },
    location: {
      positive: "glad you found our location convenient",
      mixed: "your comments about our location",
      negative: "the inconvenience with our location",
    },
    wait: {
      positive: "glad the service was quick",
      mixed: "your patience during the wait",
      negative: "the wait time you experienced",
    },
    quality: {
      positive: "your recognition of our quality standards",
      mixed: "your feedback on the quality",
      negative: "the quality issues you encountered",
    },
    clean: {
      positive: "noticing our commitment to cleanliness",
      mixed: "your feedback on our cleanliness",
      negative: "the cleanliness concerns you raised",
    },
    ambiance: {
      positive: "enjoying our atmosphere",
      mixed: "your thoughts on the ambiance",
      negative: "your experience with the atmosphere",
    },
    delivery: {
      positive: "your positive delivery experience",
      mixed: "your feedback on the delivery",
      negative: "the delivery issues you experienced",
    },
    experience: {
      positive: "sharing your wonderful experience",
      mixed: "taking the time to share your feedback",
      negative: "sharing your experience with us",
    },
  };

  const topKeywords = keywords.slice(0, 2);
  return topKeywords
    .map((kw) => phrases[kw]?.[type] ?? phrases.experience[type])
    .join(" and ");
}

function generatePositiveResponses(ctx: TemplateContext): string[] {
  const { businessName, keywordPhrase, tone } = ctx;
  const biz = businessName || "our business";

  if (tone === "brief") {
    return [
      `Thank you so much for the wonderful review! We're thrilled to hear about ${keywordPhrase}. We look forward to seeing you again at ${biz}!`,
      `Thanks for the amazing feedback! So glad you enjoyed your experience. See you next time at ${biz}! 😊`,
      `We really appreciate your kind review! Thank you for choosing ${biz} — can't wait to welcome you back!`,
    ];
  }

  if (tone === "friendly") {
    return [
      `Wow, thank you so much for this wonderful review! 😊 We're absolutely thrilled to hear about ${keywordPhrase}. Our team works hard every day to make sure our guests have an amazing experience, and reviews like yours make it all worthwhile. We can't wait to welcome you back to ${biz} soon!`,
      `This made our day! 🎉 Thank you for ${keywordPhrase} — it really means the world to our team. We're so happy you chose ${biz} and had such a great time. Come back soon — we'll make sure your next visit is even better!`,
      `Thank you for the fantastic review! We're so glad you had a great experience at ${biz}. Hearing about ${keywordPhrase} puts a big smile on our faces. We truly appreciate your support and look forward to seeing you again soon! 🙌`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `Thank you sincerely for taking the time to share such a thoughtful review. We're deeply grateful for ${keywordPhrase}. It means so much to know that our efforts resonate with our guests. We look forward to welcoming you back to ${biz} and continuing to provide you with excellent experiences.`,
      `Your kind words truly warm our hearts. Thank you for ${keywordPhrase} — we understand how important each visit is, and we're honored that ${biz} made a positive impression on you. We'd love to see you again soon and create more wonderful memories together.`,
      `We're genuinely touched by your generous review. Hearing about ${keywordPhrase} reminds us why we do what we do. Every guest at ${biz} is like family, and we're so grateful you felt that warmth. We look forward to your next visit!`,
    ];
  }

  // Professional (default)
  return [
    `Thank you for your excellent review. We greatly appreciate ${keywordPhrase}. At ${biz}, we are committed to delivering outstanding experiences for every guest. We look forward to serving you again in the near future.`,
    `We sincerely appreciate your positive feedback. Thank you for recognizing ${keywordPhrase}. Your satisfaction is our top priority at ${biz}, and we are delighted to know we met your expectations. We welcome your return visit.`,
    `Thank you for choosing ${biz} and for sharing your experience. We are pleased to hear about ${keywordPhrase}. Our team strives for excellence in everything we do, and your review is a testament to that commitment. We hope to see you again soon.`,
  ];
}

function generateMixedResponses(ctx: TemplateContext): string[] {
  const { businessName, keywordPhrase, tone } = ctx;
  const biz = businessName || "our business";

  if (tone === "brief") {
    return [
      `Thank you for your feedback! We appreciate ${keywordPhrase}. We're always looking to improve and would love to make your next visit to ${biz} even better.`,
      `Thanks for sharing your thoughts. We value ${keywordPhrase} and take all feedback seriously. We'd love another chance to exceed your expectations at ${biz}.`,
      `We appreciate your honest review! Thank you for ${keywordPhrase}. We're committed to improving and hope to welcome you back to ${biz} soon.`,
    ];
  }

  if (tone === "friendly") {
    return [
      `Thank you for your honest feedback! We really appreciate ${keywordPhrase}. We're glad some aspects of your visit stood out, and we take your suggestions to heart. We'd love another chance to give you a 5-star experience at ${biz}! 😊`,
      `Thanks so much for taking the time to share this! We're happy to hear about the positives, and we genuinely appreciate ${keywordPhrase}. We're already working on the areas you mentioned. Hope to see you again at ${biz} soon!`,
      `We really value your feedback! Thank you for ${keywordPhrase}. Every review helps us grow, and we're committed to making ${biz} even better. We'd love to welcome you back and show you the improvements!`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `Thank you for sharing your candid feedback. We truly appreciate ${keywordPhrase}, and we understand there's room for improvement. Your experience matters deeply to us at ${biz}, and we're taking your comments to heart. We hope you'll give us the opportunity to provide you with an even better visit next time.`,
      `We sincerely appreciate your thoughtful review. Thank you for ${keywordPhrase}. We understand that not every aspect met your expectations, and that's something we take seriously. At ${biz}, we're always striving to do better, and your insights help us on that journey.`,
      `Your feedback means a lot to us. We're grateful for ${keywordPhrase} and acknowledge the areas where we fell short. At ${biz}, every guest's experience is important, and we're committed to addressing your concerns. We hope to earn your full satisfaction next time.`,
    ];
  }

  // Professional
  return [
    `Thank you for your detailed feedback. We appreciate ${keywordPhrase} and value your candid assessment. At ${biz}, we are committed to continuous improvement. We have noted your comments and will work to enhance those areas. We would welcome the opportunity to serve you again.`,
    `We appreciate you sharing your experience with ${biz}. Thank you for ${keywordPhrase}. We take all feedback seriously and will use your insights to improve our operations. We invite you to visit us again and experience the enhancements we are implementing.`,
    `Thank you for your review. We are pleased to hear about the positive aspects and take note of ${keywordPhrase}. At ${biz}, we strive for excellence in all areas and appreciate your constructive feedback. We look forward to delivering an improved experience on your next visit.`,
  ];
}

function generateNegativeResponses(ctx: TemplateContext): string[] {
  const { businessName, keywordPhrase, tone } = ctx;
  const biz = businessName || "our business";

  if (tone === "brief") {
    return [
      `We're sorry about ${keywordPhrase}. This doesn't reflect our standards at ${biz}. Please reach out to us directly so we can make things right.`,
      `Thank you for your feedback. We sincerely apologize for ${keywordPhrase}. We'd like the chance to resolve this — please contact us at ${biz}.`,
      `We apologize for your experience. Your feedback about ${keywordPhrase} is taken very seriously. Please reach out so we can address your concerns directly.`,
    ];
  }

  if (tone === "friendly") {
    return [
      `We're really sorry to hear about ${keywordPhrase}. This definitely isn't the experience we want for our guests at ${biz}. We'd truly love the chance to make it right — could you reach out to us directly? We want to fix this and hopefully earn back your trust. 🙏`,
      `Oh no, we're so sorry about this! Thank you for letting us know about ${keywordPhrase}. Your feedback helps us improve, and we take it seriously at ${biz}. Please give us a chance to make it up to you — we'd love to hear from you directly!`,
      `Thank you for being honest with us. We're genuinely sorry about ${keywordPhrase}, and that's not what ${biz} is about. We really care about every guest's experience and want to make things right. Please don't hesitate to reach out to us!`,
    ];
  }

  if (tone === "empathetic") {
    return [
      `We are deeply sorry to hear about ${keywordPhrase}. We understand how frustrating and disappointing this must have been, and we want you to know that your experience does not reflect the standards we hold at ${biz}. We take full responsibility and would genuinely appreciate the opportunity to make things right. Please reach out to us directly so we can address your concerns personally.`,
      `Thank you for sharing your experience, and we sincerely apologize for ${keywordPhrase}. We understand how important your time and trust are, and it pains us to know we fell short. At ${biz}, every guest deserves an exceptional experience. We would be grateful for the chance to restore your confidence in us — please feel free to contact us at your convenience.`,
      `Your feedback deeply concerns us, and we want to sincerely apologize for ${keywordPhrase}. We can only imagine how disappointing this was. At ${biz}, we hold ourselves to the highest standards, and we clearly missed the mark. We want to make things right and learn from this. Please reach out to us directly — we truly care about resolving this.`,
    ];
  }

  // Professional
  return [
    `Thank you for bringing this to our attention. We sincerely apologize for ${keywordPhrase}. At ${biz}, we hold ourselves to high standards, and your experience does not meet those expectations. We would appreciate the opportunity to discuss this further and resolve your concerns. Please contact us directly at your earliest convenience.`,
    `We regret to learn about ${keywordPhrase}. Please accept our sincere apologies. At ${biz}, customer satisfaction is paramount, and we take your feedback very seriously. We have escalated your concerns internally and would welcome the chance to make this right. Please reach out to us directly.`,
    `Your feedback is important to us, and we apologize for ${keywordPhrase}. This experience does not represent the level of service we aim to provide at ${biz}. We are reviewing our processes to prevent similar situations. We would be grateful for the opportunity to address your concerns personally — please do not hesitate to contact us.`,
  ];
}

export function generateResponses(
  locale: "en" | "ar",
  stars: number,
  reviewText: string,
  businessName: string,
  tone: Tone,
): GeneratedResponse[] {
  const keywords = detectKeywords(reviewText);
  const reviewType = getReviewType(stars);
  const keywordPhrase = generateKeywordPhrase(keywords, reviewType, locale);

  const ctx: TemplateContext = {
    stars,
    reviewType,
    keywords,
    businessName,
    tone,
    keywordPhrase,
  };

  let texts: string[];
  if (locale === "ar") {
    texts = generateArabicReviewResponses({
      tone,
      reviewType,
      keywordPhrase,
      businessName,
    });
  } else if (reviewType === "positive") {
    texts = generatePositiveResponses(ctx);
  } else if (reviewType === "mixed") {
    texts = generateMixedResponses(ctx);
  } else {
    texts = generateNegativeResponses(ctx);
  }

  return texts.map((text, i) => ({
    id: `response-${i}`,
    text,
    copied: false,
  }));
}
