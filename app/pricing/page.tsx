import { Metadata } from "next";
import { PricingContent } from "./pricing-content";

export const metadata: Metadata = {
  title: "Pricing - Simple, Transparent Plans | NNH AI Studio",
  description:
    "Choose the perfect plan for your local business. Start free, upgrade anytime. AI-powered review management and reputation monitoring.",
  keywords: [
    "NNH AI Studio pricing",
    "Local SEO pricing",
    "GMB management cost",
    "Review management pricing",
    "AI review replies",
  ],
};

export default function PricingPage() {
  return <PricingContent />;
}
