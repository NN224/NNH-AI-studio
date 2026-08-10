import type React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getLocationAudit } from "@/app/data/audit";
import { AuditReport } from "./_components/audit-report";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("audit");
  return { title: t("title") };
}

export default async function AuditPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  // getLocationAudit returns null for an invalid id, an unauthenticated
  // request, or a location owned by someone else — all of which are a 404
  // here, so an outsider cannot tell which of the three it was.
  const audit = await getLocationAudit(locationId);

  if (audit === null) {
    notFound();
  }

  return <AuditReport audit={audit} />;
}
