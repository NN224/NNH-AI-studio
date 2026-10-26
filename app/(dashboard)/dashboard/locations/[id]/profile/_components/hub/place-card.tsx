import type React from "react";
import Image from "next/image";
import { Clock, Globe, MapPin, Phone, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn, sanitizeUrl } from "@/lib/utils";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";
import type { ProfileField } from "@/lib/profile/completeness";
import { getOpenStatus } from "../../../../_components/command-center-card/helpers";
import type { ProfileData } from "../../hooks/use-profile-data";
import { formatAddress } from "../location-section/location-helpers";
import { EditablePart } from "./editable-part";

export interface PlaceCardFacts {
  rating: number | null;
  reviewCount: number;
  coverUrl: string | null;
  logoUrl: string | null;
  /** Up to 5 gallery photos. */
  photoUrls: string[];
  attributeCount: number;
}

interface PlaceCardProps {
  data: ProfileData;
  facts: PlaceCardFacts;
  active: ProfileField | null;
  problems: ReadonlySet<ProfileField>;
  onSelect: (field: ProfileField) => void;
}

const STARS = [1, 2, 3, 4, 5];

function Pic({
  src,
  alt,
  sizes,
}: {
  src: string;
  alt: string;
  sizes: string;
}): React.JSX.Element {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={!isProxiedImageHost(src)}
      className="object-cover"
    />
  );
}

/** A Google Maps place page drawn from the location's real data; each part opens its editor. */
export function PlaceCard({
  data,
  facts,
  active,
  problems,
  onSelect,
}: PlaceCardProps): React.JSX.Element {
  const t = useTranslations("profile_page");
  const tHours = useTranslations("commandCenter");
  const locale = useLocale();
  const openStatus = getOpenStatus(
    data.regularHours as Parameters<typeof getOpenStatus>[0],
    data.specialHours as Parameters<typeof getOpenStatus>[1],
    locale,
    tHours,
  );
  const website = sanitizeUrl(data.websiteUrl);
  const initials = data.locationName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0])
    .join("")
    .toUpperCase();
  const empty = <span className="text-muted-foreground">{t("not_added")}</span>;

  const part = (
    field: ProfileField,
    className: string,
    children: React.ReactNode,
  ): React.JSX.Element => (
    <EditablePart
      field={field}
      active={active === field}
      problem={problems.has(field)}
      onSelect={onSelect}
      className={className}
    >
      {children}
    </EditablePart>
  );
  const row = (
    field: ProfileField,
    icon: React.ReactNode,
    value: React.ReactNode,
  ): React.JSX.Element =>
    part(
      field,
      "w-full gap-3",
      <>
        <span className="text-info [&>svg]:size-4">{icon}</span>
        <span className="text-sm text-foreground">{value}</span>
      </>,
    );

  return (
    <div className="w-full max-w-xl overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      {part(
        "cover",
        "relative block h-40 w-full overflow-hidden rounded-none p-0",
        <span className="block size-full bg-gradient-to-br from-ui-12 via-ui-11 to-ui-10">
          {facts.coverUrl !== null && (
            <Pic src={facts.coverUrl} alt="" sizes="576px" />
          )}
        </span>,
      )}
      <div className="space-y-1 p-4">
        <div className="flex items-center gap-3">
          {part(
            "logo",
            "relative -mt-10 size-16 shrink-0 rounded-full p-0",
            <span className="relative flex size-16 items-center justify-center overflow-hidden rounded-full border-2 border-card bg-foreground text-lg font-semibold text-background">
              {facts.logoUrl !== null ? (
                <Pic src={facts.logoUrl} alt="" sizes="64px" />
              ) : (
                initials
              )}
            </span>,
          )}
          {part(
            "name",
            "flex-1 text-xl font-semibold",
            <span>{data.locationName}</span>,
          )}
        </div>
        <div className="flex items-center gap-2 px-1.5 text-sm text-muted-foreground">
          {facts.rating !== null ? (
            <>
              <span className="font-medium tabular-nums text-foreground">
                {facts.rating.toFixed(1)}
              </span>
              <span className="flex" aria-hidden="true">
                {STARS.map((n) => (
                  <Star
                    key={n}
                    className={cn(
                      "size-3.5",
                      n <= Math.round(facts.rating ?? 0)
                        ? "fill-warning text-warning"
                        : "text-border",
                    )}
                  />
                ))}
              </span>
              <span className="tabular-nums">
                ({t("reviews_count", { count: facts.reviewCount })})
              </span>
            </>
          ) : (
            <span>{t("no_reviews")}</span>
          )}
        </div>
        {part(
          "category",
          "w-full text-sm text-muted-foreground",
          <span>{data.primaryCategory ?? empty}</span>,
        )}
        {part(
          "hours",
          "w-full gap-3",
          <>
            <Clock aria-hidden="true" className="size-4 text-info" />
            <span
              className={cn(
                "text-sm font-medium",
                openStatus?.isOpen === true
                  ? "text-success"
                  : "text-muted-foreground",
              )}
            >
              {openStatus?.text ?? t("not_added")}
            </span>
          </>,
        )}
        {row(
          "address",
          <MapPin aria-hidden="true" />,
          formatAddress(data.address) || empty,
        )}
        {row(
          "phone",
          <Phone aria-hidden="true" />,
          data.phone !== null && data.phone !== "" ? (
            <span dir="ltr">{data.phone}</span>
          ) : (
            empty
          ),
        )}
        {row(
          "website",
          <Globe aria-hidden="true" />,
          website !== null ? (
            <span dir="ltr">{website.replace(/^https?:\/\//, "")}</span>
          ) : (
            empty
          ),
        )}
        {part(
          "description",
          "w-full text-sm leading-relaxed",
          <span className="line-clamp-3">
            {(data.description ?? "") !== "" ? data.description : empty}
          </span>,
        )}
        {part(
          "attributes",
          "w-full flex-wrap gap-2",
          // Google's localized attribute names only come with the editor's catalogue, so show the count.
          <span className="text-sm">
            {facts.attributeCount > 0
              ? t("status_attributes", { count: facts.attributeCount })
              : empty}
          </span>,
        )}
        {part(
          "photos",
          "w-full gap-2",
          facts.photoUrls.length > 0 ? (
            <>
              {facts.photoUrls.map((url, i) => (
                <span
                  key={url}
                  className="relative block h-16 flex-1 overflow-hidden rounded-md bg-muted"
                >
                  <Pic
                    src={url}
                    alt={t("photo_alt", { number: i + 1 })}
                    sizes="100px"
                  />
                </span>
              ))}
            </>
          ) : (
            <span className="text-sm">{empty}</span>
          ),
        )}
      </div>
    </div>
  );
}
