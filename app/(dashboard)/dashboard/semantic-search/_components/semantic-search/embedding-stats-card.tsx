import type React from "react";
import { FileText, Database, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "next-intl";
import type { EmbeddingStats, SearchType } from "./semantic-search-types";

interface EmbeddingStatsCardProps {
  stats: EmbeddingStats;
  isGenerating: boolean;
  onGenerate: (type: SearchType) => void;
}

export function EmbeddingStatsCard({
  stats,
  isGenerating,
  onGenerate,
}: EmbeddingStatsCardProps): React.JSX.Element {
  const t = useTranslations("semanticSearch");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="w-5 h-5" />
          {t("embedding_stats")}
        </CardTitle>
        <CardDescription>{t("embedding_stats_desc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4" />
              {t("reviews")}
            </h4>
            <div className="space-y-1 text-sm">
              <p>
                {t("total")}: {stats.reviews?.total ?? 0}
              </p>
              <p className="text-green-600">
                {t("with_embeddings")}: {stats.reviews?.withEmbeddings ?? 0}
              </p>
              <p className="text-brand-600">
                {t("without_embeddings")}:{" "}
                {stats.reviews?.withoutEmbeddings ?? 0}
              </p>
            </div>
            {(stats.reviews?.withoutEmbeddings ?? 0) > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => void onGenerate("reviews")}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  t("generate")
                )}
              </Button>
            )}
          </div>

          <div>
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <Database className="w-4 h-4" />
              {t("knowledge")}
            </h4>
            <div className="space-y-1 text-sm">
              <p>
                {t("total")}: {stats.knowledgeBase?.total ?? 0}
              </p>
              <p className="text-green-600">
                {t("with_embeddings")}:{" "}
                {stats.knowledgeBase?.withEmbeddings ?? 0}
              </p>
              <p className="text-brand-600">
                {t("without_embeddings")}:{" "}
                {stats.knowledgeBase?.withoutEmbeddings ?? 0}
              </p>
            </div>
            {(stats.knowledgeBase?.withoutEmbeddings ?? 0) > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => void onGenerate("knowledge-base")}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  t("generate")
                )}
              </Button>
            )}
          </div>

          <div>
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <Database className="w-4 h-4" />
              {t("cache")}
            </h4>
            <div className="space-y-1 text-sm">
              <p>
                {t("total")}: {stats.cache?.total ?? 0}
              </p>
              <p className="text-green-600">
                {t("active")}: {stats.cache?.active ?? 0}
              </p>
              <p className="text-red-600">
                {t("expired")}: {stats.cache?.expired ?? 0}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
