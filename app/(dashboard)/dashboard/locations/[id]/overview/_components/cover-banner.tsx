import type React from "react";
import Image from "next/image";

const DOTS = [
  "start-[8%] top-6 size-24 bg-ui-6/30",
  "start-[35%] top-14 size-16 bg-ui-8/20",
  "start-[62%] top-4 size-28 bg-ui-7/20",
  "end-[6%] top-16 size-20 bg-ui-6/30",
];

interface CoverBannerProps {
  name: string;
  coverUrl: string | null;
  logoUrl: string | null;
}

// Real COVER / LOGO photos, with a drawn stand-in when the location has none.
export function CoverBanner({
  name,
  coverUrl,
  logoUrl,
}: CoverBannerProps): React.JSX.Element {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0])
    .join("")
    .toUpperCase();

  return (
    <div className="relative">
      <div
        className="relative h-28 overflow-hidden rounded-t-xl bg-gradient-to-br from-ui-12 via-ui-11 to-ui-10 sm:h-36"
        aria-hidden="true"
      >
        {coverUrl !== null ? (
          <Image
            src={coverUrl}
            alt=""
            fill
            sizes="(min-width: 1280px) 1200px, 100vw"
            className="object-cover"
          />
        ) : (
          DOTS.map((d) => (
            <div key={d} className={`absolute rounded-full blur-2xl ${d}`} />
          ))
        )}
      </div>
      <div className="absolute -bottom-10 start-6 grid size-20 place-items-center overflow-hidden rounded-full bg-card text-xl font-semibold ring-4 ring-card">
        {logoUrl !== null ? (
          <Image
            src={logoUrl}
            alt={name}
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </div>
    </div>
  );
}
