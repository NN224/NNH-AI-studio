"use client";
import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Loader2, Link as LinkIcon, ExternalLink } from "lucide-react";
import {
  getGroupedAttributes,
  type AttributeGroup,
} from "@/app/actions/attributes";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/utils";

interface BusinessLinksCardProps {
  locationId: string;
  categoryId: string | null;
  regionCode?: string;
}

export function BusinessLinksCard({
  locationId,
  categoryId,
  regionCode = "AE",
}: BusinessLinksCardProps) {
  const t = useTranslations("businessLinks");
  const [links, setLinks] = useState<Array<{ label: string; url: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { execute } = useServerAction(getGroupedAttributes, {
    showSuccessToast: false,
    showErrorToast: false,
  });

  const loadLinks = useCallback(async () => {
    if (!categoryId) return;
    setIsLoading(true);
    const result = await execute({
      locationId,
      categoryId,
      regionCode,
      languageCode: "en",
    });
    if (result?.success && result.data?.groups) {
      const urlGroup = result.data.groups.find(
        (g: AttributeGroup) => g.groupName === "Place page URLs",
      );
      if (urlGroup) {
        const linksArr = urlGroup.attributes
          .filter(
            (attr) =>
              attr.value &&
              attr.value.uriValues &&
              attr.value.uriValues[0]?.uri,
          )
          .map((attr) => ({
            label: attr.metadata.displayName,
            url: attr.value!.uriValues![0].uri,
          }));
        setLinks(linksArr);
      } else {
        setLinks([]);
      }
    }
    setIsLoading(false);
  }, [execute, locationId, categoryId, regionCode]);

  useEffect(() => {
    if (categoryId) loadLinks();
    else setIsLoading(false);
  }, [categoryId, loadLinks]);

  if (isLoading) {
    return (
      <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5 mb-4">
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
        </div>
      </div>
    );
  }

  if (!categoryId || links.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <LinkIcon className="h-4 w-4 text-orange-400" />
        <span className="text-sm font-semibold text-orange-300">
          {t("title")}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {links.map((link, i) => (
          <a
            key={i}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-orange-500/30 bg-orange-500/5 text-orange-300 hover:bg-orange-500/10 transition-colors",
            )}
          >
            {link.label}
            <ExternalLink className="h-3 w-3 ml-1" />
          </a>
        ))}
      </div>
    </div>
  );
}
