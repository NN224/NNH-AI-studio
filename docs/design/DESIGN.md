---
name: NNH AI Studio
description: Professional Google Business Profile Management Platform for UAE Venues
colors:
  primary: "#f56400"
  primary-foreground: "#140e08"
  accent: "#d65200"
  brand: "#c2410c"
  neutral-bg: "#ffffff"
  neutral-surface: "#ffffff"
  neutral-subtle: "#eff2f6"
  neutral-border: "#e2e6ec"
  neutral-text: "#0d1119"
  neutral-muted: "#646c7a"
  destructive: "#b91c1c"
  warning: "#b45309"
  success: "#047857"
  info: "#1d4ed8"
typography:
  display:
    fontFamily: "Inter, Tajawal, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2rem, 5vw, 3.25rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Inter, Tajawal, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Inter, Tajawal, system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, Tajawal, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Inter, Tajawal, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.02em"
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.accent}"
  button-outline:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "36px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "36px"
  card:
    backgroundColor: "{colors.neutral-surface}"
    rounded: "{rounded.lg}"
    padding: "24px"
  input:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
    height: "36px"
---

# Design System: NNH AI Studio

## Overview

**Creative North Star: "The Liquid Lens"**

NNH AI Studio embodies crisp, disciplined utility tailored for high-standard hospitality and retail venues across the UAE (restaurants, lounges, cafes, boutiques, salons). The visual world couples the precision and restraint of Stripe and Linear with a distinctive liquid-glass physical accent. Surfaces are airy, crisp white paper, bound by hairline neutral borders that let dense business metrics and operational queues breathe with effortless clarity.

Visual authority stems from absolute restraint. Every route across public marketing, authentication, onboarding, and the management dashboard renders under a unified light glass aesthetic (`data-theme="glass" data-mode="light"`). Color is strictly rationed: the entire interface is tranquil charcoal and crisp white, punctuated by exactly one primary amber-orange focal action per viewport. There are no ornamental orange outlines, no competing callouts, and no decorative gradients on content cards.

Depth is functional rather than theatrical. Content cards are opaque, solid surfaces resting on subtle hairline frames; glassmorphism and backdrop blurs are reserved exclusively for floating interactive layers (command palettes, dropdown menus, sheets, and dialogs) that physically occlude background context. When a primary action calls for attention, it takes the form of a convex liquid-glass lens over radiant orange—commanding, accessible, and tactile.

**Key Characteristics:**

- **Unified Light Glass World:** Every surface shares crisp paper backgrounds, ink typography, and 12px unified radii.
- **Single Orange Discipline:** Exactly one primary action per view claims the liquid amber-orange treatment.
- **Disciplined Elevation:** Flat, solid content containers; translucent blur strictly limited to floating overlays.
- **Dual-Language Polish:** Flawless typographic harmony between English (`Inter`) and Arabic (`Tajawal`).
- **High-Contrast Accessibility:** WCAG AAA compliance on critical actions using dark ink text over radiant orange.

## Colors

The palette balances cool, calm paper neutrals with an electric amber-orange accent that commands instantaneous focus without inducing visual fatigue.

### Primary

- **Electric Amber-Orange** (`#f56400` / `rgb(245 100 0)`): Dedicated exclusively to the single primary call-to-action per viewport, selected toggle underlines, and active focus rings.

### Secondary

- **Deep Muted Amber** (`#d65200` / `rgb(214 82 0)`): Used for hovered and pressed states of primary buttons, and contextual high-priority links.

### Neutral

- **Crisp Canvas White** (`#ffffff`): The base canvas for content cards, inputs, and popover layers.
- **Cool Paper Floor** (`#eff2f6`): Subtle, cool neutral backdrop used for page backgrounds and subtle alternating row zebra tints.
- **Hairline Border Ink** (`#e2e6ec` / `rgb(15 23 42 / 0.12)`): Micro-fine structural boundaries defining cards, dividers, tables, and outline controls.
- **Deep Ink Text** (`#0d1119`): Primary high-contrast typography, headings, labels, and primary button labels (ensuring 7.8:1 contrast).
- **Graphite Muted Text** (`#646c7a`): Secondary metadata, supporting descriptions, timestamps, and input placeholders (ensuring ≥ 4.9:1 contrast).

### Named Rules

**The One Orange Rule.** Exactly one element per view wears the electric amber-orange primary treatment—the definitive next action the user must take. If a view has no pending primary decision, no orange is rendered.
**The Hairline Neutral Rule.** All structural borders, dividers, and card outlines must use neutral tints; borders never carry brand color.

## Typography

**Display Font:** Inter, Tajawal (system-ui, -apple-system, sans-serif)  
**Body Font:** Inter, Tajawal (system-ui, -apple-system, sans-serif)  
**Label/Mono Font:** ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace

**Character:** Technical, ultra-legible, and balanced. Inter provides crisp numerical and English scanability, while Tajawal mirrors its geometry and weight in Arabic without compromising stroke proportions.

### Hierarchy

- **Display** (600, `clamp(2rem, 5vw, 3.25rem)`, 1.15 line-height): Public landing hero headlines and primary statement banners.
- **Headline** (600, `clamp(1.5rem, 3vw, 2.25rem)`, 1.25 line-height): Major dashboard view titles, onboarding step headings.
- **Title** (600, `1.25rem` (20px), 1.35 line-height): Card headers, modal headings, section dividers.
- **Body** (400, `0.875rem` (14px), 1.5 line-height): Standard reading text, descriptions, table cells, form help text. Max line length: 65–75ch.
- **Label** (600, `0.75rem` (12px), 1.3 line-height, 0.02em letter-spacing): Button text, table headers, status badges, micro-captions.

### Named Rules

**The Two Weights Rule.** Inter and Tajawal are constrained to 400 (body/reading) and 600 (structural emphasis/headers). Never use 500 or 700.
**The Clean Headings Rule.** Headings never use brand orange; they are rendered strictly in deep ink charcoal (`#0d1119`).

## Layout

The layout follows an 8px spatial grid with 4px micro-steps. High-density data tables and audit queues sit inside generous, breathable container bounds.

- **Grid & Rhythm:** Base spacing unit of 8px (`--spacing-sm`). Form controls and table rows default to 36px (`h-9`) height for optimal density.
- **Containers:** Max content width of 1280px (`max-w-7xl`) for dashboard workspaces and public sections.
- **Responsive Adaptability:** Desktop multi-column sidebars collapse to slide-over sheets on viewports below 1024px (`lg`). Floating sheets align flush with mobile edges (`0px` corner radius).

## Elevation & Depth

Surfaces are flat by default. Structural hierarchy is established through hairline neutral borders and soft ambient contact shadows rather than high-contrast drops.

### Shadow Vocabulary

- **Card Rest** (`box-shadow: 0 1px 2px rgb(15 23 42 / 0.05)`): Subtle anchoring shadow for resting white cards.
- **Card Hover** (`box-shadow: 0 3px 8px -4px rgb(15 23 42 / 0.15)`): Gentle elevation cue for clickable cards and outline buttons.
- **Floating Glass** (`box-shadow: 0 12px 32px -12px rgb(15 23 42 / 0.2)`): Ambient dispersion for modals, dropdowns, and sheets.
- **Liquid Lens Inset** (`inset 0 1px 0 rgba(255,255,255,0.45), inset 0 0 6px 6px rgba(255,210,170,0.16)`): Physical light refraction inside the primary button.

### Named Rules

**The Solid Surface Rule.** Content cards never use backdrop blur. Blur is reserved strictly for floating overlays that physically occlude content.
**The Gentle Lift Rule.** Interactive cards and buttons lift by exactly 1px on hover (`translateY(-1px)`); aggressive zoom or 3D tilt is prohibited.

## Shapes

A single, disciplined corner radius governs the entire interface, creating an immediate sense of coherence.

- **Universal Radius:** 12px (`0.75rem`, `--radius`) applied uniformly to buttons, cards, text fields, textareas, and badges.
- **Mobile Flush Boundary:** Mobile sidebars and bottom sheets lose their corner radii (`0px`) where they meet the screen perimeter.

### Named Rules

**The Single Radius Rule.** Buttons, cards, form inputs, and badges share the exact same 12px radius for visual harmony.

## Components

### Buttons

- **Shape:** Rounded rectangle (12px radius).
- **Default (Primary):** The Liquid Glass lens. Gradient from `rgb(255 132 40)` to `rgb(240 98 0)`, borderless, dark ink text (`#140e08` for 7.8:1 contrast), multi-layered inset highlight reflections.
- **Outline:** Crisp white surface with hairline border (`rgb(15 23 42 / 0.12)`), dark text. The workhorse action for secondary triggers, table operations, and filters.
- **Outline Toggle:** When selected (`aria-pressed="true"`), retains the outline frame and adds a 2px horizontal electric orange baseline highlight.
- **Ghost:** Background transparent, text ink. Hover applies faint neutral tint (`rgba(15, 23, 42, 0.04)`).
- **Destructive:** Transparent background with red border and red text (`#b91c1c`), filling red only on hover.

### Cards / Containers

- **Corner Style:** 12px radius (`rounded-lg`).
- **Background:** Opaque white (`#ffffff`).
- **Border:** 1px hairline border (`rgb(var(--border) / 0.6)`).
- **Shadow:** Rest shadow `0 1px 2px rgb(15 23 42 / 0.05)`.
- **Internal Padding:** 16px (`p-4`) or 24px (`p-6`).

### Inputs / Fields

- **Style:** Opaque white background, 12px radius, hairline border (`rgb(15 23 42 / 0.12)`), 36px standard height (`h-9`).
- **Focus:** Sharp 3px focus ring using `--ring` (`#f56400`) at 50% opacity, with zero displacement.

### Badges / Status Chips

- **Style:** Compact pill (12px radius), 4px vertical / 8px horizontal padding.
- **Default:** Crisp white background with subtle border.
- **Secondary:** Neutral tint background (`rgba(15, 23, 42, 0.05)`), graphite text. Never rendered as a filled orange pill.

### Navigation & Overlays

- **Floating Overlays:** Command palette, dropdowns, and dialogs feature `backdrop-filter: blur(20px) saturate(180%)` with translucent white canvas (`rgba(255, 255, 255, 0.75)`).

## Do's and Don'ts

### Do:

- **Do** restrict electric amber-orange to exactly one primary action per view.
- **Do** use dark ink text (`--primary-foreground`, `#140e08`) on primary buttons for WCAG AAA contrast.
- **Do** preserve 12px (`0.75rem`) radius across all cards, buttons, fields, and badges.
- **Do** keep content cards opaque and flat; reserve frosted glass blur strictly for floating menus and modals.
- **Do** apply a subtle 1px hover lift (`translateY(-1px)`) with 150ms transition on interactive controls.

### Don't:

- **Don't** use orange borders on cards, table headers, or structural dividers.
- **Don't** use white text on the orange primary button (contrast is inadequate at 2.4:1).
- **Don't** introduce filled green "Approve" buttons; actions maintain outline weight with descriptive labels.
- **Don't** add backdrop blur or frosted glass effects to resting content cards.
- **Don't** use arbitrary font weights (500, 700); strictly adhere to 400 (regular) and 600 (semibold).
