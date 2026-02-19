import {
  checkSystemHealthAction,
  checkIntegrationsAction,
  checkDataIntegrityAction,
} from "@/app/actions/owner/owner-health";
import { OwnerDashboardClient } from "./owner-dashboard-client";

/**
 * Owner dashboard page.
 * Fetches health, integrations, and data-integrity stats on the server.
 * Passes initial data to client component; refresh runs via Server Actions.
 */
export default async function OwnerDashboardPage(): Promise<React.ReactElement> {
  const [healthRes, integrationsRes, dataRes] = await Promise.all([
    checkSystemHealthAction({}),
    checkIntegrationsAction({}),
    checkDataIntegrityAction({}),
  ]);

  const initialStats = {
    systemHealth: healthRes.success ? (healthRes.data ?? null) : null,
    integrations: integrationsRes.success
      ? (integrationsRes.data ?? null)
      : null,
    dataIntegrity: dataRes.success ? (dataRes.data ?? null) : null,
  };

  return <OwnerDashboardClient initialStats={initialStats} />;
}
