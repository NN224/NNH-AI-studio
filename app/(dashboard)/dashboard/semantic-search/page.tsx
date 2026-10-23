import { getAllLocationsForAdminAction } from "@/app/actions/owner/all-locations";
import { SemanticSearchWithSelector } from "@/components/semantic-search/semantic-search-with-selector";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function SemanticSearchPage(): Promise<React.ReactElement> {
  const t = await getTranslations("semanticSearch");

  // Get ALL locations (Admin view)
  const locationsResult = await getAllLocationsForAdminAction({});

  if (!locationsResult.success) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("semantic_search")}
          </h1>
          <p className="text-muted-foreground">{t("ai_powered_search")}</p>
        </div>
        <div className="text-center py-12">
          <p className="text-destructive">
            {(locationsResult.error ?? "").trim() !== ""
              ? locationsResult.error
              : t("unauthorized_access")}
          </p>
        </div>
      </div>
    );
  }

  if (!locationsResult.data || locationsResult.data.locations.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("semantic_search")}
          </h1>
          <p className="text-muted-foreground">{t("ai_powered_search")}</p>
        </div>
        <div className="text-center py-12">
          <p className="text-muted-foreground">{t("no_locations_found")}</p>
        </div>
      </div>
    );
  }

  // Include account email in display name
  const locations = locationsResult.data.locations.map((loc) => ({
    id: loc.id,
    name: `${loc.name} (${loc.accountEmail})`,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {t("semantic_search")}
        </h1>
        <p className="text-muted-foreground">
          {t("ai_powered_search_all_accounts")}
        </p>
      </div>

      <SemanticSearchWithSelector locations={locations} />
    </div>
  );
}
