"use client";

import type { JSX, RefObject } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { posterStyles, type PosterStyle } from "./poster-styles";

interface PosterPreviewProps {
  selectedStyle: PosterStyle;
  safeLogoUrl: string | null;
  safeReviewLink: string;
  locationName: string;
  posterRef: RefObject<HTMLDivElement | null>;
}

export function PosterPreview({
  selectedStyle,
  safeLogoUrl,
  safeReviewLink,
  locationName,
  posterRef,
}: PosterPreviewProps): JSX.Element {
  const t = useTranslations("reviewLink");
  const style = posterStyles[selectedStyle];

  return (
    <div className="flex justify-center items-start py-4">
      <div
        ref={posterRef}
        style={{
          width: "400px",
          background: style.bg,
          borderRadius: "32px",
          overflow: "hidden",
          border: `1px solid ${style.borderColor}`,
          boxShadow:
            selectedStyle === "minimal"
              ? "0 25px 50px rgba(0,0,0,0.15)"
              : "0 50px 100px rgba(0,0,0,0.8)",
          fontFamily: "Inter, system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Accent Line */}
        <div
          style={{
            height: "3px",
            background:
              selectedStyle === "elegant"
                ? `linear-gradient(90deg, transparent, ${style.accent}, #B8860B, ${style.accent}, transparent)`
                : `linear-gradient(90deg, transparent, ${style.accent}, transparent)`,
          }}
        />

        {/* Content */}
        <div style={{ padding: "36px 28px 24px", textAlign: "center" }}>
          {/* Logo */}
          {(safeLogoUrl ?? "") !== "" ? (
            <div
              style={{
                width: "96px",
                height: "96px",
                margin: "0 auto 20px",
                borderRadius: "24px",
                overflow: "hidden",
                border: `2px solid ${style.borderColor}`,
                boxShadow:
                  selectedStyle === "minimal"
                    ? "0 8px 24px rgba(0,0,0,0.1)"
                    : "0 12px 40px rgba(0,0,0,0.5)",
              }}
            >
              <img
                src={safeLogoUrl ?? undefined}
                alt={locationName}
                crossOrigin="anonymous"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            </div>
          ) : (
            <div
              style={{
                width: "96px",
                height: "96px",
                margin: "0 auto 20px",
                borderRadius: "24px",
                background:
                  selectedStyle === "minimal" ? "#f3f4f6" : "#18181b",
                border: `2px solid ${style.borderColor}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow:
                  selectedStyle === "minimal"
                    ? "0 8px 24px rgba(0,0,0,0.1)"
                    : "0 12px 40px rgba(0,0,0,0.5)",
              }}
            >
              <Star
                style={{
                  width: "40px",
                  height: "40px",
                  color: style.accent,
                  fill: style.accent,
                }}
              />
            </div>
          )}

          {/* Business Name */}
          <h1
            style={{
              fontSize: "26px",
              fontWeight: "800",
              color: style.textPrimary,
              marginBottom: "8px",
              lineHeight: "1.3",
            }}
          >
            {locationName}
          </h1>

          {/* Stars */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "3px",
              marginBottom: "6px",
            }}
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                style={{
                  width: "22px",
                  height: "22px",
                  fill: style.accent,
                  color: style.accent,
                }}
              />
            ))}
          </div>

          {/* Tagline */}
          <p
            style={{
              fontSize: "13px",
              color: style.textSecondary,
              marginBottom: "24px",
            }}
          >
            {t("poster_tagline")}
          </p>

          {/* QR Section */}
          <div
            style={{
              background:
                selectedStyle === "minimal" ? "#f9fafb" : "#18181b",
              border: `1px solid ${style.borderColor}`,
              borderRadius: "20px",
              padding: "20px",
              marginBottom: "16px",
            }}
          >
            <div
              style={{
                background: style.qrBg,
                padding: "14px",
                borderRadius: "14px",
                display: "inline-block",
              }}
            >
              <QRCodeSVG
                value={safeReviewLink}
                size={150}
                bgColor={style.qrBg}
                fgColor={style.qrFg}
                level="H"
                includeMargin={false}
              />
            </div>
            <p
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                color: style.accent,
                fontWeight: "700",
                fontSize: "14px",
                marginTop: "14px",
              }}
            >
              {t("poster_scan_text")}
            </p>
          </div>

          {/* Google Badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background:
                selectedStyle === "minimal" ? "#f3f4f6" : "#18181b",
              border: `1px solid ${style.borderColor}`,
              padding: "10px 18px",
              borderRadius: "100px",
              color: style.textSecondary,
              fontSize: "12px",
              fontWeight: "500",
            }}
          >
            {t("poster_google_reviews")}
          </div>
        </div>

        {/* NNH Footer */}
        <div
          style={{
            background:
              selectedStyle === "minimal"
                ? "linear-gradient(180deg, #f9fafb 0%, #f3f4f6 100%)"
                : "linear-gradient(180deg, #18181b 0%, #09090b 100%)",
            borderTop: `1px solid ${style.borderColor}`,
            padding: "18px 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px",
          }}
        >
          {/* NNH Logo */}
          <img
            src={
              typeof window !== "undefined"
                ? `${window.location.origin}/nnh-logo.png`
                : "/nnh-logo.png"
            }
            alt="NNH AI Studio"
            crossOrigin="anonymous"
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "12px",
              objectFit: "contain",
            }}
          />
          <div>
            <p
              style={{
                fontSize: "16px",
                fontWeight: "800",
                color: style.textPrimary,
                lineHeight: "1.2",
              }}
            >
              NNH AI Studio
            </p>
            <p
              style={{
                fontSize: "11px",
                color: style.accent,
                fontWeight: "500",
              }}
            >
              nnh.ae • Smart Reviews
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
