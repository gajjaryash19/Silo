---
name: experience-design
description: Guides original, brief-driven brand, marketing, portfolio, and story website design from discovery through concepts, storyboarding, layered implementation, and Phase 4 proof verification. Use whenever designing or redesigning a brand, marketing, portfolio, or storytelling web experience.
---

# Experience Design

## Standard

**Quality = creative intention + coherent experience + exceptional execution.**
Impressive visuals, WebGL, heavy animation, custom cursors, and oversized typography are tools — use one only when it directly serves the brief's story and passes the remove test. Every major choice must trace back to the brief; if its only reason is *"a reference did it"*, remove it. Never copy a layout, signature interaction, asset, or text from a reference site.

## Core Principles (Distilled From Cross-Site Synthesis)

1. **One unifying metaphor before any component**: Ground palette, layout, copy, and motion in the subject's own objects, materials, words, and processes — never a generic SaaS/AI template.
2. **Strict color discipline across abstraction levels**: Commit to one base canvas polarity and minimal semantic accents; reuse them consistently across hero graphics, UI states, data, and controls. Preserve AAA/AA contrast (dark ink on bright pastels beats weak white text).
3. **Typography by role, not decoration**: Pair voices with clear jobs (structural display vs. human aside or numeric telemetry). Use `tabular-nums` for prices, dates, specs, and counters, and load fonts with `font-display: swap`.
4. **Progressive proof over slogans**: Replace vague claims with real product interaction, concrete math, real specs, authentic data, or verifiable guarantees. Never invent testimonials, stats, or client logos.
5. **Adapt interaction to device & preserve reading clarity**: Never hide essential copy behind hover-only cards, never bake prose/links solely into `<canvas>` without semantic DOM, always protect text over photography with scrims, and adapt horizontal desktop mechanics into vertical mobile lists with `>= 44×44 px` touch targets.
6. **Build continuity without breaking browser fundamentals**: Keep `<header>`, `<nav>`, `<main>`, and `<footer>` semantic and independently reachable; add skip links, `scroll-margin-top`, deep-linked URLs, reliable `Escape` close + focus return on overlays, `aria-hidden="true"` on split-text/decorative clones, and dynamic `:focus-visible` ring contrast on both light and dark surfaces.
7. **Size engineering & media honestly**: Stream below-the-fold 3D/video lazily, cap mobile DPR (`1.5×` max), reserve dynamic container heights (`CLS <= 0.1`), never block fast SSR hero copy behind a timed curtain (`LCP <= 2.5 s`), keep `ScrollTrigger` / Lenis / canvas loops honoring `prefers-reduced-motion: reduce`, and kill stuck custom cursors on route swaps.

## Phase 3: Build Workflow

### 1. Brief
Ask for (and record in `PROJECT_BRIEF.md`):
- Product/subject, primary audience, **one feeling**, **one primary action**, and real content/assets.
- Deadline, team skill level, and constraints (live commercial vs. portfolio/demo).
- **Never invent** testimonials, statistics, legal claims, or client logos. List missing assets early instead of hiding gaps behind decoration.
- **If a gap in the brief would change the design, stop and ask instead of guessing.**

### 2. Fit Check
Decide honestly whether storytelling fits the surface:
- **Brand, marketing, portfolio, story & editorial landing pages**: apply the full narrative workflow below.
- **Dashboards, catalog filters, forms, account areas, checkout, and admin consoles**: say so explicitly and design for **speed, clarity, and predictable state** instead of storytelling or scroll theater.

### 3. Diagnosis & Concepts (`STOP` for approval)
- **Diagnose**: What must the visitor believe before acting? What is true of this project that is not true of its alternatives?
- **Order beats by doubt**: Sequence `doubt → answer → proof → on screen → motion (or none)`.
- **Three distinct concepts**: Differ in **narrative structure and interaction**, not merely color. For each, give:
  1. One-sentence idea
  2. Story beats
  3. One signature moment (optional — justified by the brief)
  4. Assets needed
  5. Main risk (incl. deadline/skill/perf)
- Recommend one. **STOP for user approval.**

### 4. Storyboard (`STOP` for approval)
Lock the beat map, typography scale, color tokens, grid/radius hierarchy, responsive behavior (`1440px` + `390px`), and motion rules (trigger, duration, easing, reduced-motion fallback, and what is lost without each effect). **STOP for user approval.**

### 5. Layered Build
1. Build the **complete responsive story** first with real content, semantic HTML, real states, and **zero motion**.
2. Add motion **one layer at a time** (feedback → transitions → scroll-linked continuity → optional signature moment), verifying `prefers-reduced-motion` and frame pacing after each layer.

## Phase 4: Proof Before Calling It Done

Capture screenshots at desktop (`1440×900`) and mobile (`390×844`). Report **PASS** or **FAIL** with concrete evidence for every gate:

- **Swap test**: If a competitor's name and logo would fit just as well → **FAIL**.
- **Shuffle test**: If sections can be reordered without breaking the argument → **FAIL**.
- **Remove test**: Every effect must have a specific job; delete those that do not.
- **Still test**: Under `prefers-reduced-motion: reduce`, the full story, media posters, and actions remain visible, legible, and usable (zero stuck `opacity: 0` or live smooth-scroll hijacks).
- **Template test**: Centered hero + two buttons, three identical cards, identical fade-up everywhere, purple-blue gradients, glass blobs, and filler headlines each need a brief-specific reason or get redesigned.
- **Quality floor**:
  - WCAG 2.2 AA contrast (incl. `:focus-visible` rings across all themes)
  - Full keyboard navigation (skip link, landmarks, `Escape` closes overlays, focus restored on dismiss, `>= 44×44 px` mobile touch targets, no ghost tab stops)
  - `LCP <= 2.5 s`, `CLS <= 0.1`, `INP <= 200 ms` (mark anything not measurable honestly)
  - Clean console (zero uncaught runtime errors, zero broken asset requests, no duplicate preloads)

Fix every failure, retest, and state plainly anything that still falls short.
