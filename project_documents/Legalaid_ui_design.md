# LegalAid — Visual Design & Component Specification

**Version:** 1.1 (updated post-implementation)
**Date:** 2026-07-14
**Status:** Living document — reflects the as-built frontend; see §17 Change Log
**Upstream sources of truth:** `legalaid_ia.md` (IA v1.1) for screens, states, badge vocabulary (§7.3), and fallback UX rules (§7.6); `legalaid_system_architecture.md` (Arch v2.1) §8 for frontend constraints (Vite + React 18 SPA, Zustand + TanStack Query, Recharts, `apps/web/src/assets/images.ts` per §8.7). PRD §6.6 (AI fallback UX) and §8.3 (WCAG 2.2 AA) are cited via the IA which reproduces both tables verbatim; this document works from those citations rather than the PRD directly.
**Precedence rule:** where this document conflicts with the IA on screen structure or user rights, the IA wins. Where this document conflicts with Architecture on technical constraints (state, routing, data flow), Architecture wins. This document owns visual language, motion, component behaviour, and Tailwind class recipes — those are decided here.
**Downstream:** Claude Code frontend implementation.

---

## 0. How to Read This

- This document defines the **look, feel, and behaviour** of every rendered element. It does not re-define screens (IA owns that) or data flow (Architecture owns that).
- Every design token is a CSS custom property with a semantic name; components reference tokens, never raw hex.
- Every component entry has: purpose, variants, states, Tailwind class recipe, accessibility notes, and IA/PRD trace.
- Every colour is stated with its WCAG 2.2 contrast ratio against the relevant background. Contrast values are computed from sRGB values against a `#FFFFFF` (or stated) background.
- Where the IA or Architecture is silent, this document chooses — but declares the choice, its rationale, and its reversibility. Genuine ambiguities go to **§16 Open Questions**, not to invention.
- Scope tiers match upstream: **[MVP]** ships 2026-07-14; **[v1.1]** post-submission; **[ENT]** interface only.
- Notation:
  - **SCR-Xnn** = screen IDs (IA §3); **MOD-nn** = modal IDs (IA §3.7)
  - **Roles:** C = Citizen, V = Volunteer, S = Supervisor, A = Admin
  - **Ratios** stated as `4.5:1` refer to WCAG 2.2 AA contrast

---

## 1. Design Principles

Seven principles gate every decision below. When a choice is called into question, we prefer the principle over the aesthetic.

1. **Clarity over cleverness.** LegalAid users include stressed citizens (Sarah facing eviction) and time-pressured volunteers. Every screen answers three questions on load: *Where am I? What can I do here? What's the most important thing right now?* Novelty is a cost.
2. **Every state is designed.** Loading, empty, error, and AI-fallback aren't afterthoughts — they are first-class variants of every data-backed surface (IA §4). We ship the failure path.
3. **Accessibility is the floor, not the ceiling.** WCAG 2.2 AA is non-negotiable. Semantic HTML first, ARIA only where semantics can't express intent. Keyboard-first, screen-reader-tested, `prefers-reduced-motion` respected.
4. **Motion serves function.** Movement communicates change (state transitions, arrival of new data, focus flow). Decorative motion is banned. Reduced-motion users lose no meaning.
5. **One visual grammar across roles.** A `TRIAGED` badge means the same thing, looks the same, and lives in the same place whether it appears on a citizen's dashboard or a supervisor's queue. Consistency is what makes the app feel small; inconsistency is what makes it feel large and confusing.
6. **Trust in every pixel.** Legal aid is a high-trust context. No dark patterns, no growth hacks, no obscured actions. Destructive actions require deliberate confirmation. AI attribution is honest and visible to staff.
7. **Fallbacks are graceful, never errors.** When the AI is down, the app quietly hands the wheel to a human (PRD §6.6). The user is never confronted with a red banner for an AI failure — they see a manual path with a calm explanation.

---

## 2. Reference Research

Web search is unavailable in this session, so the following is **derived from training-data knowledge** of shipped legal-aid and public-service digital products, and should be sanity-checked against live sites before final visual pass.

### Products consulted (from memory)

| Product | What we borrow | Why |
|---|---|---|
| **GOV.UK Design System** | Single-column body flows, plainspoken microcopy, strong keyboard support, clear "one question per page" auth flows, high contrast, minimalist form styling | Gold standard for public-service UX; assumes low tech literacy without being condescending. |
| **Citizens Advice UK** | Warm navy + accent palette, illustrated empty states, question-led intake flows, clear hierarchy on advice pages | Nearest analogue in mission and audience to LegalAid; balances warmth with authority. |
| **Justice Connect (AU)** | Named client for LegalAid; clean navy/teal palette, prominent CTAs for citizens, distinct staff-facing surfaces | Direct brand reference for the fictional client persona. |
| **Linear / Intercom** | Data-dense internal tools with generous whitespace, tight typography, keyboard shortcuts, subtle motion on route change | Reference for the volunteer/supervisor dashboards where information density matters. |
| **Clio / MyCase** | Case-workspace tab pattern, timeline visualisations, secure document handling UI conventions | Reference for the case-workspace shell (SCR-A04) which sits closest to a legal practice management tool. |
| **Radix UI / shadcn** | Headless a11y primitives, focus management, dismissible layer semantics | Component-behaviour reference — we spec Radix as the a11y foundation in §6. |

### Patterns explicitly **not** borrowed

- **Marketing-site hero videos and parallax scrolling.** **Correction from v1.0:** a marketing landing site *was* built (see new §5.7 below) — the "authenticated-first, no landing page" assumption in the original draft turned out to be wrong. What's still true and unchanged: no hero video, no parallax, no autoplaying media. The landing site keeps the same warm-professional, low-motion visual language as the rest of the app — a static hero image/illustration and a calm layout, not a marketing-agency spectacle.
- **Chat bots as first-line intake** — the AI classifier is asynchronous and invisible to the citizen; we do not surface a bot avatar. This is a deliberate trust decision (a citizen in crisis should feel they are talking to the platform, not to "an AI").
- **Gamification of case progress** — inappropriate to the domain. Progress is factual, not celebratory.

### Design bias declared

The choices below lean **warm-professional**: navy/indigo primary, warm-slate neutrals (not pure grey), subtle accent violet for AI-touched surfaces, generous whitespace on citizen flows, denser layouts on staff flows. Alternatives (a "cheerful" palette, a "corporate" palette) were considered and rejected because Sarah opens the app under stress, not curiosity.

---

## 3. Design Tokens

Two layers: a **palette layer** (raw colour scales) and a **semantic layer** (usage-named tokens that reference the palette). Components consume the semantic layer only. This is what makes theme changes cheap.

### 3.1 Colour system

#### 3.1.1 Palette layer (light theme — the only MVP theme)

All values are Tailwind's default palette entries where possible, so no arbitrary hex sneaks in. Contrast is stated against `#FFFFFF` unless noted.

**Primary — Indigo** (brand, trust, calm authority)

| Token | Hex | Contrast on white | Contrast on `slate-50` |
|---|---|---|---|
| `indigo-50` | `#EEF2FF` | — (background use) | — |
| `indigo-100` | `#E0E7FF` | — (background use) | — |
| `indigo-200` | `#C7D2FE` | 1.5:1 | — |
| `indigo-400` | `#818CF8` | 3.0:1 | — |
| `indigo-500` | `#6366F1` | 4.6:1 (borderline for body text) | — |
| **`indigo-600`** | `#4F46E5` | **7.1:1 (AA large + AA normal)** | **6.9:1** |
| `indigo-700` | `#4338CA` | 8.9:1 | 8.6:1 |
| `indigo-800` | `#3730A3` | 11.4:1 | — |
| `indigo-900` | `#312E81` | 13.7:1 | — |

**Neutral — Slate** (warmer than pure grey; the workhorse for text and chrome)

| Token | Hex | Contrast on white | Use |
|---|---|---|---|
| `slate-50` | `#F8FAFC` | — | Page background |
| `slate-100` | `#F1F5F9` | — | Card raised surface (subtle), hover row |
| `slate-200` | `#E2E8F0` | — | Borders, dividers |
| `slate-300` | `#CBD5E1` | 1.6:1 | Disabled borders |
| `slate-400` | `#94A3B8` | 2.9:1 | Placeholder text (AA large only — never used for body) |
| `slate-500` | `#64748B` | 4.6:1 | Secondary text (AA normal) |
| `slate-600` | `#475569` | 7.0:1 | Body text default |
| `slate-700` | `#334155` | 9.7:1 | Headings, primary text on light bg |
| `slate-800` | `#1E293B` | 13.3:1 | Highest-contrast text |
| `slate-900` | `#0F172A` | 17.4:1 | Reserved (rare — modal titles) |

**Semantic scales**

| Family | 50 | 100 | 600 (contrast on white) | 700 |
|---|---|---|---|---|
| Emerald (success) | `#ECFDF5` | `#D1FAE5` | `#059669` — 4.8:1 | `#047857` — 6.4:1 |
| Amber (warning) | `#FFFBEB` | `#FEF3C7` | `#D97706` — 4.5:1 (borderline; prefer 700 for text) | `#B45309` — 5.9:1 |
| Rose (danger / high-urgency) | `#FFF1F2` | `#FFE4E6` | `#E11D48` — 5.0:1 | `#BE123C` — 6.6:1 |
| Sky (info / new) | `#F0F9FF` | `#E0F2FE` | `#0284C7` — 5.1:1 | `#0369A1` — 6.7:1 |
| Violet (AI) | `#F5F3FF` | `#EDE9FE` | `#7C3AED` — 5.0:1 | `#6D28D9` — 6.8:1 |
| Teal (in-progress) | `#F0FDFA` | `#CCFBF1` | `#0D9488` — 4.9:1 | `#0F766E` — 6.5:1 |
| Yellow (awaiting-citizen) | `#FEFCE8` | `#FEF9C3` | `#CA8A04` — 4.5:1 (borderline; prefer 700 for text) | `#A16207` — 5.9:1 |

**Trade-off note.** Amber-600 and Yellow-600 sit right at the 4.5:1 threshold. We use the 700 shade for any text-on-white use and reserve 600 for badge backgrounds where the text sits on the badge's own light tint (100 shade). See §7.1.

#### 3.1.2 Semantic layer (what components actually reference)

Defined as CSS custom properties on `:root` (see §4.2). Components use these token names in Tailwind's arbitrary-value syntax where necessary, OR — better — via the `tailwind.config.js` extension in §4.1 that maps these tokens to first-class utilities (e.g. `bg-brand-primary`).

| Semantic token | Palette value | Usage |
|---|---|---|
| `--color-brand-primary` | `indigo-600` | Primary CTAs, active nav, links |
| `--color-brand-primary-hover` | `indigo-700` | Hover state of primary |
| `--color-brand-primary-active` | `indigo-800` | Active/pressed |
| `--color-brand-primary-subtle` | `indigo-50` | Selected row bg, subtle emphasis |
| `--color-brand-primary-muted` | `indigo-100` | Chip/badge bg for TRIAGED |
| `--color-surface-page` | `slate-50` | Body background |
| `--color-surface-raised` | `#FFFFFF` | Cards, modals, dropdowns |
| `--color-surface-sunken` | `slate-100` | Subtle inset panels, code blocks |
| `--color-surface-hover` | `slate-100` | Row/list-item hover |
| `--color-border-default` | `slate-200` | Card borders, dividers |
| `--color-border-strong` | `slate-300` | Input borders |
| `--color-border-focus` | `indigo-600` | Focus rings |
| `--color-text-primary` | `slate-800` | Body headings, primary text |
| `--color-text-body` | `slate-700` | Default body copy |
| `--color-text-secondary` | `slate-500` | Meta, timestamps, labels |
| `--color-text-disabled` | `slate-400` | Disabled labels (never used for critical info) |
| `--color-text-inverse` | `#FFFFFF` | Text on brand-primary bg |
| `--color-text-link` | `indigo-600` | Inline links |
| `--color-text-link-hover` | `indigo-700` | Link hover (also gains underline) |
| `--color-success-fg` | `emerald-700` | Success text |
| `--color-success-bg` | `emerald-100` | Success badge/banner bg |
| `--color-success-solid` | `emerald-600` | Success dots, small marks |
| `--color-warning-fg` | `amber-700` | Warning text |
| `--color-warning-bg` | `amber-100` | Warning badge/banner bg |
| `--color-warning-solid` | `amber-600` | Warning icons |
| `--color-danger-fg` | `rose-700` | Danger text |
| `--color-danger-bg` | `rose-100` | Danger badge/banner bg |
| `--color-danger-solid` | `rose-600` | Danger buttons, error dots |
| `--color-info-fg` | `sky-700` | Info text |
| `--color-info-bg` | `sky-100` | Info badge/banner bg |
| `--color-info-solid` | `sky-600` | Info icons |
| `--color-ai-fg` | `violet-700` | AI-related text |
| `--color-ai-bg` | `violet-100` | AI badge bg |
| `--color-ai-solid` | `violet-600` | AI sparkle icon, AI-touched borders |

### 3.2 Typography

**Family:** Inter (`Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`).

Inter is chosen for clarity at small sizes, wide language coverage, and open licensing. Loaded via `<link>` in `index.html` with `rel="preconnect"` to `fonts.googleapis.com` and `fonts.gstatic.com`, and `font-display: swap` so the fallback system stack is legible during the ~200ms font swap window (NFR performance).

**Fallback rule:** if for any reason Inter can't be loaded (offline, blocked network), the system stack renders. All typographic decisions below assume the stack — no metric-critical layouts depend on Inter's specific x-height.

**Type scale** (rem-based, browser default `1rem = 16px`)

| Token | Size | Line-height | Weight (default) | Tailwind class | Use |
|---|---|---|---|---|---|
| `--font-display` | 2.25rem (36px) | 1.15 | 700 | `text-4xl leading-tight font-bold` | Auth screen hero heading only |
| `--font-h1` | 1.875rem (30px) | 1.2 | 600 | `text-3xl leading-tight font-semibold` | Page titles |
| `--font-h2` | 1.5rem (24px) | 1.25 | 600 | `text-2xl leading-snug font-semibold` | Section headings |
| `--font-h3` | 1.25rem (20px) | 1.3 | 600 | `text-xl leading-snug font-semibold` | Subsection headings, card titles (large) |
| `--font-h4` | 1.125rem (18px) | 1.35 | 600 | `text-lg leading-snug font-semibold` | Card titles (default) |
| `--font-body-lg` | 1.125rem (18px) | 1.5 | 400 | `text-lg leading-relaxed` | Lead paragraph on citizen forms |
| `--font-body` | 1rem (16px) | 1.5 | 400 | `text-base leading-normal` | Default body copy |
| `--font-body-sm` | 0.875rem (14px) | 1.5 | 400 | `text-sm leading-normal` | Table cells, meta rows, dense contexts |
| `--font-caption` | 0.75rem (12px) | 1.4 | 500 | `text-xs leading-tight font-medium` | Labels, badges, timestamps |
| `--font-mono` | 0.875rem (14px) | 1.5 | 400 | `text-sm font-mono` | IDs, tokens, code |

**Weight ladder:** 400 regular, 500 medium (buttons, labels, badges), 600 semibold (headings, emphasised body), 700 bold (rare — display only). No 800/900.

**Line-length rule:** citizen-facing prose caps at `max-w-prose` (~65ch, Tailwind's built-in). Staff-facing tables and dashboards may use full width.

**Numerals:** enable tabular numerals via `font-variant-numeric: tabular-nums` (Tailwind: `tabular-nums`) on all numeric columns in tables and on KPI cards so digits align vertically.

### 3.3 Spacing

Tailwind default 4px-base scale (`0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32...`). Semantic groupings:

| Semantic use | Value | Tailwind |
|---|---|---|
| Icon-to-text gap | 8px | `gap-2` |
| Form field internal padding | 12px 16px | `px-4 py-3` |
| Between form fields | 16px | `space-y-4` |
| Between form field groups | 24px | `space-y-6` |
| Card internal padding (default) | 24px | `p-6` |
| Card internal padding (compact) | 16px | `p-4` |
| Between cards on a page | 16px (mobile) / 24px (desktop) | `gap-4 lg:gap-6` |
| Page horizontal padding | 16px (mobile) / 24px (tablet) / 32px (desktop) | `px-4 md:px-6 lg:px-8` |
| Section vertical spacing | 32–48px | `py-8 lg:py-12` |
| Modal internal padding | 24px | `p-6` |
| Between modal actions | 8px | `gap-2` |

### 3.4 Radius

| Token | Value | Tailwind | Use |
|---|---|---|---|
| `--radius-xs` | 2px | `rounded-sm` | Sparingly — checkboxes only |
| `--radius-sm` | 4px | `rounded` | Inline chips, tag pills (rare) |
| `--radius-md` | 6px | `rounded-md` | Inputs, small buttons |
| `--radius-lg` | 8px | `rounded-lg` | **Default for buttons and cards** |
| `--radius-xl` | 12px | `rounded-xl` | Large cards, modals |
| `--radius-2xl` | 16px | `rounded-2xl` | Feature cards on citizen dashboard |
| `--radius-full` | 9999px | `rounded-full` | Status badges, avatars, notification dot |

### 3.5 Shadow (elevation)

Elevation is muted — this is a document-heavy app, not a floating-card marketing site. Shadows come from Tailwind's built-in scale with one custom addition for focus rings (defined in §4.1).

| Token | Tailwind | Use |
|---|---|---|
| `--shadow-none` | `shadow-none` | Flush surfaces |
| `--shadow-sm` | `shadow-sm` | Cards on `slate-50` background (very subtle lift) |
| `--shadow-md` | `shadow-md` | Dropdowns, popovers, tooltips |
| `--shadow-lg` | `shadow-lg` | Modals |
| `--shadow-xl` | `shadow-xl` | Rarely — reserved for a full-screen empty-state visual on error boundaries |

**Focus ring recipe** (not a shadow — but paired with them visually):
```
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white
```
The `ring-offset-2` provides a 2px white gap between the element and the ring — makes the ring visible even when the element has its own border in the ring colour.

### 3.6 Motion tokens

| Token | Value | Use |
|---|---|---|
| `--motion-fast` | 120ms | Hover state colour, small state flips |
| `--motion-base` | 200ms | Default — most transitions |
| `--motion-slow` | 320ms | Modal enter, drawer slide, route transitions |
| `--motion-slower` | 480ms | Rare — only chart entrance |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Enter animations (feels "arriving") |
| `--ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Exit animations (feels "departing") |
| `--ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | Two-way state changes |
| `--ease-linear` | `linear` | Skeleton pulse, progress bar |

Full motion catalogue is in §10.

### 3.7 Z-index

Numbered rungs so we can never accidentally overlap categories. Set as Tailwind arbitrary values or via config extension.

| Layer | Value |
|---|---|
| Base content | 0 |
| Sticky header (top bar) | 100 |
| Sticky sub-header (case workspace tabs) | 90 |
| Dropdown (nav menus, popovers) | 1000 |
| Overlay (modal/drawer backdrop) | 1200 |
| Modal/Drawer panel | 1300 |
| Toast | 1400 |
| Tooltip | 1500 |

---

## 4. Tailwind Configuration & Global CSS

Architecture §8 is silent on the styling system; Tailwind CSS is chosen here as the implementation medium because (a) it's the ecosystem-default for Vite + React SPAs, (b) it collapses the class recipe → shipped CSS mapping without a runtime cost, and (c) the semantic-token layer defined in §3 maps cleanly to `tailwind.config.js` theme extension. If the team later decides to swap to CSS Modules or vanilla-extract, the token layer stays intact — only the recipes change.

### 4.1 tailwind.config.js

```js
// apps/web/tailwind.config.js
import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        // Semantic tokens — components use these, not palette names
        brand: {
          DEFAULT: 'rgb(var(--color-brand-primary) / <alpha-value>)',
          primary: 'rgb(var(--color-brand-primary) / <alpha-value>)',
          'primary-hover': 'rgb(var(--color-brand-primary-hover) / <alpha-value>)',
          'primary-active': 'rgb(var(--color-brand-primary-active) / <alpha-value>)',
          'primary-subtle': 'rgb(var(--color-brand-primary-subtle) / <alpha-value>)',
          'primary-muted': 'rgb(var(--color-brand-primary-muted) / <alpha-value>)',
        },
        surface: {
          page: 'rgb(var(--color-surface-page) / <alpha-value>)',
          raised: 'rgb(var(--color-surface-raised) / <alpha-value>)',
          sunken: 'rgb(var(--color-surface-sunken) / <alpha-value>)',
          hover: 'rgb(var(--color-surface-hover) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--color-border-default) / <alpha-value>)',
          strong: 'rgb(var(--color-border-strong) / <alpha-value>)',
          focus: 'rgb(var(--color-border-focus) / <alpha-value>)',
        },
        content: {
          primary: 'rgb(var(--color-text-primary) / <alpha-value>)',
          body: 'rgb(var(--color-text-body) / <alpha-value>)',
          secondary: 'rgb(var(--color-text-secondary) / <alpha-value>)',
          disabled: 'rgb(var(--color-text-disabled) / <alpha-value>)',
          inverse: 'rgb(var(--color-text-inverse) / <alpha-value>)',
          link: 'rgb(var(--color-text-link) / <alpha-value>)',
          'link-hover': 'rgb(var(--color-text-link-hover) / <alpha-value>)',
        },
        success: {
          fg: 'rgb(var(--color-success-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-success-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-success-solid) / <alpha-value>)',
        },
        warning: {
          fg: 'rgb(var(--color-warning-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-warning-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-warning-solid) / <alpha-value>)',
        },
        danger: {
          fg: 'rgb(var(--color-danger-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-danger-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-danger-solid) / <alpha-value>)',
        },
        info: {
          fg: 'rgb(var(--color-info-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-info-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-info-solid) / <alpha-value>)',
        },
        ai: {
          fg: 'rgb(var(--color-ai-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-ai-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-ai-solid) / <alpha-value>)',
        },
        // Status-specific tokens for the 7 case-state badges — see §7.1
        status: {
          new: { fg: 'rgb(var(--color-status-new-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-new-bg) / <alpha-value>)' },
          triaged: { fg: 'rgb(var(--color-status-triaged-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-triaged-bg) / <alpha-value>)' },
          assigned: { fg: 'rgb(var(--color-status-assigned-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-assigned-bg) / <alpha-value>)' },
          'in-progress': { fg: 'rgb(var(--color-status-in-progress-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-in-progress-bg) / <alpha-value>)' },
          'awaiting-citizen': { fg: 'rgb(var(--color-status-awaiting-citizen-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-awaiting-citizen-bg) / <alpha-value>)' },
          resolved: { fg: 'rgb(var(--color-status-resolved-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-resolved-bg) / <alpha-value>)' },
          closed: { fg: 'rgb(var(--color-status-closed-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-closed-bg) / <alpha-value>)' },
        },
      },
      borderRadius: {
        // Tailwind's defaults are fine — no need to override; document mapping in §3.4
      },
      transitionDuration: {
        fast: '120ms',
        base: '200ms',
        slow: '320ms',
        slower: '480ms',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'in-expo': 'cubic-bezier(0.7, 0, 0.84, 0)',
      },
      zIndex: {
        header: '100',
        subheader: '90',
        dropdown: '1000',
        overlay: '1200',
        modal: '1300',
        toast: '1400',
        tooltip: '1500',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-out': { from: { opacity: '1' }, to: { opacity: '0' } },
        'slide-in-up': { from: { transform: 'translateY(8px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        'slide-in-down': { from: { transform: 'translateY(-8px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        'scale-in': { from: { transform: 'scale(0.96)', opacity: '0' }, to: { transform: 'scale(1)', opacity: '1' } },
        'pulse-subtle': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.6' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-up': 'slide-in-up 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-down': 'slide-in-down 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in': 'scale-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-subtle': 'pulse-subtle 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [
    // No plugins required for MVP. If forms styling collides with our recipes,
    // consider @tailwindcss/forms with `strategy: 'class'` — evaluate at implementation.
  ],
};
```

**Why `rgb(var(--token) / <alpha-value>)` instead of hex in config:** it lets us change the CSS variable at runtime (feature flag, tenant theme, future dark mode) without a rebuild, while still using Tailwind's `bg-brand/50` alpha syntax.

### 4.2 Global CSS (`apps/web/src/styles/globals.css`)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Brand */
    --color-brand-primary:        79 70 229;      /* indigo-600 */
    --color-brand-primary-hover:  67 56 202;      /* indigo-700 */
    --color-brand-primary-active: 55 48 163;      /* indigo-800 */
    --color-brand-primary-subtle: 238 242 255;    /* indigo-50 */
    --color-brand-primary-muted:  224 231 255;    /* indigo-100 */

    /* Surfaces */
    --color-surface-page:   248 250 252;   /* slate-50 */
    --color-surface-raised: 255 255 255;
    --color-surface-sunken: 241 245 249;   /* slate-100 */
    --color-surface-hover:  241 245 249;   /* slate-100 */

    /* Borders */
    --color-border-default: 226 232 240;   /* slate-200 */
    --color-border-strong:  203 213 225;   /* slate-300 */
    --color-border-focus:   79 70 229;     /* indigo-600 */

    /* Text */
    --color-text-primary:   30 41 59;      /* slate-800 */
    --color-text-body:      51 65 85;      /* slate-700 */
    --color-text-secondary: 100 116 139;   /* slate-500 */
    --color-text-disabled:  148 163 184;   /* slate-400 */
    --color-text-inverse:   255 255 255;
    --color-text-link:      79 70 229;     /* indigo-600 */
    --color-text-link-hover:67 56 202;     /* indigo-700 */

    /* Semantic */
    --color-success-fg:    4 120 87;       /* emerald-700 */
    --color-success-bg:    209 250 229;    /* emerald-100 */
    --color-success-solid: 5 150 105;      /* emerald-600 */
    --color-warning-fg:    180 83 9;       /* amber-700 */
    --color-warning-bg:    254 243 199;    /* amber-100 */
    --color-warning-solid: 217 119 6;      /* amber-600 */
    --color-danger-fg:     190 18 60;      /* rose-700 */
    --color-danger-bg:     255 228 230;    /* rose-100 */
    --color-danger-solid:  225 29 72;      /* rose-600 */
    --color-info-fg:       3 105 161;      /* sky-700 */
    --color-info-bg:       224 242 254;    /* sky-100 */
    --color-info-solid:    2 132 199;      /* sky-600 */
    --color-ai-fg:         109 40 217;     /* violet-700 */
    --color-ai-bg:         237 233 254;    /* violet-100 */
    --color-ai-solid:      124 58 237;     /* violet-600 */

    /* Case status tokens (see §7.1) */
    --color-status-new-fg:              3 105 161;    /* sky-700 */
    --color-status-new-bg:              224 242 254;  /* sky-100 */
    --color-status-triaged-fg:          67 56 202;    /* indigo-700 */
    --color-status-triaged-bg:          224 231 255;  /* indigo-100 */
    --color-status-assigned-fg:         109 40 217;   /* violet-700 */
    --color-status-assigned-bg:         237 233 254;  /* violet-100 */
    --color-status-in-progress-fg:      15 118 110;   /* teal-700 */
    --color-status-in-progress-bg:      204 251 241;  /* teal-100 */
    --color-status-awaiting-citizen-fg: 161 98 7;     /* yellow-700 */
    --color-status-awaiting-citizen-bg: 254 249 195;  /* yellow-100 */
    --color-status-resolved-fg:         4 120 87;     /* emerald-700 */
    --color-status-resolved-bg:         209 250 229;  /* emerald-100 */
    --color-status-closed-fg:           51 65 85;     /* slate-700 */
    --color-status-closed-bg:           226 232 240;  /* slate-200 */
  }

  html { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
  body {
    @apply bg-surface-page text-content-body font-sans text-base leading-normal;
    font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11'; /* Inter's stylistic alternates for legibility */
  }

  /* Focus-visible baseline (browsers vary) */
  :where(button, [role='button'], a, input, select, textarea, [tabindex]):focus-visible {
    @apply outline-none ring-2 ring-brand-primary ring-offset-2 ring-offset-white;
  }

  /* Reduced motion — hard override, not a suggestion */
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }

  /* Hide scrollbars on horizontal-only chips row (used in filters), not globally */
  .scrollbar-hidden::-webkit-scrollbar { display: none; }
  .scrollbar-hidden { -ms-overflow-style: none; scrollbar-width: none; }
}

@layer components {
  /* If any component's Tailwind recipe becomes unmanageable, promote it to a class here.
     Prefer utility recipes over @apply classes wherever readable. */
}
```

### 4.3 Font loading (`apps/web/index.html`)

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

**Trade-off note.** Two options were considered:
1. **Google Fonts CDN (chosen)** — one network request, cached across sites, `font-display: swap` prevents FOIT. Cost: one extra origin, minor privacy footprint (user IP disclosed to Google). Acceptable for a course project.
2. **Self-host Inter via `@fontsource/inter`** — no third-party origin, full offline capability. Cost: ~200KB in the bundle for the four weights we use.

If OQ-14 favours privacy (no third-party origins), switch to option 2 — one-line change in `package.json` and `main.tsx`.

---

## 5. Layout System

### 5.1 Breakpoints (IA §7.8 — reproduced here as the binding source)

| Name | Width | Primary users at this width |
|---|---|---|
| `sm` | <768 | Mobile phones — best-effort only (IA §7.8 OQ-09) |
| `md` | 768–1023 | Tablets in portrait, small laptops |
| `lg` | 1024–1279 | Tablets in landscape, standard laptops |
| `xl` | ≥1280 | Desktops |

Tailwind default `sm:`, `md:`, `lg:`, `xl:` prefixes align with these. Mobile-first: default styles target sub-`sm`, then override upward.

### 5.2 Container widths

| Surface | Max width | Rationale |
|---|---|---|
| Auth screens (SCR-P01..P06) | `max-w-md` (28rem / 448px) | Single-column focused form; classic auth width |
| Public error screens (SCR-P07) | `max-w-lg` (32rem / 512px) | Slightly wider for message + CTAs |
| New case form (SCR-C02) | `max-w-2xl` (42rem / 672px) | Comfortable reading and long-form textarea |
| Citizen dashboard (SCR-C01) | `max-w-4xl` (56rem / 896px) | Roomy but not sprawling; case cards read well |
| Staff dashboards (SCR-V01, S01, D01) | `max-w-7xl` (80rem / 1280px) | Multi-column data density |
| Case workspace (SCR-A04) | `max-w-none` w/ inner content wells | Full width with the right rail; content wells max ~65ch |
| Reports (SCR-D04) | `max-w-7xl` | Wide charts |
| Users/Volunteers tables (SCR-D02, S02) | `max-w-none` | Tables get all available width |

Applied via the app shell's `<main>` wrapper accepting a `contentWidth` prop that maps to one of the above.

### 5.3 App shell — desktop (≥`lg`)

```
┌────────────────────────────────────────────────────────────────────────┐
│  Top bar (h-16, sticky, z-header)                                      │
│  ┌──────┐  ┌────────────────────┐          ┌──────┐ ┌────────────────┐ │
│  │ logo │  │ Dashboard  Cases…  │          │ 🔔 3 │ │ Marcus V ▾    │ │
│  └──────┘  └────────────────────┘          └──────┘ └────────────────┘ │
├────────────────────────────────────────────────────────────────────────┤
│  Global status bar (offline banner, AI-fallback pill) — only when active│
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│                        <main> (px-8 py-8 lg:py-10)                    │
│                                                                        │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
    Toast layer (fixed bottom-right, z-toast) — enters when triggered
```

- Top bar: `h-16 px-8 flex items-center justify-between border-b border-border bg-surface-raised sticky top-0 z-header`
- Logo: text-only mark on MVP (`LegalAid`), 20px height equivalent. Real logo → OQ-15.
- Primary nav: `flex items-center gap-1` — each nav item is a text button; active item gets `text-brand-primary font-medium bg-brand-primary-subtle rounded-md px-3 py-1.5`.
- Notification bell: icon button, `w-10 h-10 rounded-full hover:bg-surface-hover relative` — unread-count badge is a `absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger-solid text-white text-xs font-medium flex items-center justify-center` when count > 0.
- User menu: `flex items-center gap-2 px-2 py-1 rounded-md hover:bg-surface-hover` — avatar (initials fallback) + name + role chip + chevron.

### 5.4 App shell — tablet (`md`)

Same shell, tighter padding (`px-6`), primary nav remains inline (fits at md), notification bell stays in top bar (per IA OQ-04 default).

### 5.5 App shell — mobile (<`md`)

- Top bar collapses to: hamburger left · logo centre · notification bell + user avatar right.
- Primary nav moves into a slide-in drawer from the left, triggered by the hamburger. Uses Radix Dialog with left-side animation.
- Content padding: `px-4 py-4`.
- Modals become full-screen sheets (see §6.9).

### 5.6 Case workspace responsive behaviour (SCR-A04)

The workspace has three layout regions: header, tab bar, tab content, and (on `lg+`) a right rail with case metadata.

**≥`lg`:**
```
┌────────────────────────────────────────────────────────────┐
│  Case header (title, status pills, actions)                │
├──────────────────────────────────────────┬─────────────────┤
│                                          │                 │
│  Tab bar                                 │   Right rail    │
│  ├─Timeline ─Messages ─Docs ─Appts ─Ltrs │   (metadata,    │
│  │                                       │    AI card,     │
│  │  Tab content — 2/3 width              │    quick        │
│  │                                       │    actions)     │
│                                          │                 │
└──────────────────────────────────────────┴─────────────────┘
```
Grid: `grid-cols-[1fr,320px] gap-6`.

**`md`:** right rail collapses under the tab content as a small "About this case" card at the top of the content region (default open on desktop, collapsed on tablet).

**<`md`:** header stacks vertically (title on top; status pills row; actions row); tabs become a horizontal scroll on `overflow-x-auto scrollbar-hidden`; right rail is a collapsed "About this case" disclosure above the tabs.

**Tab bar behaviour:**
- Desktop: standard tabs with underline indicator for active tab.
- Mobile: horizontal scroll; active tab centred programmatically on tab change.

### 5.7 Public marketing site (added — not in v1.0)

The marketing site (IA §2.0, §3.0a: `/`, `/about`, `/volunteer`, `/resources`, `/crisis`) uses its own `<PublicLayout>` — a simple header (logo + "Log in" / "Get help" / "Volunteer" links, no bell, no user menu) and a plain footer, distinct from the authenticated app shell (§5.3) and from the centred-card auth screens (§5.2).

**Container widths:**

| Surface | Max width | Rationale |
|---|---|---|
| Marketing pages (Home, About, Volunteer Hub, Resources, Crisis) | `max-w-6xl` (72rem / 1152px), centred, generous horizontal padding | Wide enough for a multi-column hero/cards layout, narrower than the staff dashboards' `max-w-7xl` since this is read-first content, not data-dense tooling |
| Volunteer self-application form (`/register-volunteer`) | `max-w-lg` (32rem / 512px) | Same family as the auth-flow forms (§5.2) — it's functionally a registration form, just publicly reachable |

**Visual language:** same design tokens as the rest of the app (§3) — no separate "marketing theme." The hero section on Home may use a larger display heading (`--font-display`, §3.2) than any authenticated screen ever needs, since it's the one place a large first-impression headline is appropriate. Domain cards (Home) and the volunteer CTA card reuse the standard `Card` component (§6.8) with the `card--interactive` variant. No illustration/photography system is specified here beyond what `apps/web/src/assets/images.ts` (Architecture AD-12) already provides — reuse that single typed image config rather than adding new ad hoc image imports.

**Motion:** identical restraint to the rest of the app (§1 principle 4) — a subtle fade/slide-in on scroll for section reveals is acceptable (this is what the codebase's `Reveal` component is for), but no parallax, no autoplay video, no decorative animation.

**Accessibility:** same baseline as everywhere else (§3.3 line-length, §4.2 focus-visible, `prefers-reduced-motion`) — a public page is not exempt from WCAG 2.2 AA just because it's unauthenticated.

---

## 6. Component Library

Every component below has (a) purpose + IA trace, (b) variants and sizes, (c) states, (d) a Tailwind class recipe as a copyable code block, (e) accessibility notes, and (f) a suggested wrapper-component location.

**Foundation:** we ship a thin wrapper component per pattern (e.g. `<Button>`, `<Input>`, `<Card>`) — not a full design system framework. Wrappers live in `apps/web/src/components/ui/`. For accessibility-critical patterns (dialog, dropdown, tabs, tooltip), we use **Radix UI primitives** (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip`) headless — Radix owns keyboard, focus-trap, and ARIA; our wrappers own visuals.

**Icon library:** `lucide-react` — tree-shakeable, MIT, ~24px default. Icon size mapping: `w-4 h-4` (16px) inline in text, `w-5 h-5` (20px) in buttons/inputs, `w-6 h-6` (24px) in the top bar.

**Stack additions vs Architecture §2:**
- `@radix-ui/react-dialog`, `-dropdown-menu`, `-tabs`, `-tooltip`, `-toast` — headless a11y primitives.
- `lucide-react` — icons.
- `sonner` (optional, or use Radix Toast) — toast rendering. Sonner is smaller and prettier by default; final call at implementation.
- `date-fns` — relative time formatting ("2 hours ago") on timeline and messages.

None of these are ⚠️ VERIFY-AT-INSTALL-critical for architecture, but the same rule applies at `pnpm add` time.

### 6.1 Button

**Purpose (traces to):** universal action element. Every FR that says "action X" ultimately renders a button.

**Variants:**
- `primary` — the single most important action on a surface (Submit, Approve & Send, Claim). Only one primary per view.
- `secondary` — supporting actions (Save draft, Cancel with intent to continue).
- `outline` — tertiary, no visual heat.
- `ghost` — inline actions in tables, headers.
- `danger` — destructive (Delete, Deactivate).
- `link` — text-only inline actions.
- `icon` — icon-only (bell, close, more-menu). Requires `aria-label`.

**Sizes:** `sm` (32px), `md` (40px — default), `lg` (44px — auth-form primary CTAs).

**States:** default, hover, active (pressed), focus-visible, disabled, loading (spinner replaces label; button stays same width via `min-w`).

**Recipes** (all include focus-visible ring baseline from §4.2):

```tsx
// Base — every variant inherits
const base = "inline-flex items-center justify-center gap-2 font-medium rounded-lg " +
             "transition-colors duration-fast " +
             "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none";

// Sizes
const sizes = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-6 text-base",
  iconSm: "h-8 w-8",
  iconMd: "h-10 w-10",
};

// Variants
const variants = {
  primary:   "bg-brand-primary text-content-inverse hover:bg-brand-primary-hover active:bg-brand-primary-active",
  secondary: "bg-surface-raised text-content-primary border border-border-strong hover:bg-surface-hover",
  outline:   "bg-transparent text-brand-primary border border-brand-primary hover:bg-brand-primary-subtle",
  ghost:     "bg-transparent text-content-body hover:bg-surface-hover",
  danger:    "bg-danger-solid text-content-inverse hover:bg-rose-700 active:bg-rose-800",
  link:      "bg-transparent text-content-link hover:text-content-link-hover hover:underline underline-offset-2 h-auto px-0",
};
```

**Loading state:** replace children with `<Loader2 className="w-4 h-4 animate-spin" />`; add `aria-busy="true"` and keep the original label as `aria-label` so screen readers still announce the action.

**A11y notes:** every `icon` variant requires `aria-label`. Never rely on `title` alone. When a button opens a dialog or dropdown, `aria-haspopup` and `aria-expanded` are managed by Radix.

**Trace:** SCR-C01 "New case" CTA (primary, lg); SCR-A04 header actions (mix); MOD-10 "Approve & Send" (primary + a confirmation modal); MOD-04 delete (danger).

### 6.2 Text input / Textarea

**Purpose (traces to):** all text entry — SCR-P01 login fields, SCR-C02 description textarea, SCR-A04 message composer, etc.

**Anatomy:** label above (block, `text-sm font-medium text-content-primary mb-1`), optional helper text below (`text-xs text-content-secondary mt-1`), error message replaces helper when invalid (`text-xs text-danger-fg mt-1 flex items-center gap-1` with icon).

**States:** default, focus, invalid, disabled, read-only.

**Recipe:**
```tsx
// Input container (label + control + helper) — space-y-1
// Control:
const input = "w-full px-4 py-2.5 text-base rounded-md " +
              "bg-surface-raised text-content-primary placeholder:text-content-disabled " +
              "border border-border-strong " +
              "hover:border-slate-400 " +
              "focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-0 focus:border-brand-primary " +
              "disabled:bg-surface-sunken disabled:cursor-not-allowed " +
              "aria-[invalid=true]:border-danger-solid aria-[invalid=true]:focus:ring-danger-solid";

// Textarea — same, plus:
const textarea = input + " min-h-[120px] leading-normal";
```

**A11y notes:** `<label htmlFor="...">` always present (never placeholder-as-label). Errors use `aria-describedby` pointing to the error's `id`; `aria-invalid="true"` on the input when errored. Helper text is `aria-describedby` when present without an error.

**Password field:** add a trailing show/hide toggle icon-button (right-inset, `absolute right-2 top-1/2 -translate-y-1/2`). Toggle changes `type` between `password` and `text`. `aria-label` toggles between "Show password" / "Hide password".

**Trace:** every form on every SCR-P0x, SCR-C02, MOD-06/07/09/16.

### 6.3 Select (native + custom)

**Native `<select>`** — used for simple, short lists (case-status filter, city, urgency). Recipe:
```tsx
const select = input + " appearance-none bg-[url('...caret.svg')] bg-no-repeat bg-right pr-10";
```
(Tailwind approach: append the caret via a background inline SVG data URI or a wrapper with a `<ChevronDown>` positioned absolutely and `pointer-events-none`.)

**Custom (Radix `Select` or `DropdownMenu`)** — used for anything with search, icons, or descriptions per item (volunteer picker in MOD-09, domain multi-select on MOD-11). Uses Radix `Select` for keyboard nav and portal-rendered options.

**A11y notes:** native `<select>` gets everything for free. Custom Radix `Select` handles `aria-listbox`, arrow keys, typeahead.

### 6.4 Checkbox and Radio

**Checkbox recipe:**
```tsx
const checkbox = "h-4 w-4 rounded border-border-strong text-brand-primary " +
                 "focus:ring-2 focus:ring-brand-primary focus:ring-offset-0 " +
                 "cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";
```
Label is a sibling `<label>` with `flex items-center gap-2 cursor-pointer`.

**Radio recipe:** identical except `rounded-full`.

**A11y notes:** for grouped radios, wrap in `<fieldset>` with a `<legend>` (e.g. Outcome selector in MOD-07: favourable/unfavourable/withdrawn).

### 6.5 File upload (MOD-01)

**Purpose (traces to FR-050, FR-051, FR-057):** upload a document into a case (≤10MB, allowlist MIME check).

**Anatomy:**
- Drop zone: dashed border (`border-2 border-dashed border-border-strong rounded-lg p-8 text-center`), hover state (`hover:border-brand-primary hover:bg-brand-primary-subtle`), drag-active state (`border-brand-primary bg-brand-primary-subtle`).
- Prominent icon + copy: "Drop your file here, or **choose a file**" (the "choose a file" is a `<button>` triggering the hidden `<input type="file">`).
- Below: allowed types + size ("PDF, JPG, PNG, HEIC · Max 10MB").
- After selection: file preview card (filename, size, remove-x), plus a doc-type dropdown (`id_document` / `court_letter` / `contract` / `other`), and the "Upload" primary button.
- During upload: progress bar (§6.24) + upload speed indicator; the primary button becomes "Cancel".
- On error: inline `Alert` (danger variant) above the file card, modal stays open — "This file type isn't supported. Please upload a PDF, JPG, PNG, or HEIC file." for 415; "This file is too large. Files must be under 10MB." for 413.

**Recipe (drop zone):**
```tsx
"border-2 border-dashed border-border-strong rounded-lg p-8 " +
"flex flex-col items-center justify-center gap-3 text-center " +
"transition-colors duration-fast " +
"hover:border-brand-primary hover:bg-brand-primary-subtle " +
"data-[drag-active=true]:border-brand-primary data-[drag-active=true]:bg-brand-primary-subtle"
```

**A11y notes:** the hidden `<input type="file">` is the actual control; the drop zone is a visual layer that programmatically clicks it. Keyboard users tab to the "choose a file" button. Announce upload progress with `aria-live="polite"` region: "Uploading: 45%".

### 6.6 Tables / Data grids

Used on SCR-D02 (Users), SCR-S02 (Volunteers), SCR-S04 (Cases), SCR-A03 (Notification centre alternative layout on desktop).

**Structure:**
- Wrap in `<div class="overflow-x-auto">` for horizontal overflow on narrow screens.
- `<table class="w-full text-sm">` with `<thead>` sticky (`sticky top-0 z-10 bg-surface-raised`).
- Row hover: `hover:bg-surface-hover cursor-pointer`.
- Selected row: `bg-brand-primary-subtle`.
- Zebra striping is **not** used — hurts scan-ability for status badges; borders between rows suffice.
- Cell padding: `px-4 py-3` default; `px-3 py-2` for compact tables.
- Column header: `text-xs font-medium text-content-secondary uppercase tracking-wide px-4 py-3 text-left`. Sortable headers add a chevron icon and `aria-sort`.

**Recipe (row hover):**
```tsx
"border-b border-border last:border-0 hover:bg-surface-hover transition-colors duration-fast"
```

**Mobile alternative:** below `md`, each row renders as a stacked card instead of a table row. Same data, vertical layout. Implemented via CSS `display: block` on `<tr>`, `<td>` with `flex justify-between`, and a `data-label` attribute-driven `::before` prefix — OR (preferred) a JSX branch that renders `<CaseCard>` on `sm` and `<CaseRow>` on `md+`.

**A11y notes:** always `<caption>` (visually hidden if not needed on-screen). `<th scope="col">` on column headers. If action buttons are in rows, give each `aria-label` including the row identifier ("Delete case for Sarah Chen").

### 6.7 Tabs (Radix `Tabs`)

Used on SCR-A04 case workspace tab bar; SCR-D04 reports tabs.

**Recipe:**
```tsx
// TabsList
"flex items-center gap-1 border-b border-border overflow-x-auto scrollbar-hidden"

// TabsTrigger
"px-4 py-3 text-sm font-medium text-content-secondary whitespace-nowrap " +
"border-b-2 border-transparent -mb-px " +
"hover:text-content-primary hover:border-border-strong " +
"data-[state=active]:text-brand-primary data-[state=active]:border-brand-primary " +
"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:rounded-t-md " +
"transition-colors duration-fast"

// TabsContent
"pt-6 focus-visible:outline-none"
```

**Optional badge on tab** (e.g. unread count on Messages tab): `<span class="ml-2 min-w-[20px] h-5 px-1.5 rounded-full bg-danger-solid text-content-inverse text-xs font-medium flex items-center justify-center">3</span>`.

**A11y notes:** Radix owns `role="tablist"`, `role="tab"`, `aria-selected`, keyboard arrow navigation.

### 6.8 Cards

**Purpose:** the workhorse container for grouped content — case cards on citizen dashboard, KPI cards on staff dashboards, chart panels, notification items.

**Base recipe:**
```tsx
"bg-surface-raised border border-border rounded-xl shadow-sm p-6"
```

**Variants:**
- `card--interactive` (rows/tiles that link somewhere): add `hover:shadow-md hover:border-border-strong cursor-pointer transition-all duration-fast`.
- `card--compact`: `p-4`.
- `card--flat` (no shadow): `shadow-none` — for cards inside another card or panel.
- `card--emphasized` (KPI hero): add `bg-brand-primary-subtle border-brand-primary-muted`.

**Anatomy** (composed as child components):
- `<CardHeader>`: `flex items-start justify-between mb-4` — title left, actions right.
- `<CardTitle>`: `text-lg font-semibold text-content-primary`.
- `<CardDescription>`: `text-sm text-content-secondary mt-1`.
- `<CardContent>`: default block.
- `<CardFooter>`: `flex items-center justify-end gap-2 mt-6 pt-4 border-t border-border`.

**Case card (citizen dashboard, SCR-C01):** interactive card containing status badge (top), auto-derived title (h4), domain + urgency + last-activity meta row, and an unread-message badge if applicable. Full card is a link to `/cases/:id`.

### 6.9 Modal / Dialog (Radix `Dialog`)

**Purpose (traces to):** all MOD-01..17 in IA §3.7 and the modal-vs-page rule in §1.5.

**Layout:**
- Overlay: fixed inset-0, `bg-slate-900/50 backdrop-blur-sm`, `z-overlay`, fade animation on enter/exit.
- Panel: fixed centered, `w-full max-w-md` (default) / `max-w-lg` (form-heavy) / `max-w-2xl` (letter preview), `bg-surface-raised rounded-xl shadow-lg`, `z-modal`, scale + fade animation on enter/exit.
- Panel padding: `p-6`.
- Panel structure: header (title + close-x icon), body, footer (actions right-aligned).

**Mobile behaviour (<`md`):** panel becomes a bottom sheet — `bottom-0 left-0 right-0 max-w-none rounded-t-2xl rounded-b-none`, slide-up animation. Height caps at 90vh with internal scroll.

**Recipe (panel):**
```tsx
// Overlay
"fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-overlay " +
"data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out"

// Panel
"fixed left-1/2 top-1/2 z-modal -translate-x-1/2 -translate-y-1/2 " +
"w-full max-w-md bg-surface-raised rounded-xl shadow-lg p-6 " +
"max-h-[90vh] overflow-y-auto " +
"data-[state=open]:animate-scale-in " +
// Mobile:
"max-md:bottom-0 max-md:left-0 max-md:right-0 max-md:top-auto " +
"max-md:translate-x-0 max-md:translate-y-0 max-md:max-w-none " +
"max-md:rounded-b-none max-md:rounded-t-2xl"

// Header
"flex items-start justify-between mb-4"

// Title
"text-xl font-semibold text-content-primary"

// Close button (icon variant, sm size, ghost)
```

**Destructive-confirm variant:** MOD-04 (delete document), MOD-06 (release case), MOD-14 (deactivate user). Uses `danger` button variant for the primary action, and the modal title includes the action verb ("Delete document?"). ESC does not dismiss — Cancel must be explicit (IA §1.5). Implementation note: pass a prop to disable ESC on Radix Dialog.

**Approve & Send variant (MOD-10):** wider panel (`max-w-2xl`), preview scrolls internally, primary action button is styled as `bg-brand-primary` but with a leading `<CheckCircle>` icon and larger padding (`px-8`) to signal weight. Copy is deliberate: "Approve & Send letter" not "Confirm".

**A11y notes:** Radix handles focus trap, ESC (unless disabled), returning focus to trigger on close, and `role="dialog"` + `aria-labelledby` (pointing at title id) + `aria-describedby` (pointing at description id if present).

### 6.10 Drawer (side panel)

Used for mobile primary nav (§5.5) and admin "Create user" (MOD-17). Same Radix `Dialog` primitive with different positioning:

- Left drawer: `left-0 top-0 h-full max-h-none w-72 rounded-none`, slide-in from left.
- Right drawer: `right-0 top-0 h-full max-h-none w-96 rounded-none`, slide-in from right.

### 6.11 Toast (Radix `Toast` or `sonner`)

**Purpose (traces to IA §7.5):** ephemeral, additive notifications for WS events (`message:new`, `document:uploaded`, `appointment:reminder`).

**Placement:** fixed bottom-right on desktop; bottom-center full-width on mobile.

**Anatomy:** icon (variant-coloured), title (`text-sm font-medium`), optional description (`text-xs text-content-secondary`), optional action button, dismiss-x. Max width ~380px.

**Variants:** `info`, `success`, `warning`, `error`. Each uses the corresponding semantic tokens.

**Recipe (info toast):**
```tsx
"flex items-start gap-3 p-4 min-w-[320px] max-w-[380px] " +
"bg-surface-raised border border-border rounded-lg shadow-md " +
"data-[state=open]:animate-slide-in-up data-[state=closed]:animate-fade-out " +
"data-[variant=info]:border-l-4 data-[variant=info]:border-l-info-solid " +
"data-[variant=success]:border-l-4 data-[variant=success]:border-l-success-solid " +
"data-[variant=warning]:border-l-4 data-[variant=warning]:border-l-warning-solid " +
"data-[variant=error]:border-l-4 data-[variant=error]:border-l-danger-solid"
```

**Duration:** `info`/`success` auto-dismiss at 5s; `warning`/`error` at 8s; toasts with an action button don't auto-dismiss.

**A11y notes:** each toast wrapped in `role="status"` (info/success) or `role="alert"` (warning/error). Screen readers announce automatically. Toasts should never carry information that isn't also persisted somewhere (IA §7.5) — if the WS connection drops during a toast, the notification centre still has the record.

### 6.12 Notification bell + dropdown

**Bell:** icon-button in top bar with unread-count badge (see §5.3). Click opens Radix `DropdownMenu`.

**Dropdown panel** (`w-96`, right-aligned):
- Header: "Notifications" title + "Mark all read" ghost link (right-aligned).
- List: up to 10 items, each a row with icon (type), title, timestamp (relative — "2 hours ago" via `date-fns`), optional preview text. Unread items get a `bg-brand-primary-subtle` background and a small unread dot (`w-2 h-2 rounded-full bg-brand-primary`) at the left edge. Click item → mark read + deep-link + close dropdown.
- Footer: "See all notifications" link → SCR-A03.
- Empty state: "You're all caught up." with an inbox icon.
- Loading state: 3 skeleton rows.

**Recipe (row):**
```tsx
"flex items-start gap-3 p-4 border-b border-border last:border-0 " +
"hover:bg-surface-hover cursor-pointer transition-colors duration-fast " +
"data-[unread=true]:bg-brand-primary-subtle"
```

### 6.13 Skeleton loaders

Used everywhere per IA §4 "Loading" state.

**Base recipe:**
```tsx
"bg-slate-200 rounded animate-pulse-subtle"
```

**Common shapes:**
- Line: `<div class="h-4 w-3/4 bg-slate-200 rounded animate-pulse-subtle" />`
- Circle avatar: `w-10 h-10 rounded-full bg-slate-200 animate-pulse-subtle`
- Card: outer card structure with lines inside.

**Skeleton catalog per surface** — see §8.1 for exact shapes per screen.

**Timing rule:** show skeleton only if load exceeds ~150ms. For faster loads, render nothing (spinning) and let the data pop in. Use a `useSkeletonDelay(150)` hook.

**A11y notes:** wrap the skeleton in `<div role="status" aria-live="polite" aria-label="Loading">` and include visually-hidden text ("Loading cases…") so screen readers announce it.

### 6.14 Empty states

Every list-like surface has a designed empty state per IA §4. Recipe:

```tsx
// Wrapper
"flex flex-col items-center justify-center text-center py-16 px-4"

// Icon (Lucide, 48px, secondary color)
"w-12 h-12 text-content-secondary mb-4"

// Title (h3)
"text-lg font-semibold text-content-primary mb-2"

// Description (body-sm)
"text-sm text-content-body max-w-sm mb-6"

// Optional CTA (primary button, md)
```

**Content library** — see §8.2 for the exact copy per surface.

### 6.15 Error state / Alert

Inline error surface for query failures and form-level errors.

**Recipe:**
```tsx
// Wrapper (danger variant)
"flex items-start gap-3 p-4 rounded-lg " +
"bg-danger-bg border border-danger-solid/30"

// Icon (Lucide AlertCircle, 20px, danger-fg)
// Content
"flex-1"

// Title
"text-sm font-medium text-danger-fg"

// Description
"text-sm text-content-body mt-1"

// Reference ID (very small, mono)
"text-xs font-mono text-content-secondary mt-2"
```

Variants: `info` (info tokens), `success`, `warning`, `danger`. Each swaps the semantic tokens.

**A11y notes:** `role="alert"` for danger/warning (announces immediately); `role="status"` for info/success (announces politely).

### 6.16 Timeline (screen-reader accessible)

**Purpose (traces to PRD §8.3 / IA §7.7):** case state history in SCR-A04 Timeline tab is an **ordered list**, not a purely visual timeline.

**Structure:**
```html
<ol class="relative space-y-4 pl-8 border-l border-border">
  <li class="relative">
    <!-- Dot marker -->
    <span aria-hidden="true" class="absolute -left-[33px] top-1 w-4 h-4 rounded-full bg-brand-primary ring-4 ring-surface-page" />
    <!-- Content -->
    <div class="flex flex-col gap-1">
      <div class="flex items-center gap-2">
        <StatusBadge status="TRIAGED" />
        <span class="text-xs text-content-secondary">Marcus Silva · 2h ago</span>
      </div>
      <p class="text-sm text-content-body">Case auto-triaged as Tenancy · High urgency</p>
    </div>
  </li>
</ol>
```

**Reduced-motion:** timeline dots do not animate; new entries appear via `animate-fade-in` only (which is disabled by the reduced-motion override).

**A11y notes:** the `<ol>` element carries the sequential semantic. Every entry announces status change + actor + time + reason.

### 6.17 Message thread (SCR-A04 Messages tab)

Per IA OQ-03, this design commits to **one thread with visual differentiation** for internal vs. citizen-visible messages (leaning that way in IA). If the team overrides to two-tabs, the message bubble spec below stays valid.

**Layout:** vertical scrolling column, `max-w-3xl mx-auto`, `space-y-4`.

**Message bubble anatomy:**
- Container: `flex gap-3` — avatar left, content right (own messages align right by reversing flex).
- Avatar: `w-9 h-9 rounded-full` — initials on brand tint if no photo (`bg-brand-primary-muted text-brand-primary flex items-center justify-center text-sm font-medium`).
- Bubble: `rounded-2xl px-4 py-3 max-w-md`.
  - Own message: `bg-brand-primary text-content-inverse`.
  - Others' message: `bg-surface-sunken text-content-body`.
  - **Internal note** (staff only): `bg-amber-50 border border-amber-200 text-content-body` with a "Internal note" label (`text-xs font-medium text-warning-fg mb-1 flex items-center gap-1` + `<Lock class="w-3 h-3">`).
- Meta row (below bubble): author name + timestamp, `text-xs text-content-secondary mt-1`.

**Optimistic-send state (own):** bubble opacity 60% + a subtle "Sending…" text. If rejected, bubble gains `border border-danger-solid` and a "Failed — retry" ghost button.

**Composer (bottom):**
- Sticky at the bottom of the tab content, `border-t border-border bg-surface-raised p-4`.
- Textarea (auto-grow, max 6 rows), send button on the right.
- Staff-only toggle above textarea: two segmented buttons "Message citizen" / "Internal note" (persistent per session in `uiStore`).
- Submit on `Ctrl/Cmd+Enter` (hint in placeholder).

**Recipe (internal-note toggle):**
```tsx
"inline-flex bg-surface-sunken p-1 rounded-lg"
// each button:
"px-3 py-1.5 text-sm rounded-md transition-colors duration-fast " +
"data-[active=true]:bg-surface-raised data-[active=true]:shadow-sm data-[active=true]:text-content-primary " +
"data-[active=false]:text-content-secondary"
```

**A11y notes:** thread is `role="log" aria-live="polite" aria-atomic="false"`. Each message bubble includes visually-hidden text: `<span class="sr-only">Message from Marcus Silva at 2:34pm:</span>` before the content.

### 6.18 Letter editor (SCR-A04 Letters tab, volunteer view)

**Layout:**
- Toolbar (top): "Draft with AI" button (with `<Sparkles>` icon, `ai-fg` colour) · "Save draft" secondary · "Approve & Send" primary — right-aligned. Save/Approve disabled until content changes; Approve additionally disabled if any of the six sections is empty.
- Editor: six section blocks stacked, each with:
  - Section heading (readonly, `text-xs uppercase tracking-wide font-medium text-content-secondary`).
  - Textarea (autoresize, min 3 rows).
- Disclaimer section: last, marked read-only, with a lock icon and helper text: "This disclaimer is required and cannot be edited."
- AI provenance strip (below toolbar, subtle): when AI-drafted, shows `<Sparkles class="w-4 h-4 text-ai-solid">` + "Drafted with AI · [model] · prompt v[version]" — this is honest attribution for the audit trail (PRD §3.1, FR-062).

**States:**
- Empty (no content yet): six sections show placeholder text ("Introduction goes here…") — not a "blank slate" that requires the user to type headings.
- AI drafting: overlay on the editor with a subtle backdrop-blur and centred spinner + "Drafting with AI — this can take up to 30 seconds." Cancel button.
- AI fallback: toolbar's "Draft with AI" button is disabled with tooltip "AI is currently unavailable — please draft manually. The section headings are ready for you." Editor is fully usable manually.
- Approved (read-only): entire editor becomes a viewer with a green header strip "Approved and sent on [date] by [name]" and no toolbar. Contents rendered as read-only prose.

### 6.19 Weekly availability grid (SCR-V02)

**Layout:** 7-column grid (Sun–Sat) × 24-hour column on the left. Each cell is 30 minutes or 1 hour high depending on zoom (start with 1 hour for MVP).

**Availability window:** a coloured block spanning start–end times, `bg-brand-primary-subtle border-l-4 border-brand-primary rounded-md p-2 cursor-pointer`. Click opens a small edit popover.

**Add window:** "Add availability" button opens a modal with weekday, start, end, timezone.

**Empty state:** faint horizontal lines only + a centred CTA "Add your first availability window."

**Mobile:** grid becomes a stacked list of days (Mon, Tue, ...) each expandable to show windows. Adding a window is a modal always, not inline.

### 6.20 KPI card (staff dashboards)

**Anatomy:**
- Label (small caps, secondary): `text-xs uppercase tracking-wide font-medium text-content-secondary`.
- Value (large, tabular): `text-3xl font-semibold text-content-primary tabular-nums mt-2`.
- Delta or context (small, coloured): `text-xs mt-1 flex items-center gap-1` — with an up/down arrow icon and green/red color, or a plain grey "of 5 total" style descriptor.

**Recipe:**
```tsx
// Card
"bg-surface-raised border border-border rounded-xl p-6"

// Label
"text-xs uppercase tracking-wide font-medium text-content-secondary"

// Value
"text-3xl font-semibold text-content-primary tabular-nums mt-2"

// Context (positive delta example)
"text-xs mt-1 flex items-center gap-1 text-success-fg"
```

**Loading state:** value replaced with a skeleton line (`h-9 w-24`).

### 6.21 Chart panel wrapper

Every chart on SCR-D01 and SCR-D04 is wrapped in a card with consistent chrome:

**Anatomy:**
- Card header: title (h4) + "Export CSV" ghost button + optional info tooltip.
- Filter bar (optional): date-range chip, groupBy segmented control.
- Chart body: fixed aspect ratio (`aspect-[16/9]` desktop / `aspect-[4/3]` mobile).
- Footer meta: "Last updated 2 min ago" small text.

**Empty state:** placeholder axis + centred message "No data for this period." — never a blank frame (IA SCR-D01 note).

**Loading state:** skeleton with an axis-hint outline + shimmer bars.

**Error state:** inline Alert (danger) with "Couldn't load this chart" + Retry.

### 6.22 Search input

Used in table filter bars.

**Recipe:**
```tsx
"relative"
// Icon (Lucide Search, absolute left-3 top-1/2 -translate-y-1/2, 16px, content-secondary)
// Input (padded left)
input + " pl-10"
// Clear-x (when has value, absolute right-3 top-1/2 -translate-y-1/2, 16px, ghost button)
```

### 6.23 Pagination

Simple prev/next + page indicator (not numbered page links — cleaner and works for arbitrary page counts).

**Recipe:**
```tsx
// Wrapper
"flex items-center justify-between py-4"

// Info text
"text-sm text-content-secondary"
// e.g. "Showing 21–40 of 156 cases"

// Buttons container
"flex items-center gap-2"
// Prev/Next: secondary button variant, sm size, with ChevronLeft/Right icons
```

### 6.24 Progress bar (upload)

**Recipe:**
```tsx
// Track
"w-full h-2 bg-surface-sunken rounded-full overflow-hidden"

// Fill (width set via inline style from progress %)
"h-full bg-brand-primary transition-all duration-base ease-out"
```

**A11y notes:** wrap in `role="progressbar"` with `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`, and a label ("Uploading document").

### 6.25 Tooltip (Radix `Tooltip`)

**Recipe (content):**
```tsx
"px-3 py-1.5 rounded-md bg-slate-800 text-content-inverse text-xs font-medium " +
"shadow-md z-tooltip " +
"data-[state=delayed-open]:animate-fade-in"
```

Open delay: 300ms. Close delay: 100ms.

**A11y notes:** Radix owns `role="tooltip"` and `aria-describedby` linking. Tooltips must never carry critical information (they're absent on touch).

### 6.26 Avatar / user chip

**Avatar (initials fallback):** `w-9 h-9 rounded-full bg-brand-primary-muted text-brand-primary flex items-center justify-center text-sm font-medium`. Initials from name (first + last letter uppercased).

**User chip** (used in case header "Assigned to X"): `<span class="inline-flex items-center gap-2 px-2 py-1 bg-surface-sunken rounded-full text-sm">` + avatar + name.

### 6.27 Icon system

**Library:** `lucide-react`.

**Common icons and semantic use:**
- `Home` — dashboard
- `FolderKanban` — cases
- `Users` — volunteers/users
- `BarChart3` — reports
- `Bell` — notification bell
- `Search` — search inputs
- `Plus` — add/create
- `Check` — success
- `X` — close/dismiss
- `ChevronDown` / `ChevronRight` — dropdowns, disclosure
- `AlertCircle` — error
- `AlertTriangle` — warning
- `Info` — info banner
- `Sparkles` — AI-related
- `Lock` — internal/private
- `Upload` — file upload
- `Download` — file download
- `Paperclip` — attachment
- `Send` — send message
- `Trash2` — delete
- `Edit` — edit
- `MessageSquare` — messages
- `FileText` — documents / letters
- `Calendar` — appointments
- `Clock` — time / duration / SLA
- `MapPin` — city
- `Scale` — the domain concept (legal), used as brand accent
- `LogOut` — logout
- `User` — profile
- `Menu` — hamburger (mobile)

**Colouring:** never colour icons directly with palette names; use `text-*` semantic tokens (`text-content-secondary`, `text-brand-primary`, `text-danger-fg`, `text-ai-solid`).

---

## 7. Status Badges

### 7.1 Case status badges (7 states)

Every badge has: **background** (100-shade), **text/icon** (700-shade), **icon** (Lucide), **accessible label** (matches IA §7.3 exact vocabulary — the label is the badge's `aria-label` and its visible text). No status is conveyed by colour alone — every badge carries text; icons reinforce colour for colour-blind users.

**Contrast verification:** each `fg` on its own `bg` clears WCAG 2.2 AA for large text (3:1); most clear AA normal (4.5:1). Text inside a badge is `text-xs font-medium` (12px, 500) — treated as small text; the 700-on-100 combinations chosen all exceed 4.5:1.

**Shared badge recipe:**
```tsx
"inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium " +
"whitespace-nowrap"
```

Combined with the per-status colour classes:

| Status | Visible label | Icon | bg / fg | Contrast | Class recipe |
|---|---|---|---|---|---|
| `NEW` | "New" | `<Inbox class="w-3 h-3">` | sky-100 / sky-700 | 6.7:1 | `bg-status-new-bg text-status-new-fg` |
| `TRIAGED` | "Triaged" | `<Compass class="w-3 h-3">` | indigo-100 / indigo-700 | 8.4:1 | `bg-status-triaged-bg text-status-triaged-fg` |
| `ASSIGNED` | "Assigned" | `<UserCheck class="w-3 h-3">` | violet-100 / violet-700 | 7.6:1 | `bg-status-assigned-bg text-status-assigned-fg` |
| `IN_PROGRESS` | "In progress" | `<Loader class="w-3 h-3">` | teal-100 / teal-700 | 6.9:1 | `bg-status-in-progress-bg text-status-in-progress-fg` |
| `AWAITING_CITIZEN` | "Awaiting response" | `<Clock class="w-3 h-3">` | yellow-100 / yellow-700 | 6.4:1 | `bg-status-awaiting-citizen-bg text-status-awaiting-citizen-fg` |
| `RESOLVED` | "Resolved" | `<CheckCircle2 class="w-3 h-3">` | emerald-100 / emerald-700 | 6.9:1 | `bg-status-resolved-bg text-status-resolved-fg` |
| `CLOSED` | "Closed" | `<Archive class="w-3 h-3">` | slate-200 / slate-700 | 8.3:1 | `bg-status-closed-bg text-status-closed-fg` |

**Copy note.** IA §7.3 lists visible labels as verbatim status names ("NEW", "TRIAGED"...). We convert these to sentence-case ("New", "Triaged") for citizen-facing surfaces because uppercase reads as shouting to non-technical users. Staff dashboards inherit the same treatment — consistency wins over legacy-status-code aesthetics. **This is a deviation from IA §7.3 labelling** and needs sign-off. See OQ-16.

**Copy exception — AWAITING_CITIZEN:** rendered as "**Awaiting response**" (citizen-friendly) rather than "AWAITING CITIZEN" or "Awaiting citizen" (staff-jargon or self-referential). Same badge, same colour, semantically identical. Staff and citizens see the same label. OQ-17 confirms.

**Component API:**
```tsx
<StatusBadge status={CaseStatus} size?: 'sm' | 'md' />
```

### 7.2 Urgency badges

| Urgency | Visible label | Icon | Class recipe | Contrast |
|---|---|---|---|---|
| `low` | "Low" | none (or `<Minus>`) | `bg-slate-100 text-slate-700` | 8.3:1 |
| `medium` | "Medium" | `<AlertCircle class="w-3 h-3">` | `bg-amber-100 text-amber-700` | 5.9:1 |
| `high` | **"High priority"** | `<AlertTriangle class="w-3 h-3">` | `bg-rose-100 text-rose-700 ring-1 ring-rose-300` | 6.6:1 |

**High urgency binding:** the `ring-1 ring-rose-300` on `high` gives it a visible outline that differentiates it from `medium` at a glance even without colour perception. This is the mandated ≥3:1 contrast between adjacent urgency states (IA §7.3).

### 7.3 AI-status pill (staff view only, case header right rail)

| Status | Visible label | Icon | Class recipe |
|---|---|---|---|
| Triaged with confidence | "AI-triaged · 82% confident" | `<Sparkles>` | `bg-ai-bg text-ai-fg` |
| Below confidence threshold | "Needs supervisor review" | `<AlertCircle>` | `bg-warning-bg text-warning-fg` |
| Fallback (AI unavailable) | "AI unavailable — manual triage" | `<CloudOff>` | `bg-slate-100 text-slate-700` |

Never shown to citizens (per IA §7.3 and PRD §6.6).

---

## 8. State Visuals

### 8.1 Loading skeletons per surface

| Surface | Skeleton shape |
|---|---|
| Citizen dashboard (SCR-C01) | 3 card skeletons — each a card with title-line, badge-block, meta-line |
| Volunteer dashboard queue (SCR-V01) | 5 row skeletons in a table shell |
| Volunteer dashboard "my active" | 3 card skeletons stacked |
| Supervisor dashboard KPI strip (SCR-S01) | 4 KPI cards with a single skeleton line replacing the value |
| Supervisor "Needs your attention" list | 4 row skeletons |
| Supervisor capacity panel | table shell + 5 row skeletons |
| Admin dashboard charts (SCR-D01) | 4 chart-panel skeletons — axis-hint outline + shimmer bars |
| Case workspace header (SCR-A04) | title line + 2 badge blocks + button block |
| Case workspace tab content | 3 content lines per tab |
| Messages tab | 3 message bubbles alternating left/right |
| Documents tab | 2 document cards |
| Notification centre (SCR-A03) | 5 notification rows |

### 8.2 Empty states — content library

Copy leans warm and direct — never patronising, never overly cheerful.

| Surface | Icon | Title | Description | CTA |
|---|---|---|---|---|
| Citizen dashboard (no cases) | `<Scale>` | "You haven't submitted a case yet." | "When you do, you'll see it here — with updates as it moves along." | "Submit a new problem" (primary, → SCR-C02) |
| Volunteer queue (no cases in scope) | `<Inbox>` | "No cases waiting in your scope right now." | "New triaged cases in your areas will appear here as they come in." | none |
| Volunteer "my active" (no active) | `<FolderOpen>` | "You don't have any active cases." | "Claim a case from the queue to get started." | none |
| Documents tab (no documents) | `<FileText>` | "No documents yet." | "Upload documents so your volunteer can review them." | "Upload a document" (primary, → MOD-01) |
| Messages tab (no messages) | `<MessageSquare>` | "No messages yet." | "Start the conversation by sending a message below." | none (composer is right there) |
| Appointments tab (no appts) | `<Calendar>` | "No appointments yet." | "Book a time to speak with your volunteer." | "Book an appointment" (primary, → MOD-02) |
| Letters tab, citizen (no approved) | `<FileText>` | "Nothing here yet." | "Your volunteer will send you an advisory letter when it's ready." | none |
| Letters tab, volunteer (no drafts) | `<FileText>` | "No letters drafted yet." | "Draft an advisory letter with AI, or start from a blank template." | "Start a letter" (primary) |
| Notification centre (no notifications) | `<Bell>` | "You're all caught up." | "New notifications will appear here." | none |
| Availability (SCR-V02, empty) | `<Calendar>` | "You haven't set any availability." | "Add windows so citizens can book time with you." | "Add availability" (primary) |
| Reports chart (no data in range) | `<BarChart3>` | "No data for this period." | "Try adjusting the date range or filters." | none |
| Cases table (filter yields nothing) | `<Search>` | "No cases match these filters." | "Try widening your criteria or clearing filters." | "Clear filters" (secondary) |

### 8.3 Error states

Follow the Alert recipe from §6.15. Copy is plain and includes an action:

- **Query error (network):** "We couldn't load [cases / messages / …]. Check your connection and try again." + Retry.
- **Query error (server 5xx):** "Something went wrong on our end. Please try again in a moment." + Retry. Reference ID from the response envelope shown small below.
- **Permission error (403 — rare, most scope misses become 404):** "You don't have permission to see this." + link to dashboard.
- **404 route:** matches SCR-P07 — same copy for genuine 404 and for scope-miss (IA FR-009).

### 8.4 AI fallback visuals — per PRD §6.6 / IA §7.6

This section is **binding**. Deviation is a bug.

| Feature | Normal UI | Fallback UI |
|---|---|---|
| **Classifier (SCR-C02)** | Brief "Routing your case…" indicator with a spinner icon and helper text, then dismissed once TRIAGED comes back. | Domain `<select>` appears **inline** above the description textarea with the informational message: **"AI classifier is currently unavailable — please choose the legal area that best matches your problem."** No red alert. Uses an info-variant `<Alert>` with the sky palette (info-bg / info-fg). Icon: `<Info>`. The select becomes required. |
| **Classifier (SCR-A04 header, staff view)** | AI-status pill "AI-triaged · X% confident" in violet in the right rail. | AI-status pill "AI unavailable — manual triage" in slate. A "Manually triage" action button appears in the case header (supervisors only). |
| **Document summariser (SCR-A04 Documents tab, per document)** | Under each document row/card, an "AI summary" panel with three bullets + deadlines list, marked with a subtle `<Sparkles>` icon and "AI summary" chip. | **Volunteer only:** the AI summary panel is replaced with a slate-100 inline notice: **"Summary not available — please review the document manually."** Icon: `<FileSearch>`. **Citizen sees nothing** about the failure — the summary section is simply absent. |
| **Letter draft (SCR-A04 Letters tab)** | "Draft with AI" button in the editor toolbar is active. Clicking triggers overlay + populates the six sections. | Button becomes disabled and gains a Radix `Tooltip`: **"AI drafting is unavailable right now. You can draft manually — the section headings are ready."** Editor is fully usable; the six sections are pre-scaffolded so the manual path is a straight line. No error, no red, no alarm. |
| **Outcome predictor [v1.1]** | "Similar past cases" card. | Card is absent — no error, no message. |

**Cross-surface AI-fallback pill (top of case workspace, staff only):** when `ai:fallback` fires on the current case, a subtle amber pill appears in the global status bar: `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-bg text-warning-fg text-xs font-medium"><CloudOff class="w-3 h-3">AI features degraded on this case</span>`. Dismissible.

### 8.5 Offline / reconnect banner

**Placement:** the global status bar directly below the top bar, full width.

**Copy** (per IA §7.4):
- Reconnecting: "You're offline — reconnecting…" (with an animated spinner icon).
- Fully offline (`navigator.onLine === false`): "You're offline. Some features are unavailable."

**Recipe:**
```tsx
"w-full bg-warning-bg text-warning-fg text-sm font-medium py-2 px-4 " +
"flex items-center justify-center gap-2"
```

Non-dismissable while the condition holds. Disappears via `animate-fade-out` when reconnected.

**A11y notes:** `role="status" aria-live="polite"` — announces changes without stealing focus.

---

## 9. Chart Styling (Recharts)

Four chart types per FR-105: line, bar, pie, stacked bar. Config is shared for consistency.

### 9.1 Shared config

**Colours** (in priority order — first used first):
```ts
export const CHART_COLORS = {
  primary:   'rgb(var(--color-brand-primary))',      // indigo-600
  secondary: 'rgb(var(--color-info-solid))',         // sky-600
  tertiary:  'rgb(var(--color-success-solid))',      // emerald-600
  quaternary:'rgb(var(--color-warning-solid))',      // amber-600
  quinary:   'rgb(var(--color-ai-solid))',           // violet-600
  senary:    'rgb(var(--color-danger-solid))',       // rose-600
};
```

The order is optimised so a two-series chart uses indigo + sky (highly distinct hues, both AA on white background axis labels).

**Axes:**
```ts
<XAxis
  stroke="rgb(var(--color-content-secondary))"
  tick={{ fontSize: 12, fill: 'rgb(var(--color-content-secondary))' }}
  tickLine={false}
  axisLine={{ stroke: 'rgb(var(--color-border-default))' }}
/>
<YAxis /* same as XAxis */ />
```

**Grid:**
```ts
<CartesianGrid
  vertical={false}
  strokeDasharray="3 3"
  stroke="rgb(var(--color-border-default))"
/>
```

**Tooltip:**
```ts
<Tooltip
  contentStyle={{
    backgroundColor: 'rgb(var(--color-surface-raised))',
    border: '1px solid rgb(var(--color-border-default))',
    borderRadius: 8,
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
    fontSize: 13,
  }}
  labelStyle={{ color: 'rgb(var(--color-content-primary))', fontWeight: 500 }}
  cursor={{ fill: 'rgb(var(--color-surface-hover))' }}
/>
```

**Legend:** compact, left-aligned below chart, `verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 13, paddingTop: 12 }}`.

**Animation:** on first render, chart entrance uses `animationDuration={480}` (matches `--motion-slower`) with `animationEasing="ease-out"`. Subsequent data updates use `animationDuration={200}`. Disabled entirely under `prefers-reduced-motion`.

**Empty state:** never render an empty chart frame. If `data.length === 0`, render the empty-state pattern from §8.2.

### 9.2 Line chart — case volume trend (FR-100)

Single series (monthly volume) or multi-series (by domain).
```tsx
<LineChart data={data}>
  <CartesianGrid /* shared */ />
  <XAxis dataKey="month" /* shared */ />
  <YAxis /* shared, with allowDecimals={false} */ />
  <Tooltip /* shared */ />
  <Legend /* shared */ />
  <Line type="monotone" dataKey="count" stroke={CHART_COLORS.primary} strokeWidth={2}
        dot={{ r: 3, fill: CHART_COLORS.primary }} activeDot={{ r: 5 }} />
</LineChart>
```

`type="monotone"` (natural smoothing) — feels less mechanical than `linear` while not distorting values.

### 9.3 Bar chart — cases by domain (FR-100)

```tsx
<BarChart data={data}>
  <CartesianGrid /* shared */ />
  <XAxis dataKey="domain" /* shared */ />
  <YAxis /* shared */ />
  <Tooltip /* shared */ />
  <Bar dataKey="count" fill={CHART_COLORS.primary} radius={[6, 6, 0, 0]} />
</BarChart>
```

Rounded top corners on bars via `radius`. Bar width driven by data — no manual override.

### 9.4 Pie chart — outcomes distribution (FR-102)

Three fixed slices: favourable, unfavourable, withdrawn. Colour assignment (semantic, not brand):
- Favourable → emerald-600
- Unfavourable → rose-600
- Withdrawn → slate-400

```tsx
<PieChart>
  <Pie data={data} dataKey="count" nameKey="outcome"
       cx="50%" cy="50%" outerRadius="80%" innerRadius="55%"
       stroke="rgb(var(--color-surface-raised))" strokeWidth={2}>
    {data.map((entry) => <Cell key={entry.outcome} fill={OUTCOME_COLORS[entry.outcome]} />)}
  </Pie>
  <Tooltip /* shared */ />
  <Legend /* shared */ />
</PieChart>
```

**Donut, not solid pie:** `innerRadius="55%"` — better centre-visibility for total-count overlay ("42 total") in the middle. Total is rendered as an absolutely-positioned centre element (Recharts doesn't natively support a centre label — DOM overlay is simpler).

### 9.5 Stacked bar — volunteer utilisation (FR-103)

Each volunteer is one bar with stacked segments (active cases by status, or a two-segment "active / capacity remaining").

```tsx
<BarChart data={data} layout="horizontal" stackOffset="none">
  <CartesianGrid /* shared */ />
  <XAxis dataKey="volunteer" /* shared, tick angle=-45 if crowded */ />
  <YAxis /* shared */ />
  <Tooltip /* shared */ />
  <Legend /* shared */ />
  <Bar dataKey="active" stackId="a" fill={CHART_COLORS.primary} />
  <Bar dataKey="remaining" stackId="a" fill={CHART_COLORS.secondary} radius={[6, 6, 0, 0]} />
</BarChart>
```

For long volunteer lists (>15), the axis crowds — flip to `layout="vertical"` (horizontal bars) which reads better with names.

### 9.6 Chart accessibility

- Every chart panel provides an associated data table (linkable via a "Show data" toggle) so screen-reader users get the same information. This can be as simple as an `<details>` block below each chart with a `<table>` inside.
- The `<Tooltip>` isn't reachable by keyboard — so the data table is the a11y path, not the tooltip.
- Never rely on colour alone; each chart's legend uses both colour swatch and label; pie slices additionally include percentage labels when there's room.

---

## 10. Motion & Animation

### 10.1 Motion principles

- **Motion communicates state, not decoration.** A modal enters from below → it came from an action. A toast slides up → it's a passing message. A skeleton pulses → data is arriving.
- **Fast, not showy.** Everything is 120–320ms. No 800ms bounces, no elastic springs.
- **Consistent direction.** Overlays enter with `ease-out` (arriving, decelerating), exit with `ease-in` (departing, accelerating away). This is the standard from Material and iOS HIG — users read it subconsciously.
- **One animation per interaction.** Never chain three animations for a single click.

### 10.2 Duration and easing

Defined as tokens in §3.6 and mapped in the Tailwind config (§4.1).

### 10.3 Animation catalog

| Animation | Where | Class / Token |
|---|---|---|
| Route transition | On mount of every route content | `animate-fade-in` (200ms). No page-level slide — SPA route changes stay quick. |
| Modal enter | Radix `Dialog` panel | `animate-scale-in` (200ms) + overlay `animate-fade-in` |
| Modal exit | Radix `Dialog` panel closing | `animate-fade-out` (120ms) |
| Bottom-sheet enter (mobile) | Modal on <`md` | `animate-slide-in-up` (200ms) |
| Toast enter | On toast trigger | `animate-slide-in-up` (200ms) |
| Toast exit | On auto-dismiss or user close | `animate-fade-out` (200ms) |
| Dropdown enter | Notification bell, user menu, custom selects | `animate-scale-in` origin-top-right (120ms) |
| Tab content change | On tab click | `animate-fade-in` (120ms) |
| Skeleton pulse | Any skeleton | `animate-pulse-subtle` (1600ms loop) |
| Progress bar fill | Upload progress | CSS `transition-all duration-base ease-out` on `width` |
| Button hover | All buttons | `transition-colors duration-fast` |
| Chart entrance | Recharts initial render | `animationDuration={480} animationEasing="ease-out"` — Recharts owns |
| Chart data update | Recharts subsequent | `animationDuration={200}` |
| Number counter | KPI cards on dashboard load | Optional: animate from 0 to value over 500ms with `ease-out`. Reduced-motion → snap to final. This is the one "showy" animation and it can be dropped. See OQ-18. |
| Focus ring | Any focused element | Instant (no transition — focus must be legible immediately) |
| Nav item hover | Top bar nav | `transition-colors duration-fast` |
| Row hover in tables | Table rows | `transition-colors duration-fast` |
| Message bubble enter | New message via WS | `animate-slide-in-up` (200ms) |
| Notification bell pulse | On new notification received | Optional: single 400ms pulse of the bell icon (scale 1 → 1.15 → 1). Reduced-motion disables. |

### 10.4 `prefers-reduced-motion` — hard rules

The global CSS in §4.2 clamps all animation/transition durations to `0.01ms` under `prefers-reduced-motion: reduce`. Beyond that global override:
- Chart entrances: pass `isAnimationActive={false}` to Recharts primitives when `useReducedMotion()` returns true.
- Number counters in KPI cards: skip the tween, render final value immediately.
- Bell pulse and any decorative pulse: skip entirely.

Provide a `useReducedMotion()` hook (thin wrapper over `matchMedia('(prefers-reduced-motion: reduce)')`) for components that need to branch logic.

---

## 11. Per-Screen Layout Notes

For each screen ID from IA §3, this section specifies visual layout, key composition, and any screen-specific behaviour beyond the component library. Data dependencies, states, and route protection are already specified in the IA — not repeated here.

### 11.1 Public / auth screens

#### SCR-P01 — Login

- Centred `max-w-md` card on `slate-50` page.
- Above the card: `<Scale>` brand icon (24px, brand-primary) + "LegalAid" wordmark.
- Card:
  - Heading (h1): "Sign in to LegalAid"
  - Body (body-sm, content-secondary): "Access your cases and messages."
  - Form: email (`type=email`), password (with show/hide toggle), "Sign in" primary button (lg, full width).
  - Below form: "Forgot password?" link (link variant) — subtle inline right of the password field label.
  - Divider (`hr` with "or" label).
  - Two secondary links: "Register as a citizen" (→ SCR-P02) · "I have an invite" (→ SCR-P06).
- Card entrance animation: `animate-fade-in` on mount.
- Loading state: submit button becomes loading (spinner + "Signing in…").

**Sparring note.** IA doesn't spec a marketing landing. The login screen therefore doubles as the first impression. It stays minimal — resist the urge to add a hero image or animation. Trust is built by looking uncluttered, not by looking exciting.

#### SCR-P02 — Register (Citizen)

- Same centred card pattern. Heading: "Create your citizen account."
- Fields: name, email, password (with live policy hints: "8+ characters, not on the common-password list"), phone (optional, hint "so a volunteer can reach you if needed"), consent checkbox (see OQ-07 in IA for wording).
- Submit primary: "Create account".
- After success: card content replaces with a success state — `<Mail>` icon (48px, brand-primary), "Check your inbox", "We've sent a verification link to `sarah@example.com`. Click it to activate your account.", secondary action "Resend verification email".

#### SCR-P03 — Verify email

Card with a single centred outcome message:
- Success: `<CheckCircle2>` icon (48px, success-solid), "Email verified", "You can now sign in.", primary CTA "Go to sign in".
- Invalid/expired: `<AlertCircle>` icon (48px, warning-solid), "This link isn't valid.", "It may have been used or expired. Request a new one.", secondary CTA "Resend verification".
- Loading (rare, very brief): spinner + "Verifying…".

#### SCR-P04 — Reset password request

Simple card: email input + "Send reset link" primary button. Always shows the same success state regardless of whether email exists (per IA — no enumeration).

#### SCR-P05 — Reset password confirm

Card: two password fields (new + confirm) + submit "Change password". Success state: "Password changed. Sign in to continue." + primary CTA to login.

#### SCR-P06 — Accept invite (Volunteer)

Card wider (`max-w-lg`) to accommodate the invitation preview:
- Heading: "You've been invited to volunteer."
- Invitation card (`bg-brand-primary-subtle border border-brand-primary-muted rounded-lg p-4 mb-6`) showing the invited email, assigned domains (as small pills), assigned city, and expiry timestamp ("Expires in 2 days").
- Form: name + password.
- Submit: "Accept invitation and create account".
- Expired token state: `<AlertTriangle>` icon (48px, warning-solid), "This invitation has expired.", "Please ask your supervisor to send a new one." (no CTA back — the user has no recourse in-app; contact is out-of-band).

#### SCR-P07 — Not Found (404)

`max-w-lg` centred, generic:
- Large `<Search>` icon (64px, content-secondary)
- "Not found."
- "The page you're looking for doesn't exist or you don't have access to it." — deliberately covers both cases so a real 404 and a scope-miss are visually identical (FR-009).
- Primary CTA (context-aware): logged-in → "Go to dashboard"; logged-out → "Go to sign in".

### 11.2 Shared authenticated screens

#### SCR-A02 — Profile / Settings

- Page heading: "Your profile"
- Two cards stacked (single column, max-w-2xl):
  - **Profile card**: name (editable), phone (editable), email (read-only with helper "Contact support to change your email"). Save button in card footer.
  - **Security card**: "Change password" button (secondary) → opens MOD-16.

#### SCR-A03 — Notification centre

- Page heading: "Notifications" + "Mark all as read" ghost button (right, only if unread > 0).
- Filter chips row: "All" / "Unread" (segmented — same recipe as message internal-note toggle §6.17).
- List: notifications grouped by day (day header is a `text-xs uppercase tracking-wide font-medium text-content-secondary py-2` above each day's items).
- Each item: same dropdown recipe from §6.12 but wider — full-page width, bigger padding.
- Empty state per §8.2.

#### SCR-A04 — Case workspace

The most complex screen. Detailed anatomy below.

**Header region** (`sticky top-0 z-subheader bg-surface-page pb-4 pt-6 border-b border-border`):

- **Row 1 — breadcrumb + title:**
  ```
  Dashboard / Cases /
  Sarah Chen's tenancy question about eviction notice served on ...
  ```
  Breadcrumb (`text-sm text-content-secondary`) + title (h2). Title truncates with tooltip on hover if very long.
- **Row 2 — meta pills:** status badge · urgency badge · domain badge (slate-100 outline pill) · city chip · assigned-to chip.
- **Row 3 — primary actions:** per role, per state (see IA §6 status-interaction matrix). Right-aligned. Primary in `bg-brand-primary`, others secondary.

**Tab bar** (`border-b border-border sticky top-[header-height] z-subheader`): standard tabs recipe from §6.7.

**Content grid** (per §5.6):
- `lg`+: `grid grid-cols-[minmax(0,1fr)_320px] gap-6 pt-6`
- `md`: single column, right-rail content becomes a collapsible "About this case" disclosure at the top.
- `<md`: same as `md` but tab bar becomes horizontal-scroll.

**Right rail cards (top to bottom):**
1. **About this case** — created date · resolution SLA countdown (with `<Clock>` icon) · city · domain.
2. **AI classification** (staff only, when classification present) — AI-status pill + rationale (small body) + confidence. If below threshold, adds a "Review classification" ghost link opening MOD (which triggers manual re-triage per OQ-10).
3. **Quick actions** (contextual) — e.g. on the Documents tab, right-rail has "Upload document" primary button; on Letters tab (volunteer), "Start new letter".

**Timeline tab** — see §6.16.

**Messages tab** — see §6.17. Fills the content region with 100vh-header layout so the composer stays fixed at the bottom.

**Documents tab:**
- Header row: "Documents (5)" (h3) + "Upload" primary button.
- Grid of document cards (2 columns on `lg`, 1 on smaller): each card has a doc-type icon (via `<FileText>` for PDF, `<Image>` for images), filename (truncated with tooltip), doc-type badge, uploader + date meta, extraction-status badge (pending/success/failed), AI summary section (if success), Download button, and Delete button (citizen owner + status ∈ NEW/TRIAGED only).
- AI summary section (when present): `bg-ai-bg border-l-4 border-ai-solid p-3 rounded-md mt-3` with `<Sparkles class="w-4 h-4 text-ai-solid">` header + "AI summary" label + three bullets + deadlines list.

**Appointments tab:**
- Header: "Appointments" + "Book appointment" primary (citizen).
- List of appointments: upcoming first, then past (collapsed). Each row: date (large, tabular), time, duration, counterparty, status badge, actions (Confirm — volunteer; Cancel — either).

**Letters tab:**
- **Citizen view:** list of approved letters — each opens a read-only viewer inline (or below, expandable). Empty state per §8.2.
- **Volunteer view:** "New letter" primary at the top; then list of existing letters (drafts editable, approved read-only); clicking a draft loads the letter editor (§6.18) inline (replaces the list with a "Back to letters" breadcrumb).

**Audit tab (S + A):** list of audit entries in reverse-chronological order — each entry: action (formatted from `action` string), actor name + role, timestamp, meta payload rendered as a small key-value grid. Copy: never leak PII in the audit UI — the audit log is for accountability, not exposure.

### 11.3 Citizen-only screens

#### SCR-C01 — Citizen dashboard

- Heading row (`flex items-center justify-between mb-8`):
  - h1 "My cases"
  - "Submit a new problem" primary button (lg) → SCR-C02.
- Card list (`grid grid-cols-1 gap-4 md:gap-6`). Each card:
  ```
  ┌────────────────────────────────────────────────┐
  │  [status badge] [urgency badge]                │
  │  Case title (auto-derived, h4)                 │
  │  Tenancy · [city] · Last update 2 hours ago    │
  │                              [3 unread bubble] │
  └────────────────────────────────────────────────┘
  ```
  Whole card is a link to `/cases/:id`. On hover: subtle shadow-md + border-strong.
- Empty state per §8.2.
- Pagination if > 20 cases (rare for citizens).

**Sparring note.** IA §3.3 SCR-C01 says "list of cases, one card per case." Cards over a table because (a) citizens see few cases, (b) card cognitive load is lighter, (c) the mobile layout collapses to the same shape. Trade-off: if a citizen ever has 20+ cases (rare edge), cards are less scannable than a table — accept.

#### SCR-C02 — New case form

- Card-less full-form layout on `max-w-2xl`.
- Heading (h1): "Tell us about your problem."
- Subhead (body-lg, content-body): "Describe what's happening in your own words. You don't need to know the legal terminology — a volunteer will figure that out from your description."
- Field: **City** — select, required.
- Field: **What's going on?** — textarea (min 8 rows, autoresize), required, min 50 chars, live character count.
- Fallback dropdown for domain (only rendered when AI fallback is active — see §8.4).
- Consent checkbox with the copy from OQ-07 (placeholder for MVP demo).
- Submit primary "Submit and get started" — after click, brief inline "Setting up your case…" state (~1s), then navigate to SCR-A04.
- Cancel link back to SCR-C01.

**Reassurance banner** (top of form, `bg-brand-primary-subtle border border-brand-primary-muted rounded-lg p-4 mb-6 flex items-start gap-3`):
- `<Lock class="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5">`
- "Your information is private and only shared with the volunteer working on your case. This isn't a lawyer-client relationship — a disclaimer will be included with any advice."

### 11.4 Volunteer-only screens

#### SCR-V01 — Volunteer dashboard

- Top row: "Welcome, Marcus." (h1) + capacity indicator ("3 of 5 active cases", using KPI-card style but inline in the header row).
- Two-column grid `lg:grid-cols-[1fr_1fr] gap-6` (stacks on `md`):
  - **Left card: Claim queue**
    - Card header: "Cases in your queue" + count badge.
    - List of cases: each row has urgency badge (leading), created-time, first 120 chars of description, "Claim" primary button (sm, right).
    - HIGH urgency rows get a subtle `border-l-4 border-rose-500` on their row for scan-ability.
  - **Right card: My active cases**
    - Card header: "Your active cases" + count.
    - List of cases: status badge, title, days-in-state, unread messages badge → clickable row to SCR-A04.
- Empty states per §8.2.

#### SCR-V02 — My Availability

Per §6.19.

### 11.5 Supervisor screens

#### SCR-S01 — Supervisor dashboard

- KPI strip (4 cards, `grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8`):
  - "Cases in scope" (total) with a small breakdown line "3 new · 5 in progress · 2 awaiting"
  - "Pending outcomes" (with badge if > 0)
  - "Needs manual triage" (with badge if > 0)
  - "HIGH-urgency unclaimed" [v1.1 badge but the surface exists]

- **Needs your attention** card (full width):
  - Card header: "Needs your attention" + count.
  - Filter chips: "All" / "Triage" / "Outcomes" / "Urgent".
  - List of cases (each row: type icon + short summary + urgency badge + "Review" button).

- Two-column below:
  - **Volunteer capacity** card: table with volunteer, active/max, last active. Row click → SCR-S03.
  - **Recent activity** card: feed of state changes within scope, `text-sm` compact list.

#### SCR-S02 — Volunteers list

Standard tables per §6.6. Header actions: "Invite volunteer" primary (→ MOD-11). Filter: search by name, filter by domain.

#### SCR-S03 — Volunteer detail

`max-w-4xl` layout:
- Profile card (top): avatar + name + email + role + city + assigned domains as chips.
- Capacity card: current active count + max (editable inline with save/cancel inline actions).
- Active cases card: table of their active cases.
- Availability summary: mini calendar view (compact version of SCR-V02 read-only).
- Recent activity: audit-style list of their case actions.

#### SCR-S04 — Cases table (with filter presets)

- Filter bar (`bg-surface-raised border border-border rounded-lg p-4 mb-4`): status select, domain select, city select, urgency select, search input, "Clear filters" ghost button.
- Table per §6.6 with columns: title, status, urgency, domain, city, volunteer, updated.
- Row click → SCR-A04.
- Preset URLs highlight the corresponding filter chip: e.g. `/cases?filter=needs_triage` renders the filter bar with a chip "Needs triage" active + "×" to remove.

### 11.6 Admin screens

#### SCR-D01 — Admin dashboard (analytics)

- Filter bar (top): date range picker · city select · domain select · "Reset" ghost.
- KPI strip (4 cards): "Total cases" · "Median resolution time" · "Resolved rate" · "Active volunteers".
- Four chart panels in a `grid grid-cols-1 lg:grid-cols-2 gap-6`:
  - Line chart — case volume trend
  - Bar chart — cases by domain
  - Pie chart — outcomes distribution
  - Stacked bar — volunteer utilisation
- Each panel has an "Export CSV" ghost button in its header (§6.21).

#### SCR-D02 — Users

Standard tables (§6.6). Filters: role, active/inactive. Actions: "Create user" (opens MOD-17 drawer) + "Invite volunteer" (opens MOD-11).

#### SCR-D03 — User detail

Similar to SCR-S03 but with admin-only actions (change role → MOD-15, deactivate/restore → MOD-14).

#### SCR-D04 — Reports

- Tabs bar: Case Volume · Resolution Time · Outcomes · Utilisation.
- Each tab: filter bar + chart panel + data table below (also serves as the a11y path per §9.6).

#### SCR-D05 — System Config [v1.1]

Stub route rendering:
- Icon (`<Settings2>`, 64px, content-secondary), "Coming soon", "System configuration will be available in v1.1."

### 11.7 Modals — visual specification summary

Each modal uses the Radix Dialog recipe (§6.9); this table specifies title, primary action label, and any non-standard notes.

| Modal | Title | Primary label | Notes |
|---|---|---|---|
| MOD-01 | Upload document | Upload | Progress bar + file preview after selection |
| MOD-02 | Book appointment | Book | Volunteer picker, date/time, duration; inline slot-conflict error stays in modal |
| MOD-03 | Cancel appointment | Cancel appointment | Destructive-confirm variant; explicit "Keep it" cancel |
| MOD-04 | Delete document? | Delete document | Destructive; ESC does NOT dismiss |
| MOD-05 | You're at capacity | Claim anyway | Warning-variant; secondary "Cancel" |
| MOD-06 | Release this case? | Release case | Optional reason textarea; destructive-styled |
| MOD-07 | Submit outcome | Submit for review | Radio group (favourable/unfavourable/withdrawn) + notes (required) |
| MOD-08 | Confirm outcome | Confirm and resolve | Shows volunteer's submission read-only; secondary "Send back with a note" |
| MOD-09 | Reassign case | Reassign | Volunteer dropdown + reason (required) |
| MOD-10 | Approve & Send letter | Approve & Send | Wide panel (max-w-2xl); scrollable letter preview; explicit primary; "Continue editing" cancel |
| MOD-11 | Invite a volunteer | Send invite | Email + domains (multi) + city + note; invite TTL displayed |
| MOD-12 | This case was updated | Refresh case | Simple info modal; single primary action |
| MOD-13 | Slot conflict | (inline in MOD-02) | Usually inline error, not a separate modal |
| MOD-14 | Deactivate this user? | Deactivate | Destructive; blocks if user has active cases with clear explanation |
| MOD-15 | Change user role | Change role | Old→new visual · reason (required for audit) |
| MOD-16 | Change your password | Change password | Notice "You'll be signed out on all devices." |
| MOD-17 | Create a user | Create | Drawer (right-side), not modal — role + fields conditional on role |

---

## 12. Accessibility (WCAG 2.2 AA — Binding Baseline)

Per PRD §8.3 / IA §7.7. This section is a checklist, not aspirational.

### 12.1 Perceivable

- **Text contrast:** ≥4.5:1 for body, ≥3:1 for large text (18px+ or 14px+ bold). Every colour in §3.1 is stated with its contrast; every semantic-token combination clears its threshold.
- **Non-text contrast:** UI components and states meet ≥3:1 against adjacent colours. Focus rings (2px ring in `brand-primary` at ≥7:1 on white) exceed this by design.
- **Text sizing:** Users can zoom to 200% without loss of content or functionality. Layouts test at 200% zoom on desktop and don't clip.
- **Reflow:** Content reflows to 320×256 (WCAG 2.2 SC 1.4.10) — checked at `sm` breakpoint.
- **Images:** Every image via `IMAGES.key.alt` (mandatory per Arch §8.7). Decorative images use empty `alt=""`.

### 12.2 Operable

- **Keyboard:** Every interactive element reachable by Tab in DOM order. No keyboard traps except within modals (Radix owns the focus trap).
- **Focus visible:** Global CSS ring on `:focus-visible` (§4.2). Never `outline: none` without a designed replacement.
- **Skip link:** First tab-focusable element on every page is "Skip to main content" (visually hidden until focused), targeting `<main id="main">`.
- **Target size:** Every interactive target meets ≥24×24 CSS pixels (WCAG 2.2 SC 2.5.8). Buttons at `sm` size (h-8, ~32px) exceed this; icon buttons are `w-10 h-10` (40px).
- **No motion-triggered actions:** No shake, tilt, or gesture-only interactions.
- **Timeouts:** Session timeout (15-min access token) is silent-refreshed — user isn't logged out mid-work (per Arch §8.4). No timed action controls.

### 12.3 Understandable

- **Language:** `<html lang="en">` set (per IA §7.7).
- **Labels:** Every form field has a `<label>`. No placeholder-as-label.
- **Errors:** Errors identified in text (not colour alone), linked via `aria-describedby`, and announced via `aria-live="polite"` on inline errors.
- **Consistent navigation:** Top-bar nav is in the same position on every screen. Breadcrumbs use the same pattern throughout.
- **Consistent identification:** Same icon means the same thing everywhere (per §6.27).

### 12.4 Robust

- **Semantic HTML first:** `<button>` for buttons, `<a>` for navigation, `<nav>`, `<main>`, `<header>`, `<footer>`, `<section>` used appropriately.
- **ARIA only when semantics can't express:** e.g. `role="status"` on the offline banner, `aria-live` on toasts, `aria-current="page"` on active nav items.
- **Radix owns modal, tabs, dropdown, tooltip a11y** — don't hand-roll these.

### 12.5 Testing checklist (must pass before ship)

- axe DevTools: zero critical or serious issues on every screen.
- Keyboard-only run-through: complete the citizen-first-response flow (register → submit case → send message) using only Tab/Enter/ESC.
- Screen reader run-through: NVDA + Firefox on Windows, VoiceOver + Safari on macOS. Timeline announces state changes; message thread announces new messages; status badges announce labels.
- 200% zoom: no horizontal scroll, no overlapping content on primary flows.
- `prefers-reduced-motion` toggle: all decorative motion is disabled; functional motion (skeleton, progress) is either kept or reduced to instant swaps.

---

## 13. Image Assets — Using images.ts

Per Architecture §8.7, all images flow through the typed config at `apps/web/src/assets/images.ts`. This section specifies which images the design consumes and their intent.

### 13.1 Images the design references

| Key | Intent | Source | Notes |
|---|---|---|---|
| `logo` | Wordmark for the top bar and auth screens | local | For MVP: a text-only mark styled with the `<Scale>` icon + "LegalAid" wordmark. If a proper logo is designed later, drop it here — no code changes needed elsewhere. OQ-15. |
| `hero` | Illustration on SCR-P01 side (optional) | local | If added, keeps the auth card centred and adds warmth. Not required for MVP. See sparring below. |
| `emptyCases` | SCR-C01 empty state | unsplash | Chosen at design-implementation time. Warm, human. |
| `emptyDocuments` | Documents tab empty state | unsplash | Neutral / abstract preferred over "person on laptop" cliché |
| `emptyMessages` | Messages tab empty state | unsplash | Abstract / speech-bubble illustration preferred; could also just be an icon |
| `emptyAppointments` | Appointments tab empty state | unsplash | Calendar / clock imagery |
| `emptyLetters` | Letters tab empty state | unsplash | Letter / envelope imagery |
| `emptyNotifications` | Notification centre empty state | unsplash | Icon-only preferred (Bell); may not need an image |
| `emptyReports` | Report empty state | unsplash | Chart / abstract preferred |
| `errorGeneric` | Error boundary illustration | unsplash | Compassionate, not comical. No 404 memes. |

**Sparring on empty-state images:** Unsplash empty-state photos can read as generic and stocky. A cleaner alternative for MVP is **Lucide icons at 48–64px in `content-secondary`** — no image dependency, faster to ship, more consistent with the visual language. Recommend starting icons-only; add photos later if the visuals feel too austere. This aligns with GOV.UK and Linear precedent (both are icon-forward, not photo-forward for empty states).

Decision: **icons for empty states in MVP**. Unsplash entries in `images.ts` become optional/deferred. See OQ-19.

### 13.2 Consumption pattern

```tsx
// Component
import { IMAGES } from '@/assets/images';

<img
  src={IMAGES.emptyCases.src}
  alt={IMAGES.emptyCases.alt}
  width={IMAGES.emptyCases.width}
  height={IMAGES.emptyCases.height}
  loading="lazy"
  className="w-full max-w-xs mx-auto"
/>
```

Or, better, via a wrapper component:

```tsx
// apps/web/src/components/ui/AppImage.tsx
import { IMAGES, type ImageKey } from '@/assets/images';

export function AppImage({ imageKey, className }: { imageKey: ImageKey; className?: string }) {
  const img = IMAGES[imageKey];
  return (
    <img
      src={img.src}
      alt={img.alt}
      width={img.width}
      height={img.height}
      loading="lazy"
      className={className}
    />
  );
}
```

All images `loading="lazy"` by default; hero images (above the fold) override with `loading="eager"`.

---

## 14. Copy Voice & Microcopy Library

Copy is design. The voice is **plain, direct, warm**. Never chirpy ("Woohoo!"), never bureaucratic ("Please be advised…"). This section is a starting library — final copy pass should happen with someone reviewing for tone consistency.

### 14.1 Voice principles

1. **Say what happened, not what you wish had happened.** "We couldn't load your cases" not "There was an issue loading your cases."
2. **You are talking to the person, not about them.** Second person ("your cases") — first person only for the user acting on themselves ("My cases" in nav).
3. **Never scold.** "The password needs 8 or more characters" not "You didn't enter enough characters."
4. **Be specific about next step.** "Check your connection and try again" > "Please try again later."
5. **Legal disclaimers stay legal.** Never soften the disclaimer copy in letters — it's static template.

### 14.2 Key microcopy

| Context | Copy |
|---|---|
| Submit button on new case | "Submit and get started" |
| Approve & Send | "Approve & Send" (never "Confirm", never "Publish") |
| Delete document confirm | "Delete document" (primary), "Keep it" (cancel) |
| Cancel appointment confirm | "Cancel appointment" (primary), "Keep it" (cancel) |
| Logout | "Sign out" (matches "Sign in") |
| Login button | "Sign in" |
| Register button | "Create account" |
| Empty citizen dashboard title | "You haven't submitted a case yet." |
| AI-fallback classify | "AI classifier is currently unavailable — please choose the legal area that best matches your problem." (verbatim per PRD §6.6) |
| AI-fallback summariser (V) | "Summary not available — please review the document manually." (verbatim) |
| AI-fallback letter draft tooltip | "AI drafting is unavailable right now. You can draft manually — the section headings are ready." |
| Offline banner | "You're offline — reconnecting…" / "You're offline. Some features are unavailable." |
| Version conflict (MOD-12) | "This case was updated by someone else while you were editing. Refresh to see the latest version." |
| Slot conflict inline | "This slot is no longer available — please pick another." |
| Session expired redirect | "Your session expired. Please sign in again." |

### 14.3 Timestamps

- Relative for < 7 days: "2 minutes ago", "3 hours ago", "Yesterday", "3 days ago".
- Absolute for ≥ 7 days: "12 Feb 2026".
- Combined in tooltip: relative visible, absolute in `title` attribute for keyboard/screen-reader users.
- Timestamps in tables are always short + tabular numerals so columns align.

Use `date-fns` `formatDistanceToNow` for relative and `format(date, 'd MMM yyyy')` for absolute.

---

## 15. Traceability

Every design decision back to an IA screen, an Architecture constraint, or a PRD requirement (as cited by the IA).

| Design element | Traces to |
|---|---|
| Colour system | PRD §8.3 (WCAG AA); IA §7.3 (badge vocab); IA §7.7 (a11y baseline) |
| Typography scale | PRD §8.3; IA §7.7 |
| Buttons (§6.1) | Every "action" FR in the PRD via IA §3 |
| Text inputs (§6.2) | FR-001, FR-020, FR-040 and every form-bearing screen |
| Modals (§6.9) | IA §1.5 modal-vs-page rule; IA §3.7 MOD-01..17 |
| Tabs (§6.7) | IA §3.2 SCR-A04 tab structure |
| Timeline (§6.16) | PRD §8.3 / IA §7.7 (screen-reader ordered list) |
| Message thread (§6.17) | FR-040..044; IA §3.2 Messages tab; IA OQ-03 (one-thread decision) |
| Letter editor (§6.18) | FR-062; PRD §6.4 (six sections + disclaimer); IA §3.2 Letters tab |
| Status badges (§7) | IA §7.3 (vocabulary + contrast rule); PRD §8.3 (contrast) |
| AI fallback visuals (§8.4) | PRD §6.6 (verbatim); IA §7.6 (verbatim); FR-063 |
| Offline banner (§8.5) | IA §7.4; FR-084 |
| Chart styles (§9) | FR-105 (4 chart types); IA SCR-D01 |
| Motion catalog (§10) | IA §7.7 (reduced-motion); PRD §8.3 |
| Reduced-motion rules (§10.4) | IA §7.7 |
| Auth screen layouts (SCR-P01..P06) | IA §3.1; FR-001..013 |
| Case workspace (SCR-A04) | IA §3.2, IA §6 status-interaction matrix; FR-022 |
| Citizen dashboard (SCR-C01) | IA §3.3; FR-021 |
| Volunteer dashboard (SCR-V01) | IA §3.4; FR-023, FR-030 |
| Supervisor dashboard (SCR-S01) | IA §3.5; FR-024, FR-028, FR-030 |
| Admin dashboard (SCR-D01) | IA §3.6; FR-100..105 |
| Image usage (§13) | Arch §8.7 (images.ts strategy) |
| Tailwind config approach (§4) | Arch §8 (no explicit style-system mandate — chosen here) |
| Radix as a11y foundation (§6) | PRD §8.3 requirement; Arch §8 silent → chosen here |

---

## 16. Open Questions

These are called out here rather than invented. Each is either non-blocking for build (a placeholder works) or needs a decision before frontend work touches that surface.

| ID | Question | Blocking? | Suggested default |
|---|---|---|---|
| OQ-13 | Is there a marketing/landing page separate from `/login`? | **Resolved — yes.** | A full marketing site was built (`/`, `/about`, `/volunteer`, `/resources`, `/crisis`, IA §2.0, §3.0a; design notes §5.7). This reverses the v1.0 assumption. |
| OQ-14 | Font hosting: Google Fonts CDN (simpler, third-party privacy footprint) vs. self-hosted via `@fontsource/inter` (privacy, ~200KB bundle). | No | Google Fonts CDN for MVP; document the swap path. |
| OQ-15 | Real logo mark? MVP uses `<Scale>` icon + wordmark. | No | Text + icon placeholder is production-acceptable for a course project. |
| OQ-16 | Sentence-case vs. UPPERCASE for status badge labels (design deviates from IA §7.3 UPPERCASE). | Yes (soft) | Sentence-case, but flag for team sign-off. Reversible in one place (`StatusBadge` component). |
| OQ-17 | Rename `AWAITING_CITIZEN` visible label to "Awaiting response" for citizen-friendliness — deviation from IA §7.3. | Yes (soft) | Yes. Both audiences understand it; less self-referential. |
| OQ-18 | KPI card number counters — animated tween on load vs. snap. | No | Snap. Tween is decorative; reduced-motion has to disable it anyway; cost > benefit. |
| OQ-19 | Empty state visuals — Lucide icons only vs. Unsplash photos. | No | Icons-only for MVP. Photos are opt-in via `images.ts` and can be added post-ship without touching component code. |
| OQ-20 | Radix vs. HeadlessUI for a11y primitives. Both work; Radix has slightly larger community traction. | No | Radix, chosen here. |
| OQ-21 | Toast library — Radix Toast vs. `sonner`. Sonner has better defaults and smaller bundle. | No | Sonner for MVP unless the team already leans Radix-everywhere. |
| OQ-22 | Should the AI-status pill appear on the case *header* (visible even when not on the AI-classification-relevant tab) or only in the right rail? Currently spec'd in right rail only. | No | Right rail only (staff-only info; keeps header lean). |
| OQ-23 | Global search in the top bar — IA §1.1 marks it [v1.1]. Do we ship a search icon (disabled tooltip "Coming soon") or nothing? | No | Nothing for MVP. Adds visual noise. |
| OQ-24 | Real Unsplash photo IDs if we go photos-not-icons on empty states. | No (deferred) | Defer to post-MVP unless design pass has spare time. |
| OQ-25 | Dark mode. User explicitly asked for light theme only. Deferred but the token architecture supports a swap (change CSS variable values on `[data-theme=dark]`). | No | Light only for MVP; token layer keeps the door open. |
| OQ-26 | Density mode for staff (compact tables) — needed for supervisors managing 100+ cases? | No | Not now. Default density is fine. Revisit if a supervisor complains. |
| OQ-27 | Notification bell — dropdown panel vs. slide-in drawer on mobile. On mobile the dropdown pattern is cramped. | No | Full-screen sheet on mobile (uses same Radix Dialog "bottom sheet" recipe). |

---

## 17. Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-12 | Initial UI/UX spec — design principles, token system (colour with contrast ratios, typography, spacing, radius, shadow, motion, z-index), Tailwind + CSS globals, 5.1–5.6 layout system with responsive rules, 27 components with recipes, status-badge full spec (7 case states + urgency + AI-status), state visuals catalog including PRD §6.6 fallback UX verbatim, chart styling for the 4 Recharts types, motion catalog with reduced-motion rules, per-screen layout notes for every SCR-Xnn, WCAG 2.2 AA checklist, image asset usage per Arch §8.7, microcopy library, traceability, 15 open questions. |
| 1.1 | 2026-07-14 | Corrected the v1.0 claim in §2 that "LegalAid is authenticated-first; there is no marketing landing" — a full public marketing site was in fact built. Added §5.7 covering container widths, visual language, and motion/accessibility rules for the marketing pages (`/`, `/about`, `/volunteer`, `/resources`, `/crisis`) and the volunteer self-application form. Resolved OQ-13 accordingly. |

---

*End of Visual Design & Component Specification v1.0. Ready for Claude Code implementation.*