# Reference Study 05 — AI in Design Report 2026 (`https://stateofaidesign.com/`)

- **URL studied**: `https://stateofaidesign.com/` (HTTP `200`, `0` redirects; plus subpages `/chapters/tools`, `/chapters/craft`, `/chapters/teams`, `/cases/sierra`, `/about`)
- **Document title**: `"AI in Design Report 2026"` (by Designer Fund × Foundation Capital, built in Framer `7c7aae8` by `++hellohello`)
- **Viewports inspected**: Desktop `1440×900` (`documentHeight: 11,209 px` home, `25,379 px` Tools, `28,050 px` Craft, `11,513 px` Sierra, `10,398 px` About), Mobile `390×844` (`DPR 2` touch emulation, `10,580 px` home), plus keyboard traversal and `prefers-reduced-motion: reduce`
- **Evidence legend**:
  - `OBSERVED` — Directly seen in rendered desktop/mobile screenshots, interactive states, or visual transitions
  - `VERIFIED` — Confirmed in DOM, `getComputedStyle`, `document.fonts`, `performance` / DevTools trace, network log, or console
  - `INFERRED` — Design/intent interpretation grounded in stated evidence
  - `could not inspect` — Explicitly omitted where tooling or unminified Framer component source was unavailable

---

## 1. Intent

- **Primary Audience (`VERIFIED` in copy, `INFERRED` positioning)**: Product designers, design leaders (Heads of Design, Creative Directors, Design Engineers), founders, and VCs evaluating how AI is reshaping design tools, craft standards, and org charts in 2026 — backed by `906` survey responses across `60+` countries and `25+` leader interviews.
- **Desired Emotional Shift (`INFERRED` from editorial restraint and visual coding)**: Move the reader away from noisy, breathless *"AI hype / doom"* commentary toward **calm, intellectually serious editorial authority with creative vitality** — contrasting cool Swiss publication discipline against luminous thermal/solarized botanical video and crisp tri-color chapter coding.
- **Primary Desired Action (`OBSERVED` / `VERIFIED`)**: Navigate straight into the three longform report chapters (`Tools 01`, `Craft 02`, `Teams 03`), watch the companion company case-study interviews (`Sierra`, `Linear`, `Shopify`, `Stripe`, `Anthropic`, `Notion`, with `Framer` marked `"Coming soon"`), and subscribe for the downloadable **report markdown** and upcoming case studies (`"Get new case studies & report markdown"`).
- **What Could Not Be Inspected**: Creator brief/rationale (`could not inspect` — inferred from Designer Fund × Foundation Capital publication framing and credits), unminified Framer component code, real-user CrUX / field INP, forced reflow totals beyond `DOMSize` layout/style timings, remaining 5 case studies (`/cases/linear`, `/shopify`, `/stripe`, `/anthropic`, `/notion`), live YouTube playback inside `/cases/*`, and Framer SPA click-transition mid-frames (subpages navigated directly by URL).

---

## 2. Story Map (Homepage `/` + Chapter Pattern)

| # | Beat | Message | On Screen | What Moves | Emotion | How It Leads Into the Next Beat |
|---|---|---|---|---|---|---|
| **00** | **Intro Video Overlay & Hero** (`y = 0`) | *AI in Design Report 2026* — how designers are evolving tools, craft, and teams with AI. | `OBSERVED`: Sharp top bar: black `AiiD 26` tile, coral `#fe7141` `Read the Report +`, spacer, `About`, `Case Studies +`. Full-bleed thermal/solarized botanical video (`60TSo4WrKzA27Mp4KCDTmVbhc.webm`) layered with grayscale/sage/lavender squares + role pills (`FOUNDER`, `CREATIVE DIRECTOR`, `HEAD OF DESIGN`, `PRODUCT DESIGNER`). Lower split: subtitle left, `120px` H1 right (`left: 603px`), Geist Mono credit bottom-left, `Scroll to read ↓` bottom-right. *(Non-looping `4.04s` intro video plays over top on fresh load — seen mid-play on mobile `steps/298` with black-boxed `"Ai in Design™ 2026"`.)* | `OBSERVED` / `VERIFIED`: Botanical video loops continuously (pauses on poster under reduced motion); nav hides on downward scroll; `4.04s` intro overlay finishes naturally into settled hero. | Editorial gravitas fused with organic creative curiosity (*AI as living instrument, not cold chrome*). | `OBSERVED`: Crisp `1px` rule and `Scroll to read ↓` guide straight into institutional proof below. |
| **01** | **Partners & Inflection Point** (`y = 1000–2450px`) | *2025 was experimentation; 2026 is rebuilding.* Backed by 900+ designers and 7 frontier teams. | `OBSERVED`: Single-row monochrome SVG partner strip (`Notion`, `SIERRA`, `Framer`, `Linear`, `ANTHROPIC`, `shopify`, `stripe`). Below: `AN INFLECTION POINT` eyebrow + `50px` H1. Studio photo of two laughing designers at a sticker-covered laptop (`"Ithaca is GORGES"`) paired with stacked right blocks: `#cdabfe` lavender `900+ Designers surveyed in 60+ countries.` and `#d1ddd3` sage `25+ Interviews with practitioners and leaders`. | `OBSERVED`: Lavender and sage stat blocks slide in cleanly alongside the warm candid photograph. | Warmth, human rigor, immediate legitimacy. | `OBSERVED`: Candid warmth clears into airy white canvas aligned to the exact `603px` right-rail grid. |
| **02** | **Editorial Thesis & Katie Dill Quote** (`y = 2450–4350px`) | *Why this report exists* — framing AI as a creative renaissance, not just speed. | `OBSERVED`: `32px` lead + three concise `16px` overview paragraphs (with inline underlined `"Sign up for new releases."` link). Below: split quote band — pure black left panel with `“` mark, small top-pinned Katie Dill portrait + `HEAD OF DESIGN, STRIPE` attribution (leaving substantial empty black space below); `#d1ddd3` sage right panel with `50px` quote (*"AI is sparking a creative renaissance in design. With new instruments, it’s our chance to compose wholly new music."*). | `OBSERVED`: Scroll-linked scaling/anchoring positions the small portrait near top-left of the black block (`steps/76`). | Thoughtful optimism, practitioner perspective. | `OBSERVED`: The bottom edge of the sage quote meets the top coral edge of `01 Tools` with zero white gutter. |
| **03** | **Chapter Deck (`01 Tools` → `02 Craft` → `03 Teams`)** (`y = 4350–7550px`) | The three pillars of the report — color-coded for effortless spatial navigation. | `OBSERVED`: Three full-bleed sticky color-blocked sheets stacking over each other: **01 Tools** (`#fe7141` coral + dithered lavender blossom video), **02 Craft** (`#cdabfe` lavender + thermal coral blossom video), **03 Teams** (`#d1ddd3` sage + monochrome flower with coral/lavender inset pills). Each has index/name left, headline + summary top-right, bottom-right 5-item hairline agenda (`IN THIS CHAPTER, WE'LL COVER:`), and full-right-bleed black bar CTA (`Read the [X] Chapter →`). | `OBSERVED`: Sticky cards slide cleanly atop the previous chapter (`steps/97` shows lavender `02` gliding over sage `03`). | Rhythmic clarity — each chapter announces its exact tone and scope in one glance. | `OBSERVED`: Each black bar either branches into its `25–38 min` longform chapter (`/chapters/*`) or scrolling past `03 Teams` opens pure white for real-team proof. |
| **04** | **Video Case Studies Carousel** (`y = 7550–8550px`) | *Seven companies. Seven ways of navigating the same shift.* | `OBSERVED`: `VIDEO CASE STUDIES` + `40px` heading + `← →` arrows. Desktop: 3-up horizontal peek grid (`Sierra`, `Linear`, `Shopify`, `Stripe`, `Anthropic`, `Notion`, `Framer Coming soon`), thin lavender bottom bar under each photo. Mobile (`steps/330`): 1-up + peek card with coral bars, always-visible question copy, and correctly muted `←` arrow at slide 0. | `OBSERVED`: Hovering a desktop card expands it horizontally and turns its bar coral `#fe7141` (`steps/182`). Clicking `→` slides smoothly across all 7 cards. | Grounded diversity — real practitioners navigating tradeoffs rather than one prescription. | `OBSERVED`: Clean hairline drops into the teaser video band below. |
| **05** | **Teaser Video (`COMING SOON`)** (`y = 8550–9500px`) | Preview of the 7 AI-native design team interviews. | `OBSERVED`: `COMING SOON` eyebrow + right-column `16:9` YouTube thumbnail (`maxresdefault.webp`, `1280×720` rendered at `1007×567`) with generic dark YouTube play icon, `"Inside AI-native design teams"`, description, and `"Get notified when they're released →"`. *(Conflicts with 6 of 7 case studies already being live above!)* | `OBSERVED`: Static YouTube poster/iframe trigger (`hoAse4DybPY`). | Mild continuity stumble (feels un-updated post-launch). | `OBSERVED`: Full-bleed horizontal transition flips the entire canvas straight into pure black (`#000000`). |
| **06** | **Newsletter / Markdown CTA & Methodology** (`y = 9500–10309px`) | *Take the report with you* — download Markdown + see research rigor (`906 / 25+ / 50+`). | `OBSERVED`: Pure black full-bleed band. Centered headline (`"Get new case studies & report markdown"`), flush square white `Your email` input + coral `#fe7141` `Submit` button (`7.65:1` contrast). Below hairline: `METHODOLOGY / This report draws from` + 3 hairline columns: **`906`** `Survey responses`, **`25+`** `Interviews`, **`50+`** `Public sources`. | `VERIFIED` / `OBSERVED`: Counters animate up from `0` to `906`, `25+`, `50+` when scrolled into view. | Pragmatic, builder-friendly utility (*"ready to drop into any tool"* — Markdown!). | `OBSERVED`: Flows seamlessly on continuous pure black into the monumental footer lockup. |
| **07** | **Footer** (`y = 10309–11209px`) | Institutional closure & report index. | `OBSERVED`: Giant white **`Ai in Design™`** (note lowercase `i` vs hero `AI`) + bottom-right **`2026`**. Bottom-left 2-column links (`REPORT PARTNERS`, `REPORT`). Bottom legal bar: `©2026 Designer Fund, Foundation Capital. All rights reserved`, partner logos (`Designer Fund • foundation capital`), and `Made in Framer by ++hellohello`. | Static anchor close. | Monumental print-magazine back cover. | Terminal band; links/drawers lead into `/chapters/*`, `/cases/*`, and `/about`. |
| **Sub** | **Longform Chapters & Case Studies** (`/chapters/tools`, `/craft`, `/teams`, `/cases/sierra`, `/about`) | Deep survey evidence (`25–38 min` reads) & company video breakdowns. | `OBSERVED`: Matching chapter hue fills the header seam + `"Read the Report +"` button. Split ASCII halftone + thermal flower banner on chapters; sticky left-rail TOC on `/chapters/tools` (`Tool usage`, `— The 2026 stack`, etc.) alongside interactive Recharts horizontal bar charts (`General AI`, `Design-Specific`, `Coding and Dev`, `Research`). `/cases/sierra` opens with split ASCII silhouette left + logo/headline/photo right. | `OBSERVED`: Scrolling updates sticky TOC active dash; switching chart tabs animates bar widths & shifts hue (coral ↔ lavender), with percentage labels fading in *after* bar growth (`0.4s` opacity transition delayed `~700–1400ms`). | Authoritative, magazine-caliber research experience. | Interconnected via `Read the Report +` coral drawer (`steps/143`) and `Case Studies +` full-screen lavender overlay (`steps/148`). |

---

## 3. Continuity

Five interlocking systems give a multi-route editorial publication rare visual unity:

1. **The `16px` / `603px` Swiss Asymmetric Column Spine (`OBSERVED`)**: On `1440px` desktop, the hero H1, overview thesis, chapter headlines, case-study teaser, and methodology split lock cleanly to the same crisp vertical grid lines, separated by razor-thin `1px` black/grey hairlines and `0px` border radius throughout.
2. **Tri-Color Semantic Chapter Coding (`VERIFIED` + `OBSERVED`)**: Three flat, high-contrast pastel/bold surfaces — **Coral `#fe7141` (`Tools`)**, **Lavender `#cdabfe` (`Craft`)**, **Sage `#d1ddd3` (`Teams`)** — repeat across the hero's `"Read the Report +"` button (which even swaps color to match the current route — lavender on `/cases/sierra`!), the stacked stat blocks (`900+`, `25+`), the three sticky homepage chapters, the navigation drawers, the chapter hero headers, and the Recharts interactive bar tabs (`General AI` coral → `Design-Specific` lavender).
3. **Thermal / Solarized Botanical Video + ASCII Halftone Motif (`OBSERVED`)**: Rather than cliché glowing-brain or blue-mesh *"AI graphics"*, the publication threads one unmistakable visual metaphor across every route: soft macro blossoms treated with coral/lavender/sage thermal color grading paired alongside crisp monochrome ASCII/dot-halftone panels (`/chapters/tools`, `/teams`, `/cases/sierra`, `/about`) — literally echoing Katie Dill's quote (*"creative renaissance... compose wholly new music"*).
4. **Sharp Typography & Zero-Radius Geometry (`VERIFIED` + `OBSERVED`)**: `Beausite Classic Medium` (`-6%` tight display tracking) paired with uppercase `Geist Mono` eyebrows/credits (`13px`) governs every button, table rule, chart header, and footer — zero rounded pills except the tiny hero role tags (`FOUNDER`, `CREATIVE DIRECTOR`) floating over the botanical video.
5. **Dual-Polar Contrast (`VERIFIED`)**: High-brightness white/pastel editorial reading canvas shifts abruptly to pure `#000000` strictly at the end (`Markdown CTA` + `Methodology` + `Footer`), echoing the black `AiiD 26` logo stamp at the top-left corner and black chapter-entry bars.

---

## 4. Visual System

### Typography (`VERIFIED` via `document.fonts` & `getComputedStyle`)
- **Primary Display & Body Sans**: `Beausite Classic Medium` (`500`, `swap`, Framer CDN) + `Beausite Classic Regular` (`400`, `swap`, Framer CDN).
  - Home `H1` (`AI in Design Report 2026`): **`120px`** (`line-height: 114px`, `letter-spacing: -7.2px`, weight `500`) on `1440px` → scales to **`48px`** (`line-height: 48px`) on `390px` mobile.
  - Chapter Names / Section `H2` (`01 Tools`): `80px` (`line-height: 76px`, `letter-spacing: -4.8px`).
  - Lead / Chapter Subtitles / `H1` variants: `50px` / `40px` / `32px` / `26px` (`H3`).
  - Nav item `p`: `18px` (`line-height: 18px`, `letter-spacing: -0.54px`).
  - Body prose column: `16px` (`571px` wide on desktop — optimal editorial measure!).
- **Monospace Metadata**: `Geist Mono` (`500`, **`font-display: auto`** from Google Fonts `gstatic.com` — flagged for `55ms` FCP savings!). Used for eyebrows (`OUR PARTNERS`, `METHODOLOGY`, `01. TOOLS`), attributions, and credits.
- **Unloaded/Stray Faces (`VERIFIED`)**: `Fragment Mono`, `Super Sans VF`, `Beausite Classic Bold`, and extra `Inter` weights are declared but unused on `/`; `Inter` (`400`) loaded.

### Colour Palette & WCAG Contrast (`VERIFIED` `:root` tokens)
- **Tri-Color Brand Accents**:
  - Coral (`Tools` / CTA): `#fe7141` — black text contrast **`7.65:1` (AAA)** *(white would fail at `2.74:1`)*
  - Lavender (`Craft` / Case Studies overlay): `#cdabfe` — black text contrast **`10.85:1` (AAA)**
  - Sage (`Teams` / Quote): `#d1ddd3` — black text contrast **`14.99:1` (AAA)**
- **Secondary Unused/Chapter Tokens**: `#597e87` (Slate Teal), `#f5f9fc` (Ice Blue), `#153250` (Navy)
- **Neutrals**: `#000000`, `#ffffff`, `rgba(255,255,255,0.6)` on black (**`7.37:1` AAA**), `rgba(0,0,0,0.6)` on white (**`5.74:1` AA**).

### Grid, Spacing & Responsive Adaptation (`OBSERVED` + `VERIFIED`)
- **Desktop (`1440×900`)**: Asymmetric Swiss grid with crisp `1px` hairlines and zero rounded card boxes; left sticky rail (`TOC` on chapters) + right content column (`~603px` anchor on home). Zero horizontal overflow (`scrollWidth: 1425px`, accounting for `15px` Windows scrollbar).
- **Mobile (`390×844`, `DPR 2`)**: Zero horizontal overflow on both `/` and `/chapters/tools` (`390 / 390`). Nav collapses into a sharp black `AiiD 26` + coral `Menu +` bar (`230×56px`) opening a full-screen coral thumb-friendly drawer (`steps/319`). Carousel swaps from 3-up peek to 1-up + peek with always-visible question copy and properly disabled `←` arrow. Recharts bars stack cleanly at full width (`steps/339`).

### Imagery & Media (`VERIFIED`)
- **Video-Driven Editorial Art Direction**: `6` `<video>` elements on home (`4RQvaMC0xNnbs7f7MQ6hG63i2pM.webm` `7.9 MB`, `60TSo4WrKzA27Mp4KCDTmVbhc.webm` `3.56 MB`, `11fQjZ8SBLFtf9GDiGqEbzqKI8.webm` `2.71 MB` × 3 byte-range 206 entries, `n4xIX9MPpD5lGFog1WLZ2I2UQyY.webm` `1.03 MB`, `vMHevGIeALFuIZsCH4NOQ9K5FRM.webm` `617 KB`), plus candid documentary photography of design teams (`36` `<img>` tags on `/`, `1` missing `alt`, `35` `alt=""`, `4` `loading="lazy"`).

---

## 5. Motion and Interaction

| Effect / Interaction | Trigger & Timing (`OBSERVED` / `VERIFIED`) | Purpose | What Would Be Lost Without It |
|---|---|---|---|
| **4.04s Intro Botanical Video Overlay** | First paint (`11fQjZ8SBLFtf9GDiGqEbzqKI8.webm`, `loop: false, muted: true`; paused on poster under reduced motion). | Sets an atmospheric art-direction signature before unveiling the headline (`"Ai in Design™ 2026"` on mobile `steps/298`). | Very little! Hero LCP (`434 ms`) already paints underneath via AVIF poster, and removing the extra `2.7 MB` non-looping overlay trims significant video transfer without weakening storytelling. |
| **Looping Thermal & ASCII Videos** | Continuous autoplay (`loop: true`, muted; paused under reduced motion `steps/349`). | Gives the static Swiss publication organic life — breathing botanical warmth against razor-straight black hairlines. | Static thermal posters still look strikingly editorial (proven in reduced-motion mode!), though gentle motion adds genuine vitality to the hero and chapter cards. |
| **Sticky Chapter Deck (`01` → `02` → `03`)** | Native vertical scroll (`y = 4350–7550px`, `60.0 FPS`!). | Creates tactile folder/page-turn pacing as Coral → Lavender → Sage slide cleanly atop one another. | Flat stacked bands still communicate the 3 chapters clearly, losing a memorable publication-folio physical feel. |
| **Nav Auto-Hide & Color-Coded Drawers** | Scroll direction (`y > 0` hides bar) + click `Read the Report +` / `Case Studies +` (`steps/143`, `148`). | Keeps reading canvas uncluttered while maintaining fast chapter switching matching the exact chapter color. | Static bar works fine; drawers are great IA when properly focus-managed and `Escape`-dismissible (currently broken!). |
| **Case Studies Card Hover Expand & Slide** | Pointer hover widens desktop card and swaps bar from lavender → coral (`steps/182`); `← →` arrows slide track. | Gives tactile editorial spotlighting inside the 3-up horizontal peek row without heavy shadows or lifts. | Standard static hover underline works, losing subtle horizontal rhythm. |
| **Recharts Tab Switch & Delayed Label Fade** | Click tabs (`General AI`, `Design-Specific`, `Coding and Dev`, `Research`); bar animates then `<g style="opacity: 1; transition: opacity 0.4s;">` fades labels in **after** `~700–1400ms`. | Distinguishes AI tool categories visually with color-coded bars (coral vs lavender). | **Removing the delayed label fade would actively improve usability** — users currently stare at unlabeled bars right after scrolling or switching tabs (`steps/241`, `246`, mobile `339`). |
| **Methodology Counter Tick (`0` → `906 / 25+ / 50+`)** | Scroll into pure black band (`y = 9500px`). | Draws eyes to empirical research scale (`906` survey, `25+` interviews, `50+` sources). | Static numbers (`906`, `25+`, `50+`) read faster and ensure screen readers / initial snapshots never see `0`, `0+`, `0+`. |

---

## 6. Copy

- **Voice (`OBSERVED`, `INFERRED` brand stance)**: Crisp, balanced journalistic authority written *by* designers *for* designers and design leaders. Calmly pragmatic — acknowledges both upside and tension (*"Everyone is shipping faster. But is speed good for craft?"*, *"the loneliness of designing alongside AI instead of teammates"*, *"Tool fatigue and the pressure to keep up"*).
- **Zero Fluff / High Signal (`OBSERVED`)**: Concrete numbers and candid questions drive curiosity (`"In 2025, designers were experimenting with AI. In 2026, they're rebuilding around it."`, `"Half of respondents have pushed AI-generated code to production."`, `"76% of all respondents say they've used an AI coding tool... 85% have used these and/or an app builder"`). Even the newsletter CTA speaks directly to modern builder habits: *"Download the markdown version of the report, ready to drop into any tool."*
- **Division of Labor Between Copy & Visuals (`OBSERVED`)**: Editorial hairlines and tri-color surfaces carry *taxonomy and pacing*; longform chapters hand quantitative evidence to clean Recharts horizontal bars while prose explains *why* the shift matters.
- **Editorial Copy Consistency Bugs (`VERIFIED` / `OBSERVED`)**:
  - Home `"COMING SOON"` / `"Get notified when they're released"` contradicts 6 of 7 live case studies right above it.
  - Home `"Craft in the age of infinite output"` vs `/chapters/craft` H1 `"Craft in an age of infinite output"`.
  - Home `"Redesigning the design org"` vs `/chapters/teams` H1 `"Redesigning the design team"`.
  - Home `"25+ Interviews with practitioners and leaders"` vs overview prose `"over 20 interviews with leaders"`.
  - Footer wordmark `"Ai in Design™"` (lowercase `i`) vs `"AI in Design"` in hero/body/title.

---

## 7. Build

- **Platform & Hosting (`VERIFIED`)**: **Framer** (`<meta name="generator" content="Framer 7c7aae8">`, `1,039` `framer-*` classes, `framerusercontent.com/sites/6aF4zBd35UnGf38z5p3Qso/script_main.iXlQg164.mjs`, `.framercms` chunks). Agency credit: `++hellohello`.
- **Animation & Data Visualization (`VERIFIED`)**: **Framer Motion** (`will-change` patterns; no GSAP, Lenis, Locomotive, Three.js, OGL, Rive, or Lottie) + **Recharts** (`.recharts-wrapper` — `34` charts on `/chapters/tools`, `14` on `/chapters/craft`; no D3/Chart.js).
- **Fonts (`VERIFIED`)**: Self-hosted Framer CDN `Beausite Classic Medium`/`Regular` (`swap`), Google Fonts `Geist Mono` (`500`, **`font-display: auto`**), `Inter` (`400`, `swap`).
- **Analytics & Third-Party Scripts (`VERIFIED`)**: GA4 (`G-ENCTDDZ16K`), Framer Events (`events.framer.com/script?v=2`), YouTube iframe (`hoAse4DybPY`), Twitter widget embed on chapter routes, Framer On-Page Editing bootstrap (`framer.com/edit/init.mjs`), and a **dead script** `https://adora-cdn.com/adora-start.js` (`net::ERR_NAME_NOT_RESOLVED` on every load!).
- **Network Payload (`VERIFIED`, excl. browser extensions)**: `121` requests on `/`, `23.46 MB` sum across `performance.getEntriesByType('resource')` (`21.76 MB` video entries incl. 3 × `2.71 MB` HTTP `206` ranges for intro video; `1.42 MB` images; `585 KB` JS transfer / `814 KB` encoded; `185 KB` fonts; `73 KB` CMS data). Cold trace unique **Framer CDN transfer: `14.8 MB`** (`2,773 ms` main thread). `500.2 kB` estimated image savings (e.g., `1784×1152` PNGs rendered at `101×57` inside the Case Studies overlay!). `4` duplicate `i.ytimg.com` + `1` empty `<link rel="preconnect">`.

---

## 8. Weaknesses

### Performance (`VERIFIED` in Cold Trace)
1. **Poor `CLS = 0.29` (Threshold `> 0.25`)**: Layout shift cluster between `5,984–8,546 ms` hitting `framer-5h0iao` (`0.1535` + `0.1354`) and sibling dynamic wrappers — undermining an otherwise fast **`434 ms` LCP** (`252 ms` FCP, `13–17 ms` TTFB, **`60.0 FPS`** scroll pacing with `0` frames `>20 ms`!).
2. **Heavy `14.8 MB` Unique Media Payload (`23.46 MB` ResourceTiming Sum)**: Biggest single file `4RQvaMC0xNnbs7f7MQ6hG63i2pM.webm` (`7.91 MB`) + `60TSo4WrKzA27Mp4KCDTmVbhc.webm` (`3.56 MB`) + `2.71 MB` intro video, plus `500.2 kB` image oversizing (`1784×1152` → `101×57` in overlay thumbnails).
3. **Dead Script Error & Font/Preconnect Waste**: `https://adora-cdn.com/adora-start.js` triggers `net::ERR_NAME_NOT_RESOLVED` on every page load; chapters log `Permissions policy violation: unload is not allowed in this document.`; `Geist Mono` uses `font-display: auto` (`55 ms` FCP savings); `4` duplicate `i.ytimg.com` + `1` empty preconnect; `events.framer.com` short `300s` TTL.

### Accessibility — Severe Screen-Reader & Keyboard Breakdown (`VERIFIED`)
1. **Zero Landmarks (`header`/`main`/`section`/`footer`), Zero Skip Link, Duplicate `<nav>`**: `nav: 2` (`y = -60` offscreen copy + visible copy). Pressing `Tab` on a clean `y = 0` load lands **first on the offscreen `<a href="./about">` at `y = -60`**!
2. **Broken Overlay & Dropdown Semantics**: `"Read the Report"` and `"Case Studies"` triggers are `<div>` / `<a href=null>` with zero `aria-expanded`; closed menus remain exposed in the accessibility tree; **pressing `Escape` does NOT close the Case Studies overlay (`steps/155`)**; hover-roll duplicate text spans make screen readers announce `"About About"`.
3. **Severe Heading Misuse**: Desktop `/` has **`5` separate `<h1>` tags** (mobile `/` has **`14`**, `/chapters/tools` has **`9`**!), `<h2>` is used for `13px` Geist Mono eyebrows (`VIDEO CASE STUDIES`, `METHODOLOGY`), and levels skip straight to `<h4>` and `<h6>`.
4. **34 Unnecessary Recharts Tab Stops on `/chapters/tools`**: Static `.recharts-wrapper` SVGs carry `role="application" tabindex="0"`, forcing keyboard users to tab through 34 non-interactive chart containers!
5. **Unlabeled Form Input & `17` Undersized Mobile Touch Targets**: Newsletter `<input>` lacks `<label>` / `aria-label` (4 DevTools `autocomplete` issues); `17` visible links on mobile `/` sit under `44×44 px` height (e.g., partner links `97×22 px`, footer links `171×22 px`, `"Designer Fund"` `93×17 px`). Also `1` missing `alt` and `35` empty `alt=""` on `/`.
6. **Invalid Mobile Nav Nesting**: All `7` mobile nav case-study items nest `<a>` inside `<a>`, and `"Framer 07 Coming soon"` is a link to `/cases/framer` on mobile vs plain unlinked text on desktop.

### Visual, Data-Viz & UX Polish Bugs (`OBSERVED` / `VERIFIED`)
1. **Delayed Recharts Percentage Labels (`steps/241`, `246`, mobile `339`)**: Labels render inside `<g style="opacity: 1; transition: opacity 0.4s;">` *after* bars grow (`700–1400 ms`), leaving users staring at bare colored bars immediately after scrolling or clicking a tab — and **`0` of `34` charts offer hover tooltips**.
2. **Mobile Tab Bar Silent Clipping (`steps/339`)**: On `390px` `/chapters/tools`, `"Coding and Dev"` clips mid-letter (`■ C`) with zero right-edge fade or scroll cue showing `Coding and Dev` / `Research` exist.
3. **Coral Drawer Bottom Overlap (`steps/143`)**: Open `"Report Chapters"` drawer collided its copyright line directly atop the hero's `"BY DESIGNER FUND..."` credit.
4. **Katie Dill Quote Composition (`steps/76`) & Chapter Descenders (`steps/228`, `284`)**: Katie Dill's small portrait sits pinned top-left leaving vast empty black space below; on `/chapters/teams`, the `"g"` descender of `"design"` visually kisses/crosses the black ASCII border seam (`"p"` nearly touches on `/chapters/tools`).
5. **Carousel Arrow State Mismatch (`steps/104` vs `steps/330`)**: Desktop `←` stays full-contrast black at slide `0` (mobile correctly grays it out).

*(Bright spot: **`prefers-reduced-motion: reduce`** pauses all 5 rendered `<video>` elements cleanly onto crisp poster frames with **`0` hidden headings** — proving the static editorial system stands entirely on its own!)*

### Spectacle That Hurts (`OBSERVED` / `VERIFIED` / `INFERRED`)
- **The `2.7 MB` Non-Looping Intro Video + Heavy Below-Fold Autoplay `.webm`s**: Stacking a `4.04s` intro video over a `3.56 MB` looping hero video (plus `7.91 MB` chapter video down-page) adds megabytes of download overhead when the crisp AVIF poster (`434 ms` LCP) and subtle looping hero already carry the entire creative concept.
- **Over-Engineered Framer Hover-Roll & Sticky Nav Duplicates**: Duplicating `<nav>` and text nodes solely for slide-in/roll polish creates offscreen `Tab` traps, double screen-reader announcements (`"About About"`), `14` mobile `<h1>`s, and the clipped `"Read the Report"` drawer overlap.

---

## 9. Reusable Principles vs. Signature Elements

### Reusable Principles (Transferable Craft Rules)
1. **Color-Code Persistent Navigation & Data Visualizations to Match Narrative Sections** (`VERIFIED` / `OBSERVED`): Assigning one bold hue per chapter (`Tools`, `Craft`, `Teams`) and carrying it straight into the persistent `"Read the Report +"` button, drawer backgrounds, stat tiles, and interactive chart tabs builds instant wayfinding memory across a 25,000+ px publication.
2. **Use Black Text on Luminous Pastels for AAA Readability** (`VERIFIED`): Instead of defaulting to trendy low-contrast white text on orange/purple (`2.74:1` fail!), pairing `#000` ink on `#fe7141` (`7.65:1`), `#cdabfe` (`10.85:1`), and `#d1ddd3` (`14.99:1`) achieves expressive vibrancy *and* effortless AAA accessibility.
3. **Avoid Cliché Domain Imagery Through Organic Metaphor** (`OBSERVED` / `INFERRED`): Representing an *"AI in Design"* report with thermal botanical blooms + candid studio photography instead of purple gradients and wireframe brains immediately separates the work from thousands of forgettable AI reports.
4. **Always Reserve Space for Dynamic Embeds & Show Chart Values Immediately** (`VERIFIED` / `OBSERVED`): Prevent `CLS` (`0.29`) with explicit aspect-ratio containers, never hide data-viz percentage labels behind long post-bar fade timers, and add fade/arrow affordances on horizontally scrollable mobile tab bars.
5. **Offer Portable Utility Alongside Reading (e.g., Markdown Export)** (`OBSERVED`): Inviting AI-native practitioners to *"download the markdown version of the report, ready to drop into any tool"* turns a static newsletter signup into a genuinely useful workflow artifact.
6. **Never Let Visual-Tool Exports Skip Semantic Landmarks, Focus Discipline, or Single `<h1>` Hygiene** (`VERIFIED`): No-code builders (Framer) make it easy to ship duplicate `<nav>`s, `14` `<h1>`s, un-dismissible overlays (`Escape`), and `role="application"` chart traps — audit the live DOM and real `Tab` sequence before calling any editorial build finished.

### Signature Elements (Belonging Exclusively to AI in Design Report 2026 — Do Not Copy)
- The **black `AiiD 26` box** paired with the **route-colored `Read the Report +` block** inside a crisp `0px`-radius Swiss bar.
- The **thermal/solarized coral-lavender-sage botanical macro videos** overlaid with role pill squares (`FOUNDER`, `CREATIVE DIRECTOR`, `HEAD OF DESIGN`, `PRODUCT DESIGNER`) and **split monochrome ASCII halftone chapter headers**.
- The **exact Coral `#fe7141` / Lavender `#cdabfe` / Sage `#d1ddd3` chapter triad** (`Tools`, `Craft`, `Teams`) paired with **`Beausite Classic` + `Geist Mono`**.
- The **giant `Ai in Design™ 2026` pure-black monumental typographic back-cover footer**.
