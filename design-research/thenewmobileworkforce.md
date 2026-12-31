# Reference Study 04 — Red Bull Racing + Citrix: The New Mobile Workforce (`https://thenewmobileworkforce.imm-g-prod.com/`)

- **URL studied**: `https://thenewmobileworkforce.imm-g-prod.com/` (HTTP `200`, `0` redirects; client-side Vue Router paths `/`, `/on-race-day`, `/trackside`, `/back-at-hq`, `/all-season`, `/beyond-the-podium`)
- **Document title**: `"Red Bull Racing + Citrix | This is how the future works"`
- **Viewports inspected**: Desktop `1440×900` (`DPR 1`, virtualized slide app, `scrollHeight: 900 px`), Mobile `390×844` (`DPR 3` touch emulation, WebGL canvas capped at `1.0×` DPR = `390×844`), plus `Slow 4G` preloader capture, keyboard traversal, and `prefers-reduced-motion: reduce`
- **Evidence legend**:
  - `OBSERVED` — Directly seen in rendered desktop/mobile screenshots, interactive states, or console output
  - `VERIFIED` — Confirmed in DOM, `getComputedStyle`, `document.fonts`, `performance` / DevTools trace, Lighthouse, network log, or bundled JS/CSS (`build.js` / `build.css`)
  - `INFERRED` — Design/intent interpretation grounded in stated evidence
  - `could not inspect` — Explicitly omitted where tooling or unminified source visibility was unavailable

---

## 1. Intent

- **Primary Audience (`INFERRED` from copy, CTAs, and sponsor framing)**: Enterprise IT decision-makers (CIOs, VP Infrastructure, VDI/digital-workspace buyers) and Formula 1 / motorsport fans evaluating **Citrix**'s remote virtualization suite (`HDX`, `XenDesktop`, `Receiver`, `NetScaler`, `XenServer`) through a marquee **Aston Martin Red Bull Racing** partnership showcase (2017–2018 era).
- **Desired Emotional Shift (`INFERRED` from two-axis visual contrast)**: Move the buyer from viewing enterprise VDI as dry, back-office plumbing to feeling **high-velocity precision engineering** — pairing real sunlit Grand Prix photography (emotion & stakes) with dark obsidian CAD/telemetry deep dives (control & technical proof).
- **Primary Desired Action (`OBSERVED` / `VERIFIED`)**: Traverse the 5-chapter story horizontally, drop vertically into **Level 2** engineering breakdowns (`INSIDE THE CAR` / `GARAGE` / `OPS ROOM` / `FACTORY` / `FUTURE POSSIBILITIES`), watch the chapter YouTube case-study videos (`PLAY VIDEO`), and click through to the paired Citrix product page (`Learn about Citrix HDX / XenDesktop / Receiver / Netscaler / XenServer`).
- **What Could Not Be Inspected**: Creator brief and internal design rationale (`could not inspect` — makers do not publish a design statement on the page, though the domain and craft align with Immersive Garden's `imm-g-prod.com` staging/production hosting). Unminified source code, real-user CrUX field metrics, physical OS-level wheel inertia, real mobile GPU tiering (`low` vs `medium`), audible audio playback, preloader exit-wipe mid-frame, and desktop screenshots for `/trackside` L2 `03/03`, `/back-at-hq` L2 `02/02`, `/all-season` L2 hotspot popup, and mobile `/trackside`/`/back-at-hq`/`/all-season` (`could not inspect`).

---

## 2. Story Map

Native document scrolling is absent (`scrollHeight: 900 px`). The site operates as a **dual-axis editorial matrix**: horizontal **Level 1** photographic narrative chapters (`00`–`05`) paired with vertical **Level 2** dark WebGL engineering breakdowns.

| # | Beat | Message | On Screen | What Moves | Emotion | How It Leads Into the Next Beat |
|---|---|---|---|---|---|---|
| **00** | **Circuit Preloader** (`.c-loader`, `Slow 4G`) | Motorsport precision & partnership booting up. | `OBSERVED`: Full-bleed `#f4f4f4` sheet, ultra-faint `#ededed` SVG Red Bull Ring circuit outline (~1.05:1 contrast), moving white dot tracer, and bottom-center dark-text `Aston Martin Red Bull Racing / CITRIX` PNG badge (`1831×650` rendered at `234×83`, visible box shadow edge). | `VERIFIED` / `OBSERVED`: SVG `stroke-dashoffset` traces circuit; CSS exits via `transform: skewY(-10deg)` (`1.45s cubic-bezier(.36,.68,.135,1.01) .2s`) once all 6 MB of assets finish eager loading. | Quiet, crisp anticipation (weakened by near-invisible track stroke). | `OBSERVED`: Removes `.c-loader` straight onto the speeding Hero F1 frame. |
| **01** | **Chapter `00` — Home** (`/`) | *How do you power the new mobile workforce?* Red Bull + Citrix across track, garage, factory, and everywhere between. | `OBSERVED`: Sunlit RB car rushing behind diagonal slate curb barrier + mountains + red/white kerb. Top bar: white `CITRIX`, `SOUND`, `...` menu trigger. Bottom: `HOW DO YOU POWER THE NEW MOBILE WORKFORCE?`, muted intro copy, partner badge, `SCROLL TO EXPLORE ->`. | `OBSERVED`: Subtle depth/camera parallax; hovering `SCROLL TO EXPLORE` retracts the right arrow to `▸` and slides a left white bar in; hovering `...` collapses dots into a ring revealing `OPEN MENU`. | Momentum, partnership scale, immediate thematic framing. | `OBSERVED`: `NEXT` / `ArrowRight` pans into the race grid; opening the menu applies a **horizontal directional WebGL motion-blur smear** behind the chapter rail (`steps/100`). |
| **02** | **Chapter `01` — On Race Day** (`/on-race-day`, L1 → L2 `01–03`) | **L1**: 100+ sensors stream live telemetry worldwide. **L2**: *Efficient data access* (`Citrix HDX`). | `OBSERVED` (**L1**): Two RB cars under checkered flag + grandstand; single airbox hotspot (`100 sensors` floating without card scrim); `PLAY VIDEO` red-ring button; `INSIDE THE CAR` box CTA; `PREV` / `NEXT`. (**L2**): Dark `#080d19` canvas with cobalt wireframe 3D F1 car (`f1-redbull-light.3ds`), red underglow, live dual-line telemetry graph (`01/03 COMPLEX SYSTEM`), `9045 RPM` backdrop (`02/03 TELEMETRY DATA`), and ticking `46 KG → 38 KG FUEL REMAINING` (`03/03 DATA VIRTUALIZATION`). | `OBSERVED`: L1→L2 drops vertically into dark WebGL blueprint space; vertical arrows orbit the wireframe F1 car across 3 angles with live ticking telemetry counters; `PLAY VIDEO` opens letterboxed YouTube player (`Vgtj1TqGxG8`). | From sunlit race-day adrenaline straight into surgical data mastery. | `OBSERVED`: `BACK TO RACE DAY ▲` lifts back to L1, or `NEXT ->` glides to Trackside pit lane. |
| **03** | **Chapter `02` — Trackside** (`/trackside`, L1 → L2 `01–03`) | **L1**: Remote 3D CAD access at the circuit (`2 cars`). **L2**: *Heavyweight applications anywhere* (`Citrix XenDesktop`). | `OBSERVED` (**L1**): Pit-lane side profile of Red Bull #3 beneath Barcelona grandstand (header `CITRIX`/`SOUND`/`...` nearly vanishes on bright sky); `+` overlaps rear wing; `INSIDE THE GARAGE`. (**L2**): Machined metallic 3D differential gear (`differential.3ds` + matcaps) spinning over floor ring (`01/03 RICH 3D MODELS`), slicing into red-capped cutaway showing planetary gears (`02/03 DETAILED LOOK`), and `03/03 MISSION CRITICAL DECISIONS`. | `OBSERVED`: Solid machined gear cleanly rotates and opens into an engineered red-edged cross-section cutaway when stepping `01 → 02`. | Tangible mechanical awe — proving CAD fidelity feels native over VDI. | `OBSERVED`: `NEXT ->` shifts from hardware at the circuit to specialists at UK headquarters. |
| **04** | **Chapter `03` — Back at HQ** (`/back-at-hq`, L1 → L2 `01–02`) | **L1**: Near real-time remote telemetry puts more specialists on every race (`More specialists`, `Near real time`). **L2**: *Supporting data-driven decision-making* (`Citrix Receiver`). | `OBSERVED` (**L1**): Tight portrait of headset engineer (severe text collisions over sleeve `CITRIX`, `AT&T`, `Red Bull`, `ASTON MARTIN` logos); `INSIDE AT&T OPERATIONS ROOM`. (**L2**): Dark glossy obsidian F1 car silhouette inside a glowing red ring arc with huge muted `885 °F / CHECK BRAKE TEMPERATURE` backdrop (`01/02 DATA MINING` — headline collides over `CHECK`). `02/02 COMPARATIVE DATA` verified in DOM. | `OBSERVED`: Hotspot rings reveal copy; L2 shifts camera around dark car silhouette against temperature readout. | Calm, high-stakes analytical focus (the war room behind the speed). | `OBSERVED`: `NEXT ->` steps out from a single race weekend to continuous full-season iteration. |
| **05** | **Chapter `04` — All Season** (`/all-season`, L1 → L2) | **L1**: `30,000 design updates` & `5 months` build cycle demand continuous flexibility. **L2**: *Innovation never sleeps* (`Citrix Netscaler`). | `OBSERVED` (**L1**): Max Verstappen #33 entering cockpit flanked by engineers (`CITRIX` hits left engineer's headset; `INSIDE THE FACTORY` overlaps nose logos). (**L2**): Clean top-down **translucent cyan holographic X-ray F1 car** with 3 circular bullseye hotspots (`FULL CAR VISUALIZATION`). | `OBSERVED`: Translucent holographic chassis shimmers against dotted dark void with crisp balanced spacing (zero headline collision). | Precision continuity — the car framed as a living, constantly updated prototype. | `OBSERVED`: `NEXT ->` completes the narrative arc at the podium and global scale. |
| **06** | **Chapter `05` — Beyond the Podium** (`/beyond-the-podium`, L1 → L2 `01–02`) | **L1**: Global travel & 10-year partnership (`20 countries` vs `21 circuits` contradiction). **L2**: *Virtually anything's possible* (`Citrix XenServer`). | `OBSERVED` (**L1**): Driver spraying champagne (cropped sleeve logos top-left, low-contrast `CITRIX` on pale sky); `TO FUTURE POSSIBILITIES`; no `NEXT` arrow. (**L2**): Rotating 3D **Earth globe** (`earth.jpg` + `earth-normal.jpg`) wrapped in atmospheric particle halo, radial spikes, and red circuit pins (`01/02 2018 SEASON`), zooming into Europe (`02/02 RED BULL RACING OPERATIONS`) showing 3 operational hubs. | `OBSERVED`: Globe orbits smoothly from worldwide GP pins (`21 circuits in 2018`) tightly into the 3 European operating hubs. | Global scale & forward-looking closure (*"once the season ends, the next one begins"*). | Terminal chapter — exit via `OPEN MENU`, `BACK TO PODIUM ▲`, or Citrix external product link. *(No footer credits/legal screen exists visually.)* |

---

## 3. Continuity

Five core mechanisms unite the 6-chapter, 2-axis experience:

1. **Dual-Axis Spatial Grammar (`OBSERVED` / `VERIFIED`)**: *Horizontal = Timeline/Location* (track → pit lane → HQ → factory → world); *Vertical = Technical Depth* (real sunlit photography at Level 1 → dark `#080d19` WebGL CAD/telemetry blueprint at Level 2). Once learned on Chapter `01`, the user knows how to navigate every remaining chapter.
2. **Dark Blueprint + Red Accent System (`VERIFIED` + `OBSERVED`)**: Every Level 2 interior shares the exact same deep navy-black `#080d19` void, thin white geometric typography (`NettoOT`), muted grey prose, subtle dotted/ring floor, and `#e62541` Red Bull crimson reserved exclusively for **action rings** (`PLAY VIDEO` progress arc), **cutaway edges** (differential gear), **glowing highlights** (brake ducts/floor arc), **circuit pins**, and **Citrix product links**.
3. **Recurring Geometric Micro-Affordances (`OBSERVED`)**: Hairline circles govern discovery everywhere — rotating 3-dot `...` menu button, `+` info overlay trigger, hotspot bullseyes, red `PLAY VIDEO` arc, and `1px` outlined `INSIDE THE ... ▼` rectangular CTAs.
4. **Directional WebGL Motion-Blur Menu (`OBSERVED`)**: Opening the navigation rail smears the live underlying scene horizontally (`steps/100`, mobile `steps/375`), turning the menu itself into a tactile speed-blur metaphor straight out of motorsport photography.
5. **Contextual Ambient Audio (`VERIFIED`)**: 11 native `<audio>` stems (`ambiant-level-1.mp3`, `ambiant-level-2.mp3`, `slide-01..05.mp3`, `nav-over.mp3`, `tick.mp3`, `tick-reverb.mp3`, `play-video.mp3`) shift sonic atmosphere between Level 1 track energy and Level 2 quiet CAD inspection.

---

## 4. Visual System

### Typography (`VERIFIED` via `document.fonts` & `getComputedStyle`)
- **Display & Menu Sans**: `NettoOT` (loaded `.woff`, uppercase geometric grotesque) + `NettoOffc-Black` (declared/loaded `.woff`).
  - Hero `h2` (`HOW DO YOU POWER...`): **`62.24px`** (`line-height: 68.46px`, weight `400`, uppercase) on `1440px` → scales to **`40.29px`** (`line-height: 44.32px`) on `390px` mobile.
  - Menu chapter labels (`01 ON RACE DAY`): `57.55px` (`line-height: 92.08px`, uppercase).
- **Body & Micro UI Sans**: `TheinhardtReg` (loaded `.woff`) + `TheinhardtMed` (fetched, unloaded on `/`).
  - Hero `p`: **`20px`** (`line-height: 32px`, `rgba(255,255,255,0.5)`) on desktop → **`17px`** (`line-height: 27.2px`) on mobile.
  - Buttons / Next links use legacy `font-size: 0px` (`u-vacuum` hack) wrapping inner text spans.
- **Asset Delivery Gap (`VERIFIED`)**: All 4 site fonts serve `.woff` only (no `.woff2`), lack `font-display`, and return `Cache-Control` **`TTL: 0s`**.

### Colour Palette (`VERIFIED` `build.css`, `19` unique colors, `0` CSS custom properties)
- **Primary Dark Void**: `#080d19` (Level 2 WebGL engineering space)
- **Brand Crimson Accent**: `#e62541` (hover `#ff395a`) — `PLAY VIDEO` arc, product links, cutaway cap edges, brake heat glow, globe pins
- **Light Preloader Surface**: `#f4f4f4` (with `#ededed` track SVG — ~1.05:1 contrast)
- **Ink & Neutrals**: `#ffffff`, `rgba(255,255,255,0.5)` (low-contrast hero body text), `#b2b2b2`, `#747474`, `#525252`, `#181818`, `#131313`, `#000000`

### Grid, Spacing & Responsive Adaptation (`OBSERVED` + `VERIFIED`)
- **Level 1**: Asymmetric bottom-third editorial lockup (`HOW IT WORKS / <CHAPTER>`, `PLAY VIDEO`, `PREV` / `INSIDE THE ...` / `NEXT`), leaving upper 60% clear for full-bleed photography (though **no top/bottom protective gradient scrims** are applied!).
- **Level 2**: Consistent 2-zone blueprint layout — left-aligned text stack (`eyebrow`, `h3`, 2-line desc, `PLAY VIDEO`, `LEARN ABOUT > CITRIX ...`), centered 3D focal artifact (`f1-redbull-light.3ds` / `differential.3ds` / X-ray car / Earth), right-edge vertical step counter (`01 / 03`) + arrow rail, and bottom-center caption row.
- **Mobile (`390×844`, `0px` horizontal overflow)**: Drops `SOUND` button, shifts Level 2 `+` description into a drawer (`30×30px` close), keeps `<canvas>` capped at `1.0×` DPR (`390×844` despite `DPR 3` phone), and retains the horizontal menu rail clipped off both edges (`steps/375`).

### Imagery & 3D Assets (`VERIFIED`)
- **3D Models (`2.33 MB` transfer / `3.60 MB` decoded)**: `differential.3ds` (`1.18 MB` transfer / `1.72 MB` decoded) and `f1-redbull-light.3ds` (`1.10 MB` transfer / `1.79 MB` decoded).
- **Textures & Photography (`3.20 MB` across `50` files)**: `earth-normal.jpg` (`637.3 KB`), `earth.jpg` (`349.8 KB`), `scene-4/medium/bg-mesh-texture-default.webp` (`317.7 KB`), `scene-2/medium/main-mesh-texture-default.webp` (`230 KB`), `scene-1/medium/bg-mesh-texture-default.webp` (`229.6 KB`), plus oversized `logo-partners-dark.png` & `logo-partners.png` (`172 KB` each, `1831×650` rendered at `234×83` — `346 KB` wasted!).

---

## 5. Motion and Interaction

| Effect / Interaction | Trigger & Timing (`OBSERVED` / `VERIFIED`) | Purpose | What Would Be Lost Without It |
|---|---|---|---|
| **Red Bull Ring SVG Preloader (`skewY(-10deg)`)** | Cold load until all 6.03 MB assets finish eager preload (`1.45s cubic-bezier(.36,.68,.135,1.01) .2s`). | Branded waiting curtain while `.3ds` models, textures, and audio download. | **LCP would improve massively** if Level 2 assets loaded lazily instead of gating Hero behind the preloader (`5,606 ms` → potentially `<1.5s`). |
| **`SCROLL TO EXPLORE` & `...` Menu Hover Morphs** | Pointer hover on Hero arrow (`steps/72`) & top-right 3-dot trigger (`steps/79`). | Crisp, motorsport-inspired mechanical feedback showing precision micro-craft without loud buttons. | Basic underline/opacity hovers would work functionally, losing unmistakable bespoke agency polish. |
| **WebGL Directional Motion-Blur Menu** | Click `...` / `Space` (`steps/86`, `93`, `100`, mobile `steps/375`). | Transforms chapter navigation into a literal speed-pan shutter effect while dimming busy photography behind chapter labels. | Standard dark backdrop blur works and avoids clipping chapters `00`/`05` off-screen — though horizontal motion smear is a standout brand metaphor. |
| **Dual-Axis Chapter & Level 2 Camera Transitions** | `NEXT`/`PREV`, menu click, `INSIDE THE ...`, `ArrowRight`/`ArrowDown`/`ArrowUp` (**`60.0 FPS`**, `max 17.10 ms`!). | Creates spatial memory: each chapter has a *human photo face* (surface) and an *engineering X-ray interior* (depth). | Flattening into 11 stacked linear web sections loses the physical sensation of *"looking inside the machine"*. |
| **3D Cutaway Gear, Wireframe Telemetry & Globe Zoom** | Vertical step arrows `01`–`03` inside Level 2 (`steps/133`, `143`, `198`, `208`, `253`, `260`). | Turns abstract enterprise VDI claims (*"remote CAD"*, *"400GB telemetry"*, *"global access"*) into visual engineering proof. | Removing the 3D models reduces Citrix's story to standard B2B SaaS copy; these Level 2 artifacts are the core persuasion engine. |
| **YouTube Custom-Chrome Modal & `+` Info Scrim** | Click `PLAY VIDEO` (`Vgtj1TqGxG8`), `+` info icon, or hotspot bullseye; `Escape` closes. | Keeps video playback & detailed paragraphs out of the clean photographic frame until requested. | Without video modal, YouTube embeds would ruin the 3D composition; *(though empty button labels and unscrimmed hotspot text hurt clarity).* |
| **11-Stem HTML5 Ambient & SFX Audio** | Auto-attempted on load (throws 2× `NotAllowedError`!), toggled via desktop `SOUND` button. | Adds tactile cockpit clicks, transition whooshes, and track ambience. | Visual narrative stands fully intact muted (mobile hides `SOUND` altogether!). |

---

## 6. Copy

- **Voice (`OBSERVED`, `INFERRED` brand stance)**: Crisp, declarative motorsport-meets-enterprise engineering. Short active sentences grounded in concrete figures (`"over 100 sensors"`, `"over 100,000 individual components"`, `"400GB of data"`, `"30,000 design updates"`, `"just 5 months"`, `"since 2007"`).
- **Division of Labor Between Copy & Visuals (`OBSERVED`)**: Level 1 headlines stay 2–3 words (`ON RACE DAY`, `TRACKSIDE`, `BACK AT HQ`, `ALL SEASON`, `BEYOND THE PODIUM`), handing 80% of storytelling to real photography and 3D depth. Level 2 adds one concise headline, 1-sentence subtitle, and 1–2 sentence caption tied directly to a bespoke 3D model — zero bloated paragraphs.
- **Dated & Contradictory Copy Findings (`VERIFIED`)**:
  - Frozen in the **2017–2018 era**: references `"2018"`, `"first French Grand Prix in 10 years"`, and legacy Citrix brand names (`XenDesktop`, `Receiver`, `Netscaler`, `XenServer`).
  - **Direct numerical contradiction**: Chapter `05` Level 1 hotspot claims `"20 countries in a span of 9 months"`, while Level 2 Step `01` claims `"21 circuits in 2018"`. *(Factually 21 races were in 21 circuits across 20–21 countries — the discrepancy is unexplained in copy.)*

---

## 7. Build

- **Core Stack (`VERIFIED`)**: **Vue 2.4.2** + Vue Router, **Three.js r87** (`console.log: THREE.WebGLRenderer 87`, bundled in `build.js`), **GSAP TweenLite** (`window.TweenLite`), **YouTube Player API** (`window.YT`), native HTML5 `<audio>` (`11` elements; no Howler), ITCSS/BEM CSS architecture (`c-`, `o-`, `t-`, `u-`, `js-` in `build.css`, `9.8 KB` transfer / `64.6 KB` decoded, typo `will:opacity;`). Confirmed **no** React, Next, Nuxt, Lenis, Locomotive, ScrollTrigger, Pixi, or analytics trackers (`0` GA/dataLayer).
- **Network & Asset Totals (`VERIFIED`, cold reload)**: `89` resource entries (`87` first-party + `2` YouTube scripts; `0` failed HTTP `>=400` requests).
  - First-party transfer: **`6.03 MB`** (`6.01 MB` encoded / **`8.06 MB` decoded**).
  - Breakdown: Images/Textures **`3.20 MB`** (`50`), 3D Models **`2.33 MB` transfer / `3.60 MB` decoded** (`2`), JS **`274.6 KB` / `1.10 MB` decoded** (`build.js`), Fonts **`249.1 KB`** (`4` `.woff`), JSON **`157.4 KB`** (`7`), Audio **`93.6 KB`** (`11`, `206` ranges), SVG **`13.0 KB`** (`11`), CSS **`9.8 KB`** (`build.css`).
  - Caching waste: **`3.4 MB`** flagged — Fonts **`TTL: 0s`**, JS/CSS/3D/textures **`TTL: 900s`**, audio **`TTL: 3600s`**.
- **Console Errors (`VERIFIED`, site only)**: `2×` `Uncaught (in promise) NotAllowedError: play() failed because the user didn't interact with the document first.` (ambient audio autoplay attempted before gesture).
- **Security & SEO Hygiene (`VERIFIED`)**: All `7` `target="_blank"` links omit `rel="noopener noreferrer"` (`1` uses insecure `http://www.redbullracing.com/`); `og:image` (`share/twitter.png`) and `twitter:image:src` (`share/facebook.png`) are **swapped**; `theme-color: #ffffff` clashes with dark Level 2; `canonical: null`; `robots.txt` malformed (`37` errors); `18` `javascript:void(0)` anchor links.

---

## 8. Weaknesses

### Visual Contrast & Layout Collisions (`OBSERVED`)
1. **Header Disappears on Bright Skies (`steps/22`, `107`, `191`, `232`, `246`)**: Pure white `CITRIX`, `SOUND`, and `...` sit over blown-out pale skies with **zero top scrim** — worst on `/trackside` (`steps/191`) where all three header items practically vanish.
2. **Severe Logo/Text Overlaps on Photography (`steps/218`, `232`, `367`)**:
   - `/back-at-hq`: `BACK AT HQ` hits sleeve `CITRIX`, `PLAY VIDEO` hits `AT&T`, `PREV` hits `Red Bull`, `INSIDE AT&T OPERATIONS ROOM` crosses `ASTON MARTIN`.
   - `/all-season`: `CITRIX` touches engineer's headset, `SOUND` crosses engineer's forehead, `INSIDE THE FACTORY` overlaps nose-cone logos.
   - Mobile `/`: Hero headline cuts across bright yellow/red car airbox with zero scrim (`steps/367`).
3. **WebGL Label Collisions in Level 2 (`steps/133`, `225`, mobile `26BToX`)**: `/on-race-day` L2 `EFFICIENT DATA` crowds straight into `FRONT WING / DOWNFORCE`; `/back-at-hq` L2 `DECISION-MAKING` clips `CHECK BRAKE TEMPERATURE`; mobile `FRONT WING / DOWNFORCE` clips right edge (`E`).
4. **Weak Scrims & Low-Contrast Body Text (`steps/22`, `124`, `117`, `345`)**: Hero body uses `rgba(255,255,255,0.5)` on dark slate; `100 sensors` hotspot floats bare over yellow/grey car & asphalt; `+` overlay drops `+` leaving an ambiguous empty ring `○` (no `×`); preloader Red Bull Ring outline (`#ededed` on `#f4f4f4`, ~1.05:1) is nearly invisible and PNG badge shows a baked rectangular drop-shadow edge.

### Accessibility — WCAG 2.2 AA, Keyboard & Reduced Motion (`VERIFIED` + `OBSERVED`)
1. **Zero `<h1>`, Zero ARIA, Zero Skip Link, `37/37` `<img>` Missing `alt` (`VERIFIED`)**: `0` `<h1>`, `0` ARIA attributes, `0` skip links, `37` images missing `alt` and `loading`, and `user-scalable=no` blocking pinch-zoom. Lighthouse **Accessibility: 83**, **SEO: 50**, **Agentic Browsing: 0**.
2. **Triple-Duplicated Split-Text DOM (`VERIFIED`)**: Headings/paragraphs duplicate every word 3× across nested mask layers without `aria-hidden="true"`, causing screen readers to announce headings/copy three times.
3. **Broken Focus Indicators & Inverted Tab Order (`VERIFIED`)**: `<main>` precedes `<header>` in DOM, so `Tab` hits partner logos → `NEXT` before top nav; `.t-btn`/`.t-link` set `outline: none` with zero `:focus-visible` replacement; `INSIDE THE ...` is a non-focusable `<div>`; open menu leaves background links active (`no inert/focus trap`); custom YouTube controls (`13×20px`, `18×13px`, `15×15px`) lack accessible names.
4. **Zero `prefers-reduced-motion` Support (`VERIFIED`)**: `0` CSS media rules, `0` JS checks; `146` CSS animations + continuous ~60 FPS WebGL loop keep running unchanged. *(All 6 chapters remain `opacity: 1, visibility: visible`, so content is never stuck hidden.)*
5. **Tiny Interactive Targets (`VERIFIED`)**: `.c-header__btn-menu` (`...`) is **`28×6 px`** on both desktop and mobile; mobile `+` info and close buttons are **`30×30 px`**, up/down arrows **`30×50 px`**.

### Mobile UX & Navigation (`OBSERVED` / `VERIFIED`)
- **Clipped Horizontal Menu on `390px` (`steps/375`)**: Chapters `00 HOME` sits flush at `x = 0px`, `02 TRA...` clips right, and `03–05` disappear offscreen with zero scroll indicator (same desktop pan-clipping occurs at `1440px` when hovering top-right `CLOSE MENU`, `steps/93`!).
- **Missing `SOUND` Control on Mobile & Sticky Class Bug (`VERIFIED`)**: `SOUND` is removed on mobile; `document.body` retains `is-last-step` even after returning from `/beyond-the-podium` to `/`.

### Performance (`VERIFIED`)
- **Cold `LCP = 5,606 ms` (`97.4%` Element Render Delay)**: `TTFB` is `148 ms`, `FCP` is `640 ms`, yet eager preloading of `6.03 MB` (including Level 2 `.3ds` CAD models & Earth globe!) pushes `LCP` to `5.6 s` and `max critical path latency` to `6,175 ms`.
- **No Caching (`3.4 MB` Wasted) & Oversized PNG Logos (`346 KB` Wasted)**: Fonts at `TTL: 0s`, assets at `900s`, `.woff` only, and `logo-partners*.png` served `7.8×` wider than rendered (`1831×650` → `234×83`).
- *(Standout bright spot: once loaded, runtime smoothness is exemplary — **`60.0 FPS`**, `16.66 ms` avg, `17.10 ms` max, `0` frames `>20 ms`, `CLS = 0.00`, trace `INP = 59–89 ms`!)*

### Spectacle That Hurts (`OBSERVED` / `VERIFIED` / `INFERRED`)
- **Eagerly Preloading All 5 Level 2 3D Dioramas Before Showing Hero**: Forcing every visitor to download `differential.3ds`, `f1-redbull-light.3ds`, and `earth-normal.jpg` (`3.3 MB` alone) before seeing Chapter `00` creates a `5.6 s` LCP wall for content most users won't enter until 15–30 seconds later.
- **Unscrimmed Full-Bleed Action Photography & Horizontal-Scroll Menu**: Letting pure white typography collide raw with sky highlights and sponsor jerseys prioritizes gallery purity over legibility; keeping a desktop horizontal marquee menu on `390px` mobile hides half the chapters.

---

## 9. Reusable Principles vs. Signature Elements

### Reusable Principles (Transferable Craft Rules)
1. **Use Two Axes When Story Needs Both Emotion & Technical Depth** (`OBSERVED` / `INFERRED`): Separate *why it matters* (human photography / horizontal chapters) from *how it works* (dark blueprint / vertical deep dive) so technical buyers get CAD-level proof without drowning narrative momentum.
2. **Always Protect Overlay Typography Over Photography** (`OBSERVED`): Never float pure white logos, headers, or hotspot text raw on sunlit photos — apply subtle edge gradient scrims and solid/translucent hotspot plates, and check sponsor-logo collision zones on every hero crop and mobile aspect ratio.
3. **Never Eager-Preload Secondary 3D Scenes Before Hero** (`VERIFIED`): Load Chapter `00` immediately and stream Level 2 `.3ds`/`.glb` assets asynchronously in the background; lazy-loading preserves `60 FPS` elegance *without* a `5.6 s` LCP penalty.
4. **Adapt Horizontal Desktop Navigation Into Full Vertical Lists on Mobile** (`OBSERVED`): A sweeping horizontal rail works playfully on wide monitors (when all items fit without cursor-panning!), but `390px` phones need a clean vertical chapter stack where every destination is immediately visible.
5. **Pair Split-Text Visual Effects With Clean Accessibility Markup** (`VERIFIED`): Mark decorative character/word mask clones `aria-hidden="true"`, keep `<header>` before `<main>`, maintain visible `:focus-visible` rings, convert CTA `<div>`s to `<button>`s, and ensure touch targets hit `>= 44×44 px`.
6. **Respect Gesture-Gated Audio & `prefers-reduced-motion`** (`VERIFIED`): Never invoke `<audio>.play()` before user interaction (`NotAllowedError`), and swap camera swoops / blur shaders for crisp crossfades under reduced motion.
7. **Audit Social Meta, External Link Hygiene & Data Consistency** (`VERIFIED`): Verify `og:image`/`twitter:image`, `rel="noopener noreferrer"`, HTTPS links, `robots.txt`, `Cache-Control: immutable`, and cross-section stats (`20` vs `21`).

### Signature Elements (Belonging Exclusively to Red Bull Racing + Citrix — Do Not Copy)
- The **horizontal Race Day → Trackside → HQ → Factory → Podium matrix** paired with **vertical dark blueprint F1 CAD reveals**.
- The **Red Bull Ring circuit SVG tracer preloader** (`skewY(-10deg)` exit wipe).
- The **directional WebGL horizontal motion-blur smear behind the chapter rail**.
- The **machined matcap cutaway differential gear with crimson sliced edges**, **wireframe cobalt RB car with glowing red brake ducts**, **cyan X-ray chassis**, and **spiked particle Earth globe** for F1 circuits.
- The **`SCROLL TO EXPLORE` retracting arrow** and **3-dot-to-ring `OPEN MENU` morph**.
