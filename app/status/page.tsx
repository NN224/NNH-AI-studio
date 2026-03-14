import type { Metadata } from "next";
import type React from "react";
import StatusContent from "./status-content";

export const metadata: Metadata = {
  title: "System Status",
  description:
    "Check the real-time status of NNH AI Studio services. Monitor uptime, performance, and incidents for our Local SEO and GBP management platform.",
  alternates: {
    canonical: "https://nnh.ae/status",
    languages: {
      en: "https://nnh.ae/status",
      ar: "https://nnh.ae/ar/status",
      "x-default": "https://nnh.ae/status",
    },
  },
};

export default function StatusPage(): React.ReactElement {
  return <StatusContent />;
}
