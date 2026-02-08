# Insights Tab – Design & Navigation

## Current structure (as of review)

When you're on **Insights**, the UI has **4 horizontal strips** (nav/header bars):

1. **Location header** (`LocationHeader`)  
   Back to Locations, location card (logo, name, ★rating, locality), sync button, version.

2. **Location tabs** (`TabsNavigation`)  
   Overview | Profile | Reviews | Attributes | Media | Posts | **Insights** | Settings.

3. **Insights page header** (`InsightsHeader`)  
   "Insights & Rankings" + BETA, period (7d/30d/90d), Export, Scheduled Reports, Refresh, (Add Keyword when on Rank Tracking).

4. **Section tabs** (`SectionTabs`)  
   Performance | Rank Tracking | Competitors.

## Components (Insights tab only)

- **`insights-client.tsx`** – Client shell: header, section tabs, stats (Performance only), and section content.
- **`insights-header.tsx`** – Title, BETA badge, period selector, Export, Scheduled Reports, Refresh, optional Add Keyword.
- **`section-tabs.tsx`** – Performance / Rank Tracking / Competitors with keyboard nav and optional keyword count badge.
- **`stats-cards.tsx`** – Metrics snapshot (Profile Views, Total Actions, Phone Calls, Direction Requests) with trend badges; only on Performance.
- **Performance** – `performance-section.tsx`, `performance-chart.tsx`, `predictions-widget.tsx`; Customer Actions, AI Insights, Performance Trends.
- **Rank Tracking** – `rank-tracking-section.tsx`, `keywords-table.tsx`, `geo-grid-card.tsx`, `geo-grid-setup.tsx`, `search-keywords-card.tsx`.
- **Competitors** – `competitors-section.tsx`, `competitor-card.tsx`, `add-competitor-dialog.tsx`.
- **Shared** – `export-menu.tsx`, `report-settings-dialog.tsx`.

## Is 4 navbars “right”?

- **Count:** Yes – there are 4 distinct horizontal bars when on Insights.
- **UX:** Four bars use a lot of vertical space and can feel heavy; three is more typical (e.g. global nav, section nav, page content/toolbar).
- **Recommendation:** Treat bars 3 and 4 as a single **Insights toolbar**: one row with title + section tabs on the left and period/export/refresh etc. on the right. That reduces to **3** bars (location header, location tabs, Insights toolbar) without losing function.

## Consolidation (3 bars)

After consolidation:

1. **Location header** – unchanged.
2. **Location tabs** – unchanged.
3. **Insights toolbar** – one row: `[Insights & Rankings] [BETA] [Performance | Rank Tracking | Competitors]` on the left; `[Period] [Export] [Scheduled Reports] [Refresh] [Add Keyword]` on the right.

Same behavior, fewer visual layers and less vertical chrome.

---

## Further suggestions

### 1. **Period and export scope**

- **Period** (7d / 30d / 90d) applies to **Performance** (stats + chart). Rank Tracking and Competitors use their own data/time context.
- **Export** (CSV / PDF) is for Performance data and the current view. Consider a short tooltip or help text: e.g. “Export Performance data for the selected period” so scope is clear.

### 2. **i18n**

- Missing `insights` keys used in the tab have been added: `grid_preview`, `points`, `geo_grid_configured`, `failed_configure_geo_grid`, `export_pdf_title`, `export_pdf_subtitle`, `export_no_content`, `no_recipients`, `invalid_emails` (en + ar).
- For future work: run a one-off audit (e.g. extract all `t("…")` under insights and diff against `messages/*.json` under `insights`) before release to catch any new keys.

### 3. **Empty states**

- Empty states are consistent: “No keywords yet”, “No competitors tracked yet”, “No search keywords”, geo-grid “Set up” CTA. Optional: add a shared empty-state component (icon + title + description + primary CTA) for visual/UX consistency.

### 4. **Error handling**

- `error.tsx` uses `insights.error.*` (title, description, try_again, go_to_dashboard) and reports to Sentry. No change needed; keep this pattern for new sub-routes.

### 5. **Performance**

- Initial data is loaded server-side (`getLocationInsights`). Rank Tracking and Competitors load their own data client-side on tab switch. Optional: prefetch Rank Tracking / Competitors data on section-tab hover or focus to make switching feel faster.

### 6. **Accessibility**

- Section tabs already support keyboard nav (arrow keys, Home, End). Optional: add a “Skip to main content” link when the toolbar is long (e.g. on mobile) so keyboard users can jump past the toolbar.

### 7. **Mobile**

- Toolbar wraps on small screens (title + badge, then section tabs, then actions). Test that section tabs remain usable when wrapped and that tap targets stay ≥ 44px.
