import type { Metadata } from "next";
import type React from "react";
import TermsContent from "./terms-content";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of service for NNH AI Studio. Read our terms and conditions for using our AI-powered Local SEO and Google Business Profile management platform.",
  alternates: {
    canonical: "https://nnh.ae/terms",
    languages: {
      en: "https://nnh.ae/terms",
      ar: "https://nnh.ae/ar/terms",
      "x-default": "https://nnh.ae/terms",
    },
  },
};

export default function TermsPage(): React.ReactElement {
  return <TermsContent />;
}
