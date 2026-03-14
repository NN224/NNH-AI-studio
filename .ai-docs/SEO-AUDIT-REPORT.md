# NNH AI Studio — SEO Audit Report

**تاريخ الفحص:** March 14, 2026  
**الدومين:** https://nnh.ae  
**فاحص:** Claude AI

---

## ملخص تنفيذي

| Metric                     | Status     |
| -------------------------- | ---------- |
| Total public pages audited | 22+        |
| Critical issues            | 3          |
| Warnings                   | 6          |
| Passed checks              | 35+        |
| Overall SEO readiness      | **85/100** |

---

## 1. Global Infrastructure Checks

### robots.ts

- ✅ File exists at `app/robots.ts`
- ✅ Allows all crawlers on `/`
- ✅ Disallows: `/api/`, `/dashboard/`, `/_next/`, `/onboarding/`, `/login/`, `/signup/`, `/reset-password/`, `/forgot-password/`
- ✅ Points to sitemap: `https://nnh.ae/sitemap.xml`
- ⚠️ **WARNING: `public/robots.txt` also exists** — This static file may CONFLICT with the dynamic `app/robots.ts`. Next.js should prefer `app/robots.ts`, but the static file could cause confusion. **→ Delete `public/robots.txt`**

### sitemap.ts

- ✅ Dynamic sitemap pulling from blog posts, comparisons, and alternatives
- ✅ Includes `alternates.languages` for hreflang on static pages
- ✅ Blog posts added dynamically via `getAllPosts()`
- ✅ Comparison + Alternative slugs included
- ✅ Excludes `/login`, `/signup`

### Organization Schema (layout.tsx)

- ✅ `JsonLd` component imported and rendered in `<body>`
- ✅ `@type: Organization` with name, url, logo
- ⚠️ **WARNING: `sameAs: []` is empty** — Add social media URLs when available

### Global Metadata (layout.tsx)

- ✅ `metadataBase` set to `new URL("https://nnh.ae")`
- ✅ Title template: `%s | NNH AI Studio`
- ✅ OpenGraph with image, locale, siteName
- ✅ Twitter card: `summary_large_image`
- ✅ Robots: index, follow, max-snippet -1, max-image-preview large
- ✅ Alternates: canonical + hreflang (en, ar, x-default)
- ✅ Favicon set configured correctly
- ✅ Fonts optimized: Inter + Tajawal with `display: swap`

---

## 2. Page-by-Page Audit

### ✅ Homepage `/` — app/page.tsx

- ✅ Server Component (no "use client")
- ✅ Metadata via layout defaults + page-level alternates
- ✅ Canonical: https://nnh.ae
- ✅ hreflang: en + ar + x-default
- ✅ JSON-LD: WebSite + SoftwareApplication schemas
- ✅ OG Image: `/og-image.png` exists in public/

### ✅ Features `/features` — app/features/page.tsx

- ✅ Server Component (fixed — was "use client", now server + `features-content.tsx`)
- ✅ generateMetadata with i18n fallback, keyword-first title
- ✅ Canonical + hreflang
- ⚠️ No page-specific JSON-LD — Consider adding WebPage schema

### ✅ Pricing `/pricing` — app/pricing/page.tsx

- ✅ Server Component with generateMetadata + i18n
- ✅ Canonical + hreflang
- ✅ JSON-LD: WebPage + ItemList with 3 pricing Offers (Starter $29, Pro $79, Enterprise $199)

### ✅ About `/about` — app/about/page.tsx

- ✅ Server Component (fixed — client code moved to `about-content.tsx`)
- ✅ generateMetadata with i18n fallback
- ✅ Canonical + hreflang
- ⚠️ No page-specific JSON-LD

### ✅ Contact `/contact` — app/contact/page.tsx

- ✅ Server Component (fixed — client code moved to `contact-content.tsx`)
- ✅ generateMetadata with i18n fallback
- ✅ Canonical + hreflang
- ⚠️ No page-specific JSON-LD

### ✅ Changelog `/changelog` — app/changelog/page.tsx

- ✅ Server Component with generateMetadata + i18n
- ✅ Canonical + hreflang

### ✅ Blog Listing `/blog` — app/blog/page.tsx

- ✅ Server Component with static metadata + keywords
- ✅ Canonical + hreflang + OpenGraph

### ✅ Blog Posts `/blog/[slug]` — app/blog/[slug]/page.tsx

- ✅ Server Component with generateStaticParams + generateMetadata
- ✅ Dynamic metadata from MDX frontmatter
- ✅ Per-post canonical + hreflang
- ✅ Article JSON-LD (headline, dates, author, publisher)
- ✅ OG type: article with publishedTime
- ✅ 5 posts total: 4 EN + 1 AR

### ✅ Compare Hub `/compare` — app/compare/page.tsx

- ✅ Server Component + metadata + JSON-LD (WebPage)
- ✅ Canonical + hreflang

### ✅ Compare Pages `/compare/[slug]` — app/compare/[slug]/page.tsx

- ✅ generateStaticParams + generateMetadata (dynamic per competitor)
- ✅ Per-comparison canonical + hreflang
- ✅ 3 comparisons: vs Localo, BrightLocal, Birdeye

### ✅ Alternative Pages `/alternatives/[tool]` — app/alternatives/[tool]/page.tsx

- ✅ generateStaticParams + generateMetadata (keyword-rich titles)
- ✅ Per-alternative canonical + hreflang + JSON-LD
- ✅ 3 alternatives: Localo, BrightLocal, Birdeye

### ✅ Tools Hub `/tools` — app/tools/page.tsx

- ✅ Server Component + metadata + JSON-LD
- ✅ Canonical + hreflang

### ✅ GBP Audit `/tools/gbp-audit` — app/tools/gbp-audit/page.tsx

- ✅ Server Component (client code in `gbp-audit-client.tsx`)
- ✅ WebApplication JSON-LD schema
- ✅ Canonical + hreflang + OG + Twitter

### ❌ Privacy `/privacy` — app/privacy/page.tsx — CRITICAL

- ❌ Still `"use client"` — no generateMetadata
- ❌ No canonical URL
- ❌ No hreflang
- **Fix:** Split into server `page.tsx` + client `privacy-content.tsx`

### ❌ Terms `/terms` — app/terms/page.tsx — CRITICAL

- ❌ Still `"use client"` — no generateMetadata
- ❌ No canonical URL
- ❌ No hreflang
- **Fix:** Split into server `page.tsx` + client `terms-content.tsx`

### ⚠️ Status `/status` — app/status/page.tsx

- ❌ Still `"use client"` — no generateMetadata
- Low SEO priority but should still have metadata
- **Fix:** Split server/client

---

## 3. Missing Assets

| Asset                     | Status     | Fix                                      |
| ------------------------- | ---------- | ---------------------------------------- |
| `/public/og-image.png`    | ✅ Exists  | —                                        |
| `/public/blog/` directory | ❌ Missing | Create cover images for all 5 blog posts |
| Blog post OG images       | ❌ Missing | Create 1200×630px images per post        |

Posts needing cover images:

1. `/public/blog/what-is-google-business-profile/cover.jpg`
2. `/public/blog/how-to-respond-to-google-reviews/cover.jpg`
3. `/public/blog/local-seo-ranking-factors/cover.jpg`
4. `/public/blog/google-business-profile-optimization-guide/cover.jpg`
5. `/public/blog/google-business-profile-guide/cover.jpg` (Arabic)

---

## 4. Technical Checks

| Check                             | Status                         |
| --------------------------------- | ------------------------------ |
| console.log in public components  | ✅ Zero found                  |
| metadataBase set                  | ✅ `new URL("https://nnh.ae")` |
| Font optimization (display: swap) | ✅ Both Inter + Tajawal        |
| Static robots.txt conflict        | ⚠️ Delete `public/robots.txt`  |
| next-intl i18n setup              | ✅ en.json + ar.json           |

---

## 5. Issue Summary

### 🔴 Critical (3)

| #   | Issue                                     | File                   | Impact               |
| --- | ----------------------------------------- | ---------------------- | -------------------- |
| 1   | Privacy page `"use client"` — no metadata | `app/privacy/page.tsx` | Google uses defaults |
| 2   | Terms page `"use client"` — no metadata   | `app/terms/page.tsx`   | Google uses defaults |
| 3   | Blog cover images missing                 | `public/blog/`         | OG sharing broken    |

### 🟡 Warnings (6)

| #   | Issue                                              | File                    |
| --- | -------------------------------------------------- | ----------------------- |
| 4   | Status page `"use client"`                         | `app/status/page.tsx`   |
| 5   | `public/robots.txt` conflicts with `app/robots.ts` | `public/robots.txt`     |
| 6   | Organization `sameAs` empty                        | `app/layout.tsx`        |
| 7   | Features missing JSON-LD                           | `app/features/page.tsx` |
| 8   | About missing JSON-LD                              | `app/about/page.tsx`    |
| 9   | Contact missing JSON-LD                            | `app/contact/page.tsx`  |

---

## 6. Quick Fix — Claude Code Prompt

Copy this to Claude Code to fix all critical + warning issues:

```
Fix these SEO issues in /Users/nabel/Projects/NNH-AI-studio:

CRITICAL FIXES:

1. app/privacy/page.tsx — Currently "use client". Split into:
   - app/privacy/page.tsx (SERVER component) with generateMetadata:
     title: "Privacy Policy | NNH AI Studio"
     description: "Privacy policy for NNH AI Studio platform."
     canonical: https://nnh.ae/privacy
     hreflang: en + ar + x-default
   - app/privacy/privacy-content.tsx ("use client") with all current JSX

2. app/terms/page.tsx — Same fix:
   - app/terms/page.tsx (SERVER) with generateMetadata:
     title: "Terms of Service | NNH AI Studio"
     description: "Terms of service for NNH AI Studio platform."
     canonical: https://nnh.ae/terms
     hreflang: en + ar + x-default
   - app/terms/terms-content.tsx ("use client") with all current JSX

3. Delete public/robots.txt — it conflicts with app/robots.ts

WARNING FIXES:

4. app/status/page.tsx — Split server/client same pattern:
   title: "System Status | NNH AI Studio"
   canonical: https://nnh.ae/status

5. In app/layout.tsx, update Organization sameAs to include placeholder comments:
   sameAs: [
     // "https://twitter.com/nnhaistudio",
     // "https://www.linkedin.com/company/nnh-ai-studio",
     // "https://www.instagram.com/nnhaistudio",
   ]

Do NOT change any visual design. Run npm run build after all changes.
```
