import type React from "react";
import { Search } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { SearchType, SemanticSearchResult } from "./semantic-search-types";

interface SearchResultsCardProps {
  results: SemanticSearchResult[];
  searchType: SearchType;
}

export function SearchResultsCard({
  results,
  searchType,
}: SearchResultsCardProps): React.JSX.Element {
  const t = useTranslations("semanticSearch");

  const renderStars = (rating: number): React.JSX.Element[] => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} className={i < rating ? "text-warning" : "text-ui-8"}>
        ★
      </span>
    ));
  };

  const renderResult = (result: SemanticSearchResult): React.JSX.Element => {
    if (searchType === "reviews") {
      return (
        <Card key={result.id} className="mb-4">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium">{result.reviewerName}</span>
                  {result.rating !== undefined &&
                    result.rating !== null &&
                    renderStars(result.rating)}
                  <Badge variant="secondary">
                    {t("percent_match", {
                      score: (result.similarityScore * 100).toFixed(1),
                    })}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  {result.text}
                </p>
                {result.reviewDate !== undefined &&
                  result.reviewDate !== "" && (
                    <p className="text-xs text-ui-6">
                      {new Date(result.reviewDate).toLocaleDateString()}
                    </p>
                  )}
              </div>
            </div>
          </CardContent>
        </Card>
      );
    } else {
      return (
        <Card key={result.id} className="mb-4">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline">{result.category}</Badge>
                  <Badge variant="secondary">
                    {t("percent_match", {
                      score: (result.similarityScore * 100).toFixed(1),
                    })}
                  </Badge>
                  {result.usageCount !== undefined &&
                    result.usageCount !== null &&
                    result.usageCount > 0 && (
                      <Badge variant="outline">
                        {t("used_times", { count: result.usageCount })}
                      </Badge>
                    )}
                </div>
                <h4 className="font-medium mb-2">{result.question}</h4>
                <p className="text-sm text-muted-foreground">{result.answer}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="w-5 h-5" />
          {t("search_results", { count: results.length })}
        </CardTitle>
        <CardDescription>
          {searchType === "reviews"
            ? t("customer_reviews_matching")
            : t("knowledge_entries_matching")}
        </CardDescription>
      </CardHeader>
      <CardContent>{results.map(renderResult)}</CardContent>
    </Card>
  );
}
