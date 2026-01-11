// app/(dashboard)/dashboard/locations/[id]/agent/page.tsx
// Autonomous Agent Dashboard - Server Component
// Fetches agent data and renders the command center interface

import { getAgentDashboardData } from "@/app/data/agent"; // DAL
import { AgentClient } from "./agent-client"; // Client Component
import { notFound } from "next/navigation";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Autonomous Agent | NNH AI Studio",
  description: "Manage your autonomous AI agent actions and approvals",
};

interface AgentPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AgentPage({ params }: AgentPageProps) {
  const { id: locationId } = await params;

  // ✅ جلب البيانات عبر DAL (Server Component)
  // DAL يتعامل مع التحقق من المصادقة والملكية داخلياً
  const data = await getAgentDashboardData(locationId);

  if (!data) {
    // DAL يعيد null إذا لم يتم العثور على البيانات أو لم يكن المستخدم مصرحاً
    return notFound();
  }

  return (
    <AgentClient
      locationId={locationId}
      locationName={data.location.locationName}
      autonomousEnabled={data.location.autonomousEnabled}
      autonomousSettings={data.location.autonomousSettings}
      stats={data.stats}
      pendingActions={data.pendingActions}
      history={data.history}
    />
  );
}
