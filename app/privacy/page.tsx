import type { Metadata } from "next";
import type React from "react";
import PrivacyContent from "./privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy policy for NNH AI Studio. Learn how we collect, use, and protect your data when using our AI-powered Local SEO and Google Business Profile management platform.",
  alternates: {
    canonical: "https://nnh.ae/privacy",
    languages: {
      en: "https://nnh.ae/privacy",
      ar: "https://nnh.ae/ar/privacy",
      "x-default": "https://nnh.ae/privacy",
    },
  },
};

export default function PrivacyPage(): React.ReactElement {
  return <PrivacyContent />;
}
