import type React from "react";
import { getLocationSettings } from "@/app/data/settings"; // DAL
import { SettingsClient } from "./settings-client"; // Client Component
import { notFound } from "next/navigation";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Location Settings | NNH AI Studio",
  description: "Manage your location settings and Business DNA",
};

interface SettingsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function SettingsPage({
  params,
}: SettingsPageProps): Promise<React.ReactElement> {
  const { id: locationId } = await params;

  // ✅ جلب البيانات عبر DAL (Server Component)
  // DAL يتعامل مع التحقق من المصادقة والملكية داخلياً
  const data = await getLocationSettings(locationId);

  if (!data) {
    // DAL يعيد null إذا لم يتم العثور على البيانات أو لم يكن المستخدم مصرحاً
    return notFound();
  }

  return (
    <SettingsClient
      locationId={locationId}
      initialSettings={data.location.settings}
      initialDna={data.dna}
      locationName={data.location.locationName}
      lastSyncAt={data.location.lastSyncAt}
    />
  );
}
