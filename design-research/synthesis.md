# Phase 1 Synthesis — Cross-Site Study of 8 Distinct Reference Experiences

> **Coverage Note**: The prompt listed 9 URLs. **`#3` (`https://www.aspensearch.com/`)** and **`#7` (`https://aspensearch.com`)** resolve to the exact same site (`#7` redirects directly to `#3`, `VERIFIED`). All **8 unique experiences** have been audited end-to-end across desktop (`1440×900`), mobile (`390×844`), keyboard traversal, `prefers-reduced-motion: reduce`, DOM/styles/fonts/network logs, and performance traces.

| # | Site | Primary Category | Stack (`VERIFIED`) | Cold LCP / CLS / Scroll FPS | Payload (`VERIFIED`) | Reduced Motion | Core A11y Posture |
|---|---|---|---|---|---|---|---|
| **01** | [loopsii.com](./loopsii.md) | Playful Product / SaaS Storytelling | Astro v7, Svelte, GSAP, Lenis, OGL, WebGPU, Lottie | `456–532 ms` / `0.00` / `38.0 FPS` | `~564 KB` boot → `7.44 MB` scrolled | Partial (Lenis/WebGPU/WebGL run; footer fade bug) | No mobile menu, no skip/footer landmark, 65-tab-stop demo trap |
| **02** | [igloo.inc](./igloo.md) | Pure WebGL2 World / Brand Monolith | Svelte, Three.js r165, GSAP, Draco, Basis/KTX2, 4 Workers | `3,918 ms` / `0.00` / `48–55 FPS` | `15.67 MB` eager | **None** (`0` CSS/JS rules) | **Total exclusion** (`27` DOM nodes, `0` focusable elements; false LH `100`) |
| **03 / 07** | [aspensearch.com](./aspensearch.md) | Minimal, Typography-Led Swiss Grid | Next.js App Router, React, Motion, Three.js/R3F, Lenis, Sanity | `6,433 ms` / `0.00` / `38.3 FPS` | `~1.0+ MB` (`Sanity` unmeasured) | **Strong** (bypasses loader & WebGL, `0` hidden) | Great focus ring, dark mode; lost focus on `Esc`, `39/39` `alt=""`, `0` `<nav>` |
| **04** | [thenewmobileworkforce](./thenewmobileworkforce.md) | Dual-Axis Enterprise B2B + 3D Case Study | Vue 2.4, Three.js r87, GSAP TweenLite, YT API | `5,606 ms` / `0.00` / **`60.0 FPS`** | `6.03 MB` eager | **None** (`0` CSS/JS rules) | `0` `<h1>`, `0` ARIA, `37/37` no `alt`, `28×6 px` menu, triple-DOM split text |
| **05** | [stateofaidesign.com](./stateofaidesign.md) | Editorial Research Report & Data Viz | Framer, Framer Motion, Recharts | `434 ms` / **`0.29`** / **`60.0 FPS`** | `14.8 MB` unique (`23.5 MB` sum) | **Strong** (pauses all videos, `0` hidden) | Dup `<nav>` offscreen Tab 1, `5–14` `<h1>`s, `Esc` broken, `34` chart tab stops |
| **06** | [persepolis.getty.edu](./persepolis.md) | Immersive Cultural / Museum Storytelling | Vue, Webpack, GSAP 3.9, WebGL 2 (JSON), Web Audio | `238 ms` loader / `0.00` / `56.0 FPS` | **`159.7 MB`** session (`48.3 MB` cached) | **Strong JS** (auto-enables `Reduce Motion` switch) | Best inclusive UI (`8` langs, High Contrast); stuck cursor, `0` deep-links, `Esc` broken |
| **08** | [lusion.co](./lusion.md) | Experimental 3D Studio Showcase | Astro, Three.js r158 (SMAA, `.buf`), Web Audio, Vimeo | `849 ms` / `0.00` / `52.0 FPS` | `~9.3 MB` (`8.8 MB` CDN) | **None** (`0` CSS/JS rules) | `outline: 0` globally, `9` ghost stops, `4×` dup letters, mid-scramble SR gibberish |
| **09** | [landonorris.com](./landonorris.md) | Premium Athlete / Cultural Brand | Webflow, Three.js r174, Rive (`21` canvases), Lenis, Taxi.js | `226 ms` / `0.00` / **`19.4 FPS`** | `~5.2 MB` trace | **None** (`0` CSS/JS rules) | `1.05:1` lime focus ring on light, `Esc` broken, `91.7%` mobile targets `<44px` |

---

## 1. What All 8 Strong Experiences Share

Despite wildly different aesthetics (pastel drafting paper vs glacial brutalism vs Swiss hairline grid vs museum charcoal vs neon-lime motorsport), every standout site shares **seven structural habits**:

1. **One Unifying Physical Metaphor Before Any Component Choice** — Loopsii (*drafting-pad loop*), Igloo (*cryogenic research lab*), Aspen (*Swiss precision ledger*), Red Bull + Citrix (*track surface vs CAD X-ray*), State of AI (*magazine folio + thermal bloom*), Persepolis (*archaeological time-travel portal*), Lusion (*breaking through the desktop screen*), Lando Norris (*helmet silhouette + topographic contour*). None feel like a generic SaaS template.
2. **Strict, Intentional Color Discipline** — Every site locks onto **1 core canvas polarity + 1–3 semantic accents** (never rainbow gradients). Crucially, the best ones reuse the *exact* palette across abstraction levels: hero art → UI states → charts → interactive drawers → footers.
3. **Typography Splits Roles Deliberately** — Almost all pair a **display/structural voice** with a **human/telemetry secondary voice** (`Saans` + `Caveat`, `suisseIntl` + `suisseIntlMono`, `Beausite` + `Geist Mono`, `Maghfirea` + `Sabon` + `Graphik`, `Aeonik` + `IBMPlexMono`, `Mona Sans` + `Brier`). Contrast comes from voice, scale, and tracking — rarely from drop shadows or glass cards.
4. **Progressive Proof Over Empty Slogans** — Instead of generic feature icons and vague hype, each site anchors claims in concrete proof: live embedded Svelte workspace (`Loopsii`), dark-mode business theses (`Igloo`), real compensation & partner rosters (`Aspen`), cutaway 3D CAD (`Red Bull/Citrix`), `906`-person Recharts data (`State of AI`), ruin comparison portals + cuneiform audio (`Persepolis`), real client worlds (`Lusion`), and `51` podiums / `16` real helmets (`Lando`).
5. **Tactile Transitions With Spatial Continuity** — Sections hand off through depth wipes, color shifts, recurring motifs (double loop, Aspen crest, rosette, contour lines, spline ribbons), or persistent frames rather than unrelated flat `<section>` cuts.
6. **Zero Generic Stock-Photo Filler** — Every site commissions bespoke imagery, authentic portraits, real product UI, or authored 3D/procedural media.
7. **Recurring Engineering Blind Spots (Crucial Warning!)** — Even award-winning showcase sites systematically fail **the same 6 fundamentals**:
   - **Preloaders / eager media blocking LCP** (`Igloo 3.9s`, `Aspen 6.4s`, `Citrix 5.6s`, `Persepolis 159.7 MB`!).
   - **Broken keyboard / modal hygiene** (`Escape` fails on **4 of 6** modal/drawer sites: `State of AI`, `Persepolis`, `Lusion`, `Lando`; focus lost or untrapped on `Aspen`, `Lusion`, `Lando`, `Persepolis`; `0` focusable elements on `Igloo`).
   - **Duplicate / split-text screen-reader breakage** (`Loopsii`, `Citrix` 3×, `State of AI` `"About About"`, `Persepolis` letter-by-letter `<h1>`, `Lusion` 4× + scramble gibberish, `Lando` missing-space SR `<h2>`).
   - **Ignored `prefers-reduced-motion: reduce`** (`0` rules on `Igloo`, `Citrix`, `Lusion`, `Lando`; partial on `Loopsii`).
   - **Fixed transparent header collisions** (`Loopsii` anchor overlap, `Citrix` bright skies/sponsor jerseys, `Lusion` bloom/copy/dark-cobalt, `Lando` dark-on-black `/on-track` & mobile `STORE` overlapping `"TIKTOK"`).
   - **Undersized mobile touch targets (`<44×44 px`)** on **every single site** (worst: `Lando 91.7%`, `Citrix 28×6 px`, `Persepolis 30×30 px`, `Lusion 21×21 px`, `Loopsii 9×22 px`).

---

## 2. How They Differ (Axes of Divergence)

| Axis | Spectrum Observed Across the 8 Sites |
|---|---|
| **Scroll Model** | **Native scroll** (`aspensearch`, `stateofaidesign`) ↔ **Smooth-wrapped native** (`loopsii`, `landonorris` via Lenis) ↔ **Fully virtualized `overflow: hidden`** (`igloo`, `citrix`, `persepolis`, `lusion`). *Insight: virtual scroll buys camera choreography & infinite loops, but breaks Ctrl+F, bookmarking, text selection, native scrollbars, and a11y unless carefully engineered.* |
| **Visual Restraint vs. Spectacle** | **Stark monochrome Swiss** (`aspensearch`) → **Editorial color-block** (`stateofaidesign`) → **Playful geometric SaaS** (`loopsii`) → **Brand pop-editorial** (`landonorris`) → **Cinematic cultural WebGL** (`persepolis`, `citrix`) → **Pure experimental 3D** (`lusion`, `igloo`). |
| **Text Rendering & Accessibility** | **100% Semantic HTML** (`stateofaidesign` [flawed tags], `aspensearch`, `loopsii` mostly) → **HTML over WebGL** (`citrix`, `persepolis`, `lusion`, `landonorris`) → **0% HTML / 100% MSDF WebGL Canvas** (`igloo`). *Lesson: NEVER bake longform prose, buttons, or links solely inside a closed-shadow `<canvas>`!* |
| **Navigation Architecture** | **Minimal single-bar + drawers** (`aspensearch`, `stateofaidesign`, `landonorris`) ↔ **Floating morphing pill** (`loopsii`, breaks mobile & a11y!) ↔ **3D spatial site map** (`persepolis`) ↔ **Zero menu / linear loop** (`igloo`). |
| **Mobile Strategy** | **Graceful content/UI simplification** (`loopsii` accordion + collage, `aspensearch` drops `ShaderCanvas`, `lusion` caps DPR `1.5×` + `mobile.mp4`, `igloo` caps DPR `1.5×`) ↔ **Full desktop load on phone** (`persepolis` `4k`/`2k`/`1080p` at `2×` DPR, `landonorris` `21` canvases at `2×` DPR → `19.4 FPS` desktop drops!). |
| **Data & Proof Mode** | **Interactive live app demo** (`loopsii`) · **Interactive data charts** (`stateofaidesign`) · **Cutaway 3D engineering** (`citrix`) · **Ruin portals + museum essays** (`persepolis`) · **Selective client switcher** (`aspensearch`) · **Collector grid + live telemetry** (`landonorris`). |

---

## 3. Which Direction Suits Which Kind of Product

| Product / Project Type | Best-Fit Direction | Borrow (Principles) | Avoid (Mismatched Risks) |
|---|---|---|---|
| **SaaS / Creator / Productivity Tools** | Playful modular editorial + live proof (`Loopsii`) | Semantic color carried from hero into UI; concrete replacement math; bounded interactive sandbox (`inert` until toggled); practitioner-peer voice | `6.8 MB` decorative footer video, hidden hover-only feature descriptions, missing mobile nav, un-scoped 65-stop tab traps |
| **High-Trust B2B / Executive / Fintech / Advisory** | Minimal typography-led Swiss grid (`Aspen Search`) | `1px` architectural grid handling longform density; 1-accent monochrome restraint; interactive client list preserving calm; `50vw` contextual drawers | `6.4 s` black preloader blocking fast SSR hero; duplicate DOM trees; empty `alt=""` on logos/portraits; `ShaderCanvas` blur slivers |
| **Research Reports / Editorial Publications / Docs** | Color-coded magazine folio (`State of AI Design`) | AAA dark-on-pastel semantic coding echoed in nav & charts; organic anti-cliché media; portable artifact CTA (Markdown); sticky TOC | `CLS 0.29` unreserved embeds; delayed chart value labels; Framer duplicate `<nav>` & `14` `<h1>`s; un-dismissible overlays |
| **Complex Enterprise / Hardware / Engineering B2B** | Dual-axis story × technical depth (`Red Bull + Citrix`) | Horizontal narrative (*why it matters*) × vertical dark CAD/blueprint (*how it works*) | Eager-loading secondary `.3ds` scenes before hero (`5.6 s` LCP); unscrimmed text over busy photography; clipped horizontal mobile menus |
| **Museums / Education / Cultural / Heritage** | Guided spatial pilgrimage (`Persepolis`) | Human-scale silhouettes; past↔present proof portals; synced audio-to-artifact highlights; built-in A11y panel (`Reduce Motion`, `High Contrast`, languages) | Uncompressed `159 MB` JSON scenes; missing URL deep-links; stuck custom cursor; desktop `"Click"` copy on phones |
| **Creative Studios / Interactive Agencies / R&D** | Experimental 3D narrative climax (`Lusion`) | One unforgettable hero/climax metaphor; per-project CSS theme re-skinning; DPR capping + portrait mobile video | `40k px` wheel-damped tunnels without fast exit; global `outline: 0`; unbacked logos over bloom; mid-scramble SR gibberish |
| **Athlete / Fashion / Consumer Lifestyle / Drops** | High-impact brand identity + merch hub (`Lando Norris`) | Signature owned palette (avoiding category clichés); dual display+serif typography; tactile Rive accents; color-preview drawer; collector cards | `21` active canvases dragging scroll to `19.4 FPS`; `1.05:1` lime focus ring on light ground; `91.7%` sub-`44px` mobile targets; non-clickable collector cards |
| **Crypto / Consumer IP / Experimental Microsites** | Sculptural WebGL diorama (`Igloo Inc.`) | Unified atmospheric world & multi-stem audio; dark interior reading shift; Draco + Basis/KTX2 + Web Workers | Zero HTML DOM / zero keyboard access / zero `prefers-reduced-motion` / `15.7 MB` eager waterfall |

---

## 4. What This Reference Set Is Missing

To keep future creative decisions well-rounded, notice which critical digital disciplines are **absent** or **underrepresented** across these 8 sites:

1. **Conversion-Grade E-Commerce & Product Configurators**: None cover full browse → filter → PDP → size/variant → cart → checkout clarity (`Lando` links out to external stores).
2. **Data-Dense Operational Dashboards & SaaS Apps**: `Loopsii` embeds a small mocked sandbox and `State of AI` shows static Recharts bars, yet there is no true high-density workspace, table, command palette, or multi-step workflow reference (where **speed & clarity beat storytelling**!).
3. **Calm, Print-Pure Minimalism With Zero WebGL / Zero Preloaders**: *Every single site in this set* used either WebGL/Three.js/OGL/WebGPU (7 of 8!) or heavy autoplay WebM video (`14.8 MB` on `State of AI`). We still lack a pure HTML/CSS/SVG editorial benchmark achieving award-level warmth with `< 300 KB` total transfer, `60 FPS`, and instant `LCP`.
4. **Full Accessibility & Performance Gold-Standard Showcase**: Zero sites in this batch cleared **both** `LCP <= 2.5s`, `CLS <= 0.1`, `60 FPS`, WCAG 2.2 AA (`Escape`, focus return, `>=44px` targets, alt text, landmarks), **and** complete `prefers-reduced-motion` simultaneously — proving that *combining* Phase 1 craft ambition with Phase 4 engineering rigor is itself a rare competitive edge.
5. **Warm, Tactile / Photographic Hospitality, Architecture & Print-Luxury Brands**: Aside from `Persepolis` (historical), the set skews heavily toward tech, crypto, F1/racing, and digital design studios — missing calm hospitality, food/craft, publishing, or architectural spatial websites anchored in photography and daylight typography.
6. **Accessible Multilingual / RTL Layout Benchmark**: `Persepolis` declares `Arabic`/`فارسی` options, but none demonstrate world-class bidirectional/script-adaptive design systems end-to-end.
