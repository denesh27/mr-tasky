# MR TASKY — Design System & Visual Direction (`DESIGN.md`)

## 1. Subject Matter & Creative Direction

**Product:** MR TASKY — Malaysian Local Home & Automotive Services Marketplace (Klang Valley & nationwide).  
**Audience:** Homeowners/tenants booking vetted tradespeople (plumbers, electricians, aircon technicians, mechanics, cleaners) and skilled local service providers growing their business; plus recruiters and engineers evaluating this full-stack portfolio showcase.  
**Aesthetic Direction — *Precision Workshop & Blueprint Clarity*:**  
Clean architectural daylight surfaces anchored by deep marine workshop navy (`#0F2942`) and crisp blueprint blue (`#0D6EFD`) interactive affordances. The interface feels like a trustworthy civic/trades directory engineered with precision—high-contrast, tabular numbers for Malaysian Ringgit (`RM`) pricing and `km` distances, calm whitespace, real Lucide icons, and unmistakable verification/status signposting.

### Two-Pass Anti-Slop Critique (What We Explicitly Reject & Why)
- **Pass 1 audit of the legacy app & generic AI patterns:** The old app used dark purple-to-violet gradients (`#0f0c29 -> #4338ca`), glowing orbs, shimmering gradient headline text, pulsing CTA shadows, emojis (`⚡🔧🔍`) as UI icons, ALL-CAPS tracked eyebrows above every heading, and mixed fonts (`DM Sans` + `Plus Jakarta Sans`). We also explicitly avoid the other common AI defaults: warm cream `#F4F1EA` + terracotta `#D97757` editorial cliché, neon-on-black, and identical three-column centered card kits everywhere.
- **Pass 2 intentional revisions:**
  1. Switched to a **70 / 20 / 10 daylight architectural palette** (`#F7F9FC` alabaster ground + `#FFFFFF` crisp surfaces, `#0F2942` deep workshop navy anchor, `#0D6EFD` blueprint blue primary action, `#D97706` strictly scoped to star ratings & pending indicators).
  2. Replaced the abstract dark-gradient hero with a **working marketplace hero** (asymmetric 12-column split: live search + instant category access on the left, live verified Klang Valley provider snapshot & trust metrics on the right).
  3. Removed ALL-CAPS eyebrow spam, gradient heading fills, single-word colored headline tricks, and middle-dot metadata strings. Labels use clear sentence case and purposeful visual hierarchy.

---

## 2. Color System (70 / 20 / 10 Rule & Semantic Tokens)

All shades stay anchored to cool marine-slate and blueprint-blue hue families (no muddy pure black shadows or stray purples).

| Role | Token | Hex | Contrast / Usage Notes |
| --- | --- | --- | --- |
| **Canvas Ground (~70%)** | `--bg-canvas` | `#F7F9FC` | Primary page background across all public, client, provider, and admin routes |
| **Elevated Surface** | `--bg-surface` | `#FFFFFF` | Cards, inputs, modals, drawers, sticky headers |
| **Subtle Tinted Surface** | `--bg-subtle` | `#EEF3F8` | Table headers, secondary panels, filter pills, avatar placeholders |
| **Border Default** | `--border-default` | `#D8E2EC` | Hairline 1px borders separating surfaces cleanly |
| **Border Strong** | `--border-strong` | `#B8C7D8` | Hover states on inputs/cards, active dividers |
| **Brand Anchor (~20%)** | `--brand-navy` | `#0F2942` | Primary headings, verified-provider anchor bands, admin sidebar header, high-trust dark badges (`14.7:1` on `#FFFFFF`) |
| **Text Primary** | `--text-primary` | `#0F2942` | Headings, body emphasis, prices (`14.7:1` on `#FFFFFF`) |
| **Text Secondary** | `--text-secondary` | `#435970` | Body copy, metadata, form helper text (`7.1:1` on `#FFFFFF`, passes WCAG AA) |
| **Text Muted** | `--text-muted` | `#62778C` | Captions, timestamps, placeholders (`4.65:1` on `#FFFFFF`, passes WCAG AA) |
| **Primary Action (~10%)** | `--brand-blue` | `#0D6EFD` | Primary buttons, focus rings, selected map pins, active tab indicators |
| **Primary Hover** | `--brand-blue-hover` | `#0A58CA` | Primary button hover, inline text links (`6.2:1` on `#FFFFFF`) |
| **Primary Soft Fill** | `--brand-blue-soft` | `#EBF3FF` | Active nav pill, selected filter chip, subtle callout fill |
| **Success / Verified** | `--semantic-success` | `#0F766E` | Verified provider checkmark, completed booking badge, success toast (`5.4:1` on white) |
| **Success Soft** | `--semantic-success-soft` | `#E6F7F5` | Verified pill fill, accepted/completed status badge background |
| **WhatsApp Action** | `--semantic-whatsapp` | `#15803D` | Dedicated WhatsApp direct-chat button (hover `#166534`) |
| **Warning / Rating** | `--semantic-warning` | `#B45309` | Pending verification/booking badge text (`5.0:1` on `#FEF3C7`); Star fill `#F59E0B` |
| **Warning Soft** | `--semantic-warning-soft` | `#FEF3C7` | Pending status badge fill |
| **Danger / Destructive** | `--semantic-danger` | `#DC2626` | Error validation, destructive confirmation, rejected/cancelled status (`4.8:1` on white) |
| **Danger Soft** | `--semantic-danger-soft` | `#FEF2F2` | Error banners, danger badge fill |

---

## 3. Typography & Type Scale

- **Primary Family:** `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif` — loaded non-blocking via `<link rel="preload" as="style">` in `frontend/index.html` (weights `400, 500, 600, 700, 800`).
- **Monospace Family (IDs & Codes only):** `'JetBrains Mono', monospace` with `font-variant-numeric: slashed-zero` strictly for category IDs (`CAT-040`) and booking reference codes (`TSK-2026-0014`).
- **Numeric Discipline:** Apply `font-variant-numeric: tabular-nums` to all `RM` rates, distances (`km`), star averages (`4.8`), counts, and timestamps.
- **Line Length:** Body paragraphs constrained to `max-w-[65ch]`.

| Token | Size | Line Height | Weight | Tracking | Role |
| --- | --- | --- | --- | --- | --- |
| `display` | `clamp(2.25rem, 4.2vw, 3.5rem)` (`36–56px`) | `1.08` | `800` | `-0.03em` | Hero H1 (1 per route) |
| `h1` | `clamp(1.75rem, 2.8vw, 2.25rem)` (`28–36px`) | `1.15` | `800` | `-0.025em` | Inner page titles |
| `h2` | `1.5rem` (`24px`) | `1.25` | `700` | `-0.02em` | Section titles |
| `h3` | `1.125rem` (`18px`) | `1.35` | `700` | `-0.01em` | Card titles, drawer headers |
| `body-lg` | `1.0625rem` (`17px`) | `1.6` | `500` | `0` | Hero subtitle, key summaries |
| `body` | `0.9375rem` (`15px`) | `1.6` | `400–500` | `0` | Standard UI copy, descriptions |
| `small` | `0.8125rem` (`13px`) | `1.45` | `500–600` | `0` | Form labels, table cells, metadata |
| `micro` | `0.75rem` (`12px`) | `1.35` | `600` | `0.01em` | Badges, helper text, timestamps |

---

## 4. Spacing, Radii, Elevation & Layout Rhythm

- **Base Spacing Scale:** `4px` base (`4, 8, 12, 16, 20, 24, 32, 48, 64, 80px`).
- **Max Content Width (Wide Fluid Canvas):** `1600px` (`max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12`) across all marketing, directory, bookings, provider studio, and admin sections so ultrawide (`1440px–1920px+`) monitors feel airy and well-distributed without excessive side gutters, while staying balanced on `375px` / `768px` / `1024px`.
- **Cohesive Glassmorphism System:**
  - **Ambient Daylight Mesh Ground:** Whisper-soft radial pools (`rgba(13, 110, 253, 0.08)`, `rgba(14, 165, 233, 0.07)`, `rgba(15, 41, 66, 0.04)`) behind `#F4F8FC` so frosted cards genuinely refract light.
  - **Frosted Porcelain Glass (`.glass-surface`):** `background: rgba(255, 255, 255, 0.74); backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255, 255, 255, 0.85); box-shadow: var(--shadow-glass);`
  - **Floating Glass Navbar:** Transitions dynamically from frosted smoked-navy glass over the full-bleed hero image to frosted porcelain glass once scrolled past the hero (`#hero-top` `getBoundingClientRect().bottom <= 88`).
  - **Smoked Navy Glass (`.glass-dark`):** `background: rgba(15, 41, 66, 0.62); backdrop-filter: blur(20px) saturate(160%); border: 1px solid rgba(255, 255, 255, 0.18);` for floating overlays atop the full-bleed hero photograph and dark authority bands.
- **Border Radii (Hierarchical, never uniform everywhere):**
  - `--radius-xs`: `8px` — inline tags, code chips, compact table icon buttons
  - `--radius-sm`: `12px` — inputs, selects, standard buttons, alerts
  - `--radius-md`: `16px` — content cards, booking rows, provider cards
  - `--radius-lg`: `24px` — modals, hero showcase frame, anchor CTA banner
  - `--radius-pill`: `9999px` — status badges, filter chips, avatars
- **Elevation (Navy-tinted shadows, never raw black):**
  - `--shadow-sm`: `0 1px 2px rgba(15, 41, 66, 0.05), 0 1px 3px rgba(15, 41, 66, 0.04)`
  - `--shadow-md`: `0 6px 20px -4px rgba(15, 41, 66, 0.08), 0 2px 6px rgba(15, 41, 66, 0.04)`
  - `--shadow-lg`: `0 18px 40px -10px rgba(15, 41, 66, 0.14), 0 4px 12px rgba(15, 41, 66, 0.06)`
- **Responsive Breakpoints Tested:** `375px` (mobile), `768px` (tablet), `1024px` (laptop), `1440px` (desktop). Zero horizontal overflow at any width; `100dvh` / `min-h-[100svh]` instead of `100vh`.
- **Touch Targets:** Every interactive control (buttons, nav links, filter pills, map recenter, notification items, modal close buttons) enforces `>= 44×44px` minimum hit area on touch devices.

---

## 5. Layout Concepts & Wireframe Rhythm

### Public Marketplace Home (`/`) — Full-Bleed Architectural Hero + Floating Glass Dock
```
+-------------------------------------------------------------------------------+
| [Floating Smoked-Glass Pill Nav -> Porcelain Glass on scroll]                 |
+-------------------------------------------------------------------------------+
|  [FULL-BLEED ARCHITECTURAL PHOTOGRAPH + EASED DEEP NAVY SCRIM]                |
|  LEFT (7 cols)                             | RIGHT (5 cols, aligned wide)     |
|  Book vetted local pros for any home       | +------------------------------+ |
|  or auto job in Klang Valley.              | | [Frosted Smoked-Glass Card]  | |
|  +---------------------------------------+ | | Featured Verified Specialist | |
|  | [Floating Frosted Glass Search Dock]  | | | ★ 5.0 · Subang Jaya · RM 95  | |
|  | Search service | Category | Find Pros | | | [View & Book]                | |
|  +---------------------------------------+ | +------------------------------+ |
|  Popular frosted chips · Live stats strip  | Double-booking & Review pills    |
+--------------------------------------------+----------------------------------+
|  Wide Fluid Container (max-w-[1600px]) — Frosted Glass Bento Categories       |
+-------------------------------------------------------------------------------+
|  Top-Rated Verified Professionals (4-col wide glass cards on xl/2xl)          |
+-------------------------------------------------------------------------------+
|  How MR TASKY Works (3-step wide frosted sequence)                            |
+-------------------------------------------------------------------------------+
|  [Deep Navy #0F2942 Glass Anchor Band] List your trade rates on MR TASKY      |
+-------------------------------------------------------------------------------+
```

### Split Services & Map Explorer (`/services` and `/services/:categoryId`)
- Desktop (`>= 1024px`): Left `50%` scrollable provider list + sticky filter bar (debounced search, category select, sort by Distance / Top Rated / Lowest Price / Most Reviewed, Verified-only guaranteed); Right `50%` interactive Carto Voyager Leaflet map with avatar pins, user GPS pin (or graceful Klang Valley default pin when geolocation is denied), and click-to-highlight sync.
- Mobile (`< 1024px`): Clean single-column list with a persistent `List / Map` segmented toggle pill and bottom sheet card when a map marker is tapped.

---

## 6. Interactive Component States & Accessibility Contract

Every interactive component defines and ships all 8 states explicitly:
1. **Default:** Crisp 1px border (`--border-default`), high-contrast text, clear label positioned *above* every input (never placeholder-only).
2. **Hover:** Subtle surface shift or border darkening (`--border-strong`), primary buttons darken to `#0A58CA` (`150ms ease`).
3. **Active / Pressed:** `scale(0.985)` tactile feedback on buttons, unmistakable active pill (`--brand-blue-soft` + `--brand-blue` text/indicator) in navigation & tabs.
4. **Focus-Visible:** Mandatory `2px solid #0D6EFD` outline with `2px` offset (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6EFD]`) — never stripped.
5. **Disabled:** `opacity-55 cursor-not-allowed` plus visible helper text or accessible tooltip explaining *why* (e.g., *"Complete your booking first to leave a review"* or *"Email address cannot be changed"*).
6. **Loading:** Content-shaped animated skeletons for cards, lists, tables, and profile pages (never bare spinners over blank screens); inline button spinner + disabled state during form submission to prevent double-submits.
7. **Empty:** Constructive teaching empty state with a Lucide icon, plain explanation of what belongs here, and a direct recovery CTA (e.g., *"Clear filters"*, *"Explore verified providers"*, *"Add your first service rate"*).
8. **Error / Invalid:** Inline field-level validation messages explaining exactly how to fix the input (`aria-invalid="true"` + `aria-describedby`), plus retryable error banners and top-level React ErrorBoundary.

### Motion & Accessibility Floor
- Honor `@media (prefers-reduced-motion: reduce)` by disabling transforms/transitions, View Transition circular reveals, and skeleton shimmer animations.
- Single `<h1>` and single `<main>` per route; semantic `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, `<section>`.
- `role="img"` + `aria-label="Rated 4.8 out of 5 from 12 reviews"` on star-rating rows (never `aria-label` on unroled `<div>`).
- Cross-browser `<select>` styling (`appearance: none`, custom `<ChevronDown>` icon, consistent `h-11` height and vertical padding).
- No native browser `alert()` or `window.confirm()` anywhere — replaced by accessible `<Modal>` dialogs and live-region `<ToastProvider>` notifications.

---

## 7. Dark Mode (*Nocturnal Blueprint*) & Multilingual System (`EN` / `BM` / `中文`)

### Light / Dark Theme Tokens & Expanding Circular Reveal
- **Dark Canvas Ground (`html.dark`):** Deep midnight marine slate (`#07111F`) with subtle nocturnal Blueprint Blue, Sky, and Teal radial ambient pools (zero pure `#000`, zero purple).
- **Dark Glass Surfaces:** `.glass-surface` (`rgba(14, 29, 49, 0.72)` + `1px solid rgba(148, 179, 214, 0.2)`) and `.glass-surface-strong` (`rgba(11, 24, 42, 0.88)` + specular top rim) with `#F1F6FC` primary ink (`>14:1` contrast) and `#B6C8DC` secondary ink (`>9.5:1` contrast).
- **Expanding Theme Transition:** Toggling between Light and Dark uses the native View Transitions API (`document.startViewTransition`) animating `::view-transition-new(root)` with `clip-path: circle(0px at x y)` → `circle(endRadius at x y)` centered on the exact coordinates of the clicked toggle button (`620ms cubic-bezier(0.22, 1, 0.36, 1)`), with a CSS overlay fallback for non-supporting browsers and instant swap under `prefers-reduced-motion: reduce`.
- **Zero-FOUC CSP-Safe Boot:** External `/theme-init.js` loaded in `<head>` restores `localStorage` theme (`mrtasky_theme`) and language (`mrtasky_lang`) before first paint without violating `script-src 'self'`.

### Trilingual Localization (`en`, `ms`, `zh`)
- **English (`EN`, `lang="en"`):** Default Malaysian-context English.
- **Bahasa Melayu (`BM`, `lang="ms"`):** Idiomatic Malaysian Bahasa Melayu across navigation, hero, search, categories, directory, booking flow, reviews, provider studio, auth, and admin console.
- **Simplified Chinese (`中文`, `lang="zh-Hans"`):** Natural Simplified Chinese across the entire application, with locale-aware date/relative-time formatting and localized standard Malaysian trade category names/descriptions.
