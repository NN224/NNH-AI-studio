import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

/** Old tab, merged into Profile (docs/decisions/2026-10-24-dashboard-tabs-merge.md). */
export default async function MediaRedirect({
  params,
}: PageProps): Promise<never> {
  const { id } = await params;
  redirect(`/dashboard/locations/${id}/profile#photos`);
}
