# AGENTS.md

## Standard

**Quality = creative intention + coherent experience + exceptional execution.**

WebGL, complex animation, custom cursors, and oversized type are tools — use one only when it directly serves the brief's story and passes the remove test. Every major choice traces to `PROJECT_BRIEF.md`; never copy a layout, signature interaction, asset, or text from a reference site.

## Scope

Applies to brand, marketing, portfolio, and story surfaces (`/` and `/about` in Silo). Dashboards, catalog filters, forms, account areas, checkout, and admin consoles stay fast, clear, and predictable — no scroll theater.

## When to Use Experience Design

Before designing, redesigning, or adding narrative motion to any brand, marketing, portfolio, or story page, read `.agents/skills/experience-design/SKILL.md` and `PROJECT_BRIEF.md`. Pair `/frontend-design` + `/apple-design` for visual direction and fluid physics, and keep motion compositor-only with full `prefers-reduced-motion` support.

## Approval Stops

1. **Brief**: Confirm product, audience, one feeling, one action, real assets, and missing gaps. Never invent testimonials, stats, dimensions, or legal claims.
2. **Concepts**: Present three structurally distinct concepts with one recommendation. **STOP** for approval.
3. **Storyboard**: Lock beat map, type, color, grid, signature features, and motion rules. **STOP** for approval.
4. **Build in layers**: Ship complete responsive HTML/CSS/content with zero motion first, then add motion one layer at a time.
5. **Prove before done**: Verify desktop (`1440×900`) and mobile (`390×844`) against Swap, Shuffle, Remove, Still (reduced motion), Template, and Quality Floor (`WCAG 2.2 AA`, keyboard/focus, `LCP ≤ 2.5s`, `CLS ≤ 0.1`, `INP ≤ 200ms`). Report gaps honestly.
