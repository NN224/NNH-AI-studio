import { getLocationInsights } from "@/app/data/insights"; // استخدام DAL
import { InsightsClient } from "./insights-client";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export const metadata: Metadata = {
  title: "Insights & Rankings | NNH AI Studio",
  description: "Track your rankings and performance analytics",
};

interface InsightsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function InsightsPage({ params }: InsightsPageProps) {
  const { id: locationId } = await params;
  const t = await getTranslations("location_layout");

  // ✅ جلب البيانات مباشرة من الـ DAL (Server Component)
  // DAL يتعامل مع التحقق من المصادقة والملكية داخلياً
  const insightsData = await getLocationInsights({
    locationId,
    days: 30,
  });

  if (!insightsData) {
    // DAL يعيد null إذا لم يتم العثور على البيانات أو لم يكن المستخدم مصرحاً
    // يمكن هنا إرجاع 404 أو صفحة فارغة حسب التصميم
    return (
      <div className="flex flex-col h-full items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">{t("no_data_found")}</h1>
          <p className="text-muted-foreground">
            {t("could_not_load_insights")}
          </p>
        </div>
      </div>
    );
  }

  return <InsightsClient locationId={locationId} initialData={insightsData} />;
}
