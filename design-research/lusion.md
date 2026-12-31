# Reference Study 08 — Lusion (`https://lusion.co/`)

- **URL studied**: `https://lusion.co/` (HTTP `200`, Netlify Edge, `0` redirects; plus SPA subpages `/projects/oryzo_ai`, `/projects`, `/about`)
- **Document title**: `"Lusion - Award Winning 3D and Interactive Web Studio"`
- **Viewports inspected**: Desktop `1440×900` (`DPR 1`, virtualized `#page-container` height `51,554 px`, max scroll `y = 50,654 px`), Mobile `390×844` (`DPR 2` touch emulation, WebGL canvas capped at `1.5×` = `585×1266`), plus `Slow 4G` preloader capture, keyboard traversal, and `prefers-reduced-motion: reduce`
- **Evidence legend**:
  - `OBSERVED` — Directly seen in rendered desktop/mobile screenshots, interactive states, or console output
  - `VERIFIED` — Confirmed in DOM, `getComputedStyle`, `document.fonts`, `performance` / DevTools trace, bundle scan (`hoisted.CUO_IjfL.js`), network headers, or real keyboard events
  - `INFERRED` — Design/intent interpretation grounded in stated evidence
  - `could not inspect` — Explicitly omitted where tooling or unminified source visibility was unavailable

---

## 1. Intent

- **Primary Audience (`INFERRED` from copy, services, and project roster)**: Ambitious consumer/tech brands, creative directors, agency partners, and product teams seeking bespoke **3D visual storytelling, interactive WebGL worlds, campaign launches, and AR experiences** (`Meta`, `Porsche`, `Devin AI`, `Soda Experience`, `Atlas Motion`).
- **Desired Emotional Shift (`INFERRED` from the 51,554 px journey)**: Move visitors from cool admiration for disciplined studio polish (crisp off-white Hero + Portfolio grid) into **pure kinetic awe and creative playground wonder** (39,855 px astronaut voyage breaking straight out of a cracked desktop monitor into spinning pop-art stickers), proving Lusion literally *breaks the frame of ordinary web pages*.
- **Primary Desired Action (`OBSERVED` / `VERIFIED`)**: Start a project conversation (`LET'S TALK` / `hello@lusion.co` / `business@lusion.co`), watch the studio showreel (`PLAY REEL`), browse the 19-project portfolio (`/projects`), or subscribe to the newsletter.
- **What Could Not Be Inspected**: Creator brief/rationale (`could not inspect` — inferred from copy and site choreography), field INP/CrUX data, unminified JS/GLSL shaders inside `hoisted.CUO_IjfL.js`, individual `lusion.dev` file byte sizes beyond `cross.buf` + aggregate `8.8 MB` trace figure (`Timing-Allow-Origin` missing), mobile preloader frame, Row 5 desktop screenshot (`Spaace` & `DDD 2024`, DOM-verified only), and physical OS `mailto:` prompt handling.

---

## 2. Story Map

Native scroll is disabled (`overflow: hidden; scrollHeight: 900 px`). Wheel and arrow keys translate `#page-container` (`51,554 px` total!) inside a fixed `#ui` shell backed by a persistent WebGL2 canvas.

| # | Beat | Message | On Screen | What Moves | Emotion | How It Leads Into the Next Beat |
|---|---|---|---|---|---|---|
| **00** | **Rolling Counter Preloader** (`#preloader`, Slow 4G) | Raw studio precision powering up. | `OBSERVED`: Pure `#000000` canvas, centered thick white horizontal bar (~86% filled), oversized bottom-left rolling counter (`LusionMono`) flipping `086` → `087`. | Vertical digit columns roll into `100` while `~8.8 MB` initial `lusion.dev` + first-party assets stream; hides once `html.is-ready` is set. | Focused industrial anticipation. | Reveals the crisp off-white Hero canvas with a fresh physics layout of 3D crosses. |
| **01** | **Hero** (`#home-hero`, `y = 0–900 px`) | *3D visual storytelling and interactive web experiences that help brands stand out.* | `OBSERVED`: `#f0f1fa` off-white frame, `LUSION` wordmark top-left, 3-line Aeonik `H1` centered, right pill cluster (waveform sound button, dark slate `LET'S TALK •`, light `MENU ••`), rounded dark `#0f1014` hero window packed with matte-white, cobalt-blue, and glossy-black 3D cross/jack sculptures; bottom `+  +  SCROLL TO EXPLORE  +  +` datum bar. | `OBSERVED`: Fresh randomized physics cluster per reload; responds subtly to pointer; scrolls up cleanly as the cobalt ribbon rises below. *(Header `LUSION` turns hard to read as the dark hero frame slides underneath, `steps/96`.)* | Bold, playful, razor-sharp technical authority. | Cobalt 3D spline loops upward straight out of the Hero margin into `Bold Ideas, Brought to Life`. |
| **02** | **Studio Reel Intro & `PLAY REEL`** (`#home-reel`, `y = 900–3,432 px`) | *Bold Ideas, Brought to Life* — design, motion, 3D, and dev fused seamlessly. | `OBSERVED`: Giant `144px` `H4` headline + sweeping royal cobalt-blue 3D spline ribbon (`line_reel.buf`), right body copy + `• OUR APPROACH` pill; transitions down into a saturated red rounded-rect frame displaying 3 `Soda Experience` AR phone feeds flanking giant white `PLAY  ▶  REEL` (`steps/127`). *(Embedded Vimeo reel is titled `"Lusion Reel 2023"` on a `©2026` site!)* | `OBSERVED`: 3D ribbon snakes dynamically behind text and card; clicking play opens fullscreen `#video-overlay` with custom circular `✕` cursor (`steps/300`) and minimal `PLAY / bar / MUTE` controls. | High-energy confidence & tactile craft. | Red `PLAY REEL` frame exits above `+ + + + +` datum crosses into disciplined portfolio proof. |
| **03** | **Featured Work** (`#home-featured`, `y = 3,432–7,336 px`) | *12 selected immersive digital experiences* across AI, auto, Web3, gaming, and AR. | `OBSERVED`: Huge `Featured Work` (`115.2px`) + uppercase monospace tagline. 2-column grid (1-col mobile) of rounded cards (`Oryzo AI`, `Atlas Motion`, `Devin AI`, `Of The Oak`, `Everswap`, `Porsche: Dream Machine`, `Synthetic Human`, `Meta: Spatial Fusion`, `Spaace`, `DDD 2024`, `Choo Choo World`, `Soda Experience`), each with monospace service tags & `43.2px` title, followed by `• SEE ALL PROJECTS`. | `OBSERVED`: Depth-parallax WebGL shader imagery reacts to pointer hover; arrow `→` slides in and nudges card title `+43.2 px` right (`steps/331`). *(Un-hidden scramble glitch briefly left `"WEB ^M{J?"` / `"CONCEK*2Z8"` on offscreen cards!)* | Range & mastery — proving commercial delivery across styles. | Drops into `#home-goal` where the site shifts from portfolio *showcase* into experimental *manifesto*. |
| **04** | **Immersive Manifesto & Tablet Portal** (`#home-goal` start, `y = 7,336–~8,500 px`) | *Where Creative Ideas Become Immersive Experiences* — we don't chase trends; we build journeys people remember. | `OBSERVED`: Aqua-cyan 3D spline ribbon (`line_goal.buf`) looping behind display headline and 2-paragraph copy beside a black-bezel tablet framing a 3D astronaut floating above Earth's glowing horizon (`steps/155`, `162`). | `OBSERVED`: Ribbon winds between paragraphs; scrolling dives straight **into** the tablet screen. *(Black `LUSION` collides straight over `"Experiences"`, `steps/162`.)* | Wonder & curiosity (*"step into the screen"*). | Diving through the tablet bezel launches a massive `39,855 px` virtual space/tunnel voyage. |
| **05** | **Astronaut Vortex & Cobalt Sticker Corridor** (`#home-goal`, `y = ~8,500–~44,000 px`) | *Step into a new world and let your imagination run wild* (DOM trigger at `y=8043`). | `OBSERVED`: Metallic wireframe/greeble sci-fi vortex (`grid_structure_hd.buf`) glowing with cyan/magenta emissive nodes and prism flare around an upside-down tumbling astronaut (`pEGdFK`), transitioning into a high-speed cobalt-blue architectural corridor stamped with white circular decals (`steps/195`). Mobile keeps the full blooming vortex (`steps/492`). | `OBSERVED`: Heavily damped virtual scroll (`deltaY: 2000 → ~324px`) propels camera through 3D tunnels with motion blur and bloom. *(On `y=40581`, `is-white-bg` turned `LUSION` black over dark cobalt; on mobile `y=15979`, bloom blew out white `LUSION` completely.)* | Sensory rush, dreamlike vertigo, pure experimental 3D theater. | The corridor accelerates directly into the back glass of a **desktop computer monitor**. |
| **06** | **Glass-Shattering Monitor Exit** (`#home-goal` climax, `~44,000–47,191 px`) | Literally breaking through the browser screen / frame. | `OBSERVED`: Cobalt sticker corridor suddenly framed inside a black-bezeled monitor (`desktop.png`) against `#000000`; astronaut pounds cracked glass (`steps/170`) before **iridescent cyan/magenta/blue shards explode outward past the monitor bezel** (`steps/209`). | `OBSERVED`: Scroll-scrubbed broken-glass physics simulation (`broken_glass.buf` + `broken_glass_animation.buf`) launches shards into deep navy space. | Cathartic climax — unforgettable brand metaphor for breaking web conventions. | Shards clear into dark space populated by spinning pop-art chaos. |
| **07** | **Playful Pop-Art Climax** (`#end-section`, `y = 47,191–50,341 px`) | *Is Your Big Idea Ready to Go Wild? Let's work together!* | `OBSERVED`: Black space orbiting spinning 3D diamonds (`diamond.buf`) and pop-art stickers (pink mushroom, red lips, banana, 3D glasses, pill, lollipop, heart, purple smiley, tongue, 8-ball) around the central astronaut wearing an **LED smiley face inside the visor**. Centered white `"Let's work together!"` + bottom pill `"↓ CONTINUE TO SCROLL ↓"`. | `OBSERVED`: Stickers & diamonds drift gently in parallax depth. *(Contrast flaw: white headline crosses bright stickers and the astronaut's white chest!)* | Joyful irreverence, approachable invitation after high-tech spectacle. | Clean white transition strips away space into stark Swiss footer minimalism. |
| **08** | **Footer & Endless `ABOUT US` Next-Page Bridge** (`y = 50,341–51,554 px`) | Direct contact, newsletter, R&D labs, and seamless scroll-to-next-page navigation. | `OBSERVED`: Pure `#ffffff` 3-col layout: Bristol address (`Suite 2 / 9 Marsh Street`), socials (`Twitter / X`, `Instagram`, `Linkedin`), `General enquires` (`hello@lusion.co`), `New business` (`business@lusion.co`), `Subscribe to our newsletter`, `©2026 LUSION Creative Studio`, `R&D: labs.lusion.co`, black `↑` button. Below: `#0d0e11` band `KEEP SCROLLING TO LEARN MORE` / giant `ABOUT US` / `NEXT PAGE ──→`. | Scroll progress bar fills toward `/about` transition when continuing downward. | Crisp, grounded commercial professionalism returning right after wild spectacle. | Loops onward into `/about` (obsidian particle sculpture) or any `/projects/*` themed case study. |
| **Sub** | **Case Study & About Subpages** (`/projects/oryzo_ai`, `/projects`, `/about`) | Deep bespoke theming per project + studio manifesto. | `OBSERVED`: **`/projects/oryzo_ai`** swaps CSS vars to warm espresso `#1a1411`, cream `#ffedd7`, burnt-orange `#dc5000` (`LUSION` recolors orange!), center `← BACK` pill, sticky brief left + gallery right (`steps/345`). **`/projects`**: `PROJECTS 19 ↘` index. **`/about`**: Obsidian void with morphing monochrome particle sculpture behind giant white `LUSION` (`steps/370`). | Instant client-side SPA crossfades *(note >1.2 s title/heading lag entering `/about`)*. | Total art-direction ownership per client world. | Seamless studio browsing via `← BACK` or floating 3-card menu (`steps/241`). |

---

## 3. Continuity

Five structural decisions keep a `51,554 px` experimental journey from dissolving into random demos:

1. **The Floating UI Shell + Datum Crosshair Grid (`OBSERVED`)**: Across `#f0f1fa` off-white, cobalt tunnels, shattered glass, and obsidian space, the exact same `LUSION` wordmark, pill cluster (`sound`, `LET'S TALK •`, `MENU ••`), rounded `20px` media frames, and horizontal row of `+  +  +  +  +` registration crosshairs anchor the eye to a single studio grid.
2. **Color as Spatial Chaptering (`VERIFIED` + `OBSERVED`)**: Neutral `#f0f1fa` frames business clarity; **Cobalt `#1a2ffb`** acts as Lusion's kinetic signature (hero crosses, reel ribbon, corridor walls, mobile full-screen menu, hover states); **Aqua Cyan** introduces Manifesto; **Saturated Red** marks the Reel; **Pure Black** frames the shatter climax and `/about`; and **per-project tokens** completely re-skin case studies (`Oryzo AI` `#1a1411` + `#dc5000`).
3. **The Continuous 3D Spline Thread (`OBSERVED`)**: Thick glossy tubes (`line_reel.buf`, `line_goal.buf`) snake through negative space behind headlines and media cards, physically pulling the eye downward from Hero → Reel → Manifesto → Tablet.
4. **The Astronaut Protagonist (`OBSERVED`)**: One recurring character guides the entire second half — first visible inside the tablet screen above Earth, then tumbling through the wireframe vortex, racing down the cobalt sticker tunnel, smashing through the desktop monitor glass, and finally smiling (`LED visor`) behind `"Let's work together!"`.
5. **Tactile Sound & Micro-Feedback (`OBSERVED` / `VERIFIED`)**: `16` Web Audio API `.ogg` cues (`focus_*.ogg`, `hover_*.ogg`, etc.) tie hover/scroll states directly to a live waveform sound toggle inside the header pill.

---

## 4. Visual System

### Typography (`VERIFIED` via `document.fonts` & `getComputedStyle`)
All 6 webfonts load from `lusion.co/assets/fonts/` (`190.8 KB` total) with **`font-display: block`** (flagged for **`915 ms` est. FCP savings**!).
- **Primary Display & Body Sans**: `Aeonik` (`400`, `400i`, `500`):
  - `#home-reel-title` (`H4`, *skips H2/H3!*): **`144px`** (`144px` lh, `-2.88px` ls) on `1440px` → `78.08px` on `390px`
  - `#home-featured-title` (`H4`): **`115.2px`** (`103.68px` lh, `-2.304px` ls) → `58.56px` on `390px`
  - Project Card titles: `43.2px` → `25.38px` mobile
  - Hero `H1` (`We create 3D visual storytelling...`): **`36px`** (`39.6px` lh) → `23.42px` mobile
  - Reel Paragraph (*marked as `H2`!*): `21.6px` (`30.24px` lh) → `16px` mobile
- **Monospace Metadata**: `IBMPlexMono` (`400`, `500`) — eyebrows, service tags, datum captions (`SCROLL TO EXPLORE`).
- **Preloader Display Mono**: `LusionMono` (`400`, `1.9 KB`) — rolling percentage digits (`086`→`087`).

### Colour Palette (`VERIFIED` `:root` tokens)
- **Neutrals**: `--color-off-white: #f0f1fa` (canvas), `--color-white: #fff`, `--color-dark-white: #e4e6ef` (menu pill), `--color-black: #000000`, `--color-grey-blue: #2b2e3a` (`LET'S TALK` default)
- **Signature Accents**: `--color-blue: #1a2ffb` (primary Lusion electric cobalt), `--color-dark-blue: #071bdf`, `--color-green: #c1ff00`, `--color-red: #ff4c41`, `--color-purple: #8832f7`, `--color-error: #e90000`
- **Dynamic Case-Study Tokens (`VERIFIED` on `/projects/oryzo_ai`)**: `--project-details-bg: #1a1411`, `--project-details-text: #ffedd7`, `--project-details-highlight: #dc5000`.

### Grid, Radius & Responsive Rules (`VERIFIED` + `OBSERVED`)
- `--grid-gap: 2vw`, `12-column` fluid formula, `--global-border-radius: 20px`, `--base-padding-x: max(5vw, 40px)`, `--base-padding-y: clamp(30px, 4vw, 50px)`.
- **Mobile (`390×844`, `0px` horizontal overflow)**: Header keeps only `LUSION` (`96×22px`) + circular `45×45px` `••` menu button opening a full-screen electric cobalt `#1a2ffb` overlay (`steps/465`, swapping newsletter for `LET'S TALK` card). Dedicated portrait reel **`textures/reel/mobile.mp4`** loads, and canvas DPR caps intelligently at **`1.5×`** (`585×1266` for `DPR 2` phone), **yet the full 3D tunnel & bloom still run un-simplified** (`steps/492`).

### Imagery & 3D Asset Pipeline (`VERIFIED`)
- **Zero DOM `<img>` or `<video>` tags (`0` each!)** — every visual, project thumbnail, and reel plays inside **Three.js r158 WebGL2** (`#canvas`, `antialias: false` + custom **SMAA** post-processing `smaa-search.png`/`smaa-area.png`).
- **Custom Binary `.buf` Meshes (`29` references)**: `cross.buf` (`282.7 KB`), `line_reel.buf`, `line_goal.buf`, `astronaut_*.buf`, `grid_structure_hd.buf`, `earth_card.buf`, `diamond.buf`, `broken_glass*.buf`, plus **`matcap.exr` (`EXRLoader`)** and blue noise (`LDR_RGB1_0.png`) — zero glTF/Draco/KTX2/WASM overhead.

---

## 5. Motion and Interaction

| Effect / Interaction | Trigger & Timing (`OBSERVED` / `VERIFIED`) | Purpose | What Would Be Lost Without It |
|---|---|---|---|
| **Rolling Counter Preloader (`000`–`100`)** | Initial load (`Slow 4G` captured `086`→`087`). | Masks `8.8 MB` `lusion.dev` + JS boot with crisp typographic anticipation. | Blank canvas flash during shader/mesh fetch. |
| **Randomized Hero 3D Cross Cluster** | Reload (3 distinct physics layouts observed across captures). | Proves real-time WebGL generation immediately — never a baked MP4 loop! | Static render loses tactile living-sculpture proof. |
| **3D Ribbon Threads & Depth-Parallax Cards** | Continuous virtual scroll (`line_reel.buf`, `line_goal.buf`) + hover (`+43.2px` title slide + `→`). | Directs eye down the page seamlessly and adds physical weight to every portfolio card. | Flat 2D grid still functions, losing Lusion's signature sculptural depth. |
| **39,855 px Astronaut Tunnel → Monitor Glass Shatter** | Heavily damped virtual scroll (`deltaY: 2000 → ~324px`). | Delivers Lusion's thesis visually (*breaking the frame of ordinary web experiences*). | Removing this reduces the site to an exceptionally nice studio portfolio — losing its **defining cultural signature**. *(Could be ~40% shorter without losing emotional punch!)* |
| **Fullscreen Vimeo Reel Overlay + Custom `✕` Cursor** | Click `PLAY REEL` (`player.vimeo.com/video/761102167`). | Keeps reel controls ultra-minimal and cinematic. | Needs keyboard `Escape` + semantic close `<button>` (currently missing!). |
| **Per-Project Theme Morph & `/about` Particle Void** | SPA route navigation (`/projects/oryzo_ai`, `/about`). | Makes every case study feel like stepping into the client's world. | Generic uniform dark gallery feels less bespoke *(just ensure `is-white-bg` resets & title updates immediately!)*. |
| **16-Stem Web Audio (`hover`/`focus`)** | Header waveform toggle (`Sound`). | Tactile micro-feedback mirroring the 3D glass/elasticity. | Mute state works cleanly; just needs an `aria-label`! |

---

## 6. Copy

- **Voice (`OBSERVED`, `INFERRED` brand stance)**: Confident, direct, creatively ambitious without enterprise bloat (*"We do not chase trends or produce work that looks like everyone else."*, *"Is Your Big Idea Ready to Go Wild?"*, *"Made for mugs. Built for tables."* on the satirical `Oryzo AI` coaster project).
- **Copy–Visual Labor Split (`OBSERVED`)**: Minimal prose blocks (`1–2` tight sentences per beat) hand 85% of the persuasion burden to 3D choreography, case-study craft, and the shattering monitor metaphor.
- **Minor Copy / Freshness Bugs (`VERIFIED`)**:
  - `"General enquires"` typo (missing `i` → `enquiries`).
  - `"Linkedin"` (lowercase `i`), `"self initiated"` / `"AI era"` (missing hyphens), `"Github"` vs `"GitHub"` inconsistency on `/projects/oryzo_ai`.
  - Embedded Vimeo reel is titled **`"Lusion Reel 2023"`** on a **`©2026`** homepage.

---

## 7. Build

- **Core Stack (`VERIFIED`)**: **Astro** static build (`/_astro/about.CNa9RfUh.css`, `/_astro/hoisted.CUO_IjfL.js`) hosted on **Netlify**, **Three.js r158** (`window.__THREE__ === "158"`) on **WebGL 2.0** (`antialias: false` + custom **SMAA** post-processing), custom binary **`.buf`** meshes (`29` refs), **EXRLoader** (`matcap.exr`), **Web Audio API** (`16` `.ogg` files), **Vimeo Player** embed, **GA4** (`G-W2XC5XK9QJ`). Confirmed **NO** GSAP, ScrollTrigger, Lenis, Locomotive, React, Vue, Pixi, OGL, Regl, Draco, KTX2, glTF, WASM, or Web Workers.
- **Network Payload (`VERIFIED`, cold desktop trace)**: **`lusion.dev` CDN: `8.8 MB`** (`0` `Timing-Allow-Origin`!), first-party `lusion.co`: `513 KB` (`hoisted.CUO_IjfL.js` `305.3 KB` transfer / **`1.22 MB` decoded**, `about.CNa9RfUh.css` `14.4 KB` / `90.4 KB`, `6` fonts `190.8 KB`), `GTM`: `185.5 kB`, `0` failed `4xx/5xx` requests.
- **Hygiene Issues (`VERIFIED`)**: **`cross.buf` served with `cache-control: public, max-age=0, must-revalidate`**; double slashes in `https://lusion.dev/assets/textures//tunnels/tablet.png` & `desktop.png`; `4` duplicate DOM `id`s (`icon32`, `icon64`, `home-reel-video-container-crosses`, `end-bottom-text`); `0` `<link rel="preconnect">`.
- **Console Errors (`VERIFIED`)**: `Uncaught (in promise) AbortError: The play() request was interrupted by a call to pause()` on fast scrolling over video textures; DevTools `Session History Item Has Been Marked Skippable`; Vimeo Cloudflare `StorageType.persistent` deprecation.

---

## 8. Weaknesses

### Accessibility — Severe Keyboard & Screen-Reader Breakdown (`VERIFIED`)
1. **Global Focus Ring Suppression (`0` `:focus-visible` Rules)**: `:focus { outline: 0 }`, `button:focus { outline: 0 }`, `a { outline: 0 }`, newsletter inputs `outline: none` — keyboard users get zero visual focus indicator across the entire site.
2. **Zero Landmarks (`nav`/`main`/`section`/`footer`), Zero Skip Link, `user-scalable=no`**: Viewport locks pinch-zoom (`maximum-scale=1.0, user-scalable=no`); inverted/broken heading order (`H3` inside closed header menu first → `H1` → `H4` `144px` → full paragraph `H2` → `H4`); **`/about` has `0` `<h1>` tags**!
3. **Ghost Focus Stops & Double-Nested Controls**: `Tab 2` lands on **`0×0 px`** `#header-center-project-back-btn`; `LET'S TALK` nests `<a href="mailto:hello@lusion.co">` inside `<button>` (double tab stop, unnamed link!); **9 ghost focusable links** remain reachable inside the closed menu + **2** inside closed `#video-overlay`; **`Escape` closes neither the menu drawer nor the video overlay** (which lacks any semantic Close `<button>`!); sound toggle & newsletter arrow are unnamed.
4. **4× Duplicated Split-Text Letters & Frozen Mid-Scramble Gibberish**: No `aria-hidden="true"` on letter clones or scramble layers — screen readers announce **`OOOOrrrryyyyzzzzooooAAAAIIII`**, **`LLeett''ss wwoorrkkttooggeetthheerr!!`**, **`BRANDS BRANDS BRANDS WE WE WE`**, and mid-scramble gibberish (`"WEB ^M{J?"`, `"CONCEK*2Z8"`, `"WEB SZYHF"`).
5. **Zero `prefers-reduced-motion: reduce` Support**: `0` CSS rules and `0` JS checks; WebGL loop runs continuously at ~`44 FPS` even when reduced motion is enabled *(positive: all narrative sections still reach `opacity: 1, visibility: visible` when scrolled into view)*.

### Header Contrast & Collision Failures (`OBSERVED`)
- Because the fixed header has zero scrim/backdrop/blur and relies on broken/inconsistent class switching (`is-white-bg` staying active on dark cobalt & `/projects/oryzo_ai`!):
  - **Desktop**: `LUSION` collides straight over `"Brought to Life"` (`steps/113`), dark `Oryzo AI` desk (`120`), red `PLAY REEL` corner (`127`), `"Experiences"` (`162`), `"Where Creative Ideas"` (`444`), and turns **black over dark cobalt** at `y = 40,581` (`steps/195`). `"Let's work together!"` loses contrast across bright pop-art stickers & astronaut chest (`steps/216`).
  - **Mobile (`390px`)**: `LUSION` & `••` collide straight over scrolling body copy & blue ribbon (`steps/472`), **`LUSION` is completely obliterated by white/pink tunnel bloom** (`steps/492`), and collides over `"our newsletter"` (`steps/499`).

### Performance & Mobile Touch Polish (`VERIFIED`)
- **All 6 webfonts use `font-display: block`** (**`915 ms` est. FCP savings**); **`5,596 ms` max critical dependency chain** chaining `.buf` & `.ogg` downloads; `cross.buf` has `max-age=0`; `8` of `26` mobile footer targets sit `< 44×44 px` (**`#footer-newsletter-input-arrow` is `21×21 px`**, socials `172×20 px`, emails `24px` tall); `/about` title/heading transition lags `>1.2 s`.
- *(Bright spots: cold unthrottled **`LCP = 849 ms`**, **`CLS = 0.00`**, **`52.0 FPS`** active 3D scroll with `0` frames `>50 ms`, dedicated `mobile.mp4`, and `1.5×` mobile DPR cap!)*

### Spectacle That Hurts (`OBSERVED` / `VERIFIED` / `INFERRED`)
- **`39,855 px` Scroll-Damped Tunnel Marathon**: The glass-shattering monitor payoff is truly unforgettable, yet padding the preceding tunnel out to `~40,000 px` with heavy wheel damping forces repetitive scrolling on both desktop and mobile.
- **Unbacked Floating Logo + Live-Scramble Text Without `aria-hidden`**: Prioritizing pure naked typography over an uncluttered scrim or semantic aria masking creates avoidable legibility collisions and unreadable screen-reader output.

---

## 9. Reusable Principles vs. Signature Elements

### Reusable Principles (Transferable Craft Rules)
1. **Treat One Core Metaphor as the Entire Structural Payoff** (`OBSERVED` / `INFERRED`): Having a literal protagonist (the astronaut) travel from inside a screen → through tunnels → smashing *out* of a desktop monitor rewards the visitor for scrolling and expresses the brand's promise far better than 10 buzzword paragraphs.
2. **Re-Skin Case Studies Around Each Client's Visual World** (`OBSERVED` / `VERIFIED`): Swapping CSS custom properties (`--project-details-bg/text/highlight`) per case study makes a portfolio feel curated like a gallery of solo exhibitions rather than a repetitive template.
3. **Cap Mobile DPR & Serve Portrait Video Variants** (`VERIFIED`): Keeping mobile at `1.5×` DPR (`585×1266`) with a dedicated `mobile.mp4` portrait reel achieves `52+ FPS` elegance without wasting phone GPU cycles.
4. **Never Ship Decorative Text Clones or Scramble Shaders Without `aria-hidden="true"`** (`VERIFIED`): Wrap every visual split-letter/scramble animation in `aria-hidden="true"` beside one clean sr-only label, and pause scramble timers cleanly when cards exit viewport so gibberish never lingers.
5. **Fixed Transparent Headers Always Need Collision Protection** (`OBSERVED`): Pure `mix-blend-mode` or manual `is-white-bg` toggles routinely fail over photography, cobalt ribbons, and bright WebGL bloom — use a subtle adaptive scrim, pill container, or reliable luminance swap.
6. **Keep `font-display: swap`, Immutable Caching, and Visible Focus Rings** (`VERIFIED`): Even world-class 3D engineering leaves ~`915 ms` FCP on the table with `font-display: block` and shuts out keyboard users entirely with global `outline: 0`.

### Signature Elements (Belonging Exclusively to Lusion — Do Not Copy)
- The **randomized 3D hollow-end cross/jack physics cluster** inside the rounded `#0f1014` hero frame.
- The **glossy royal-cobalt (`#1a2ffb`) and cyan 3D spline ribbons** threading between headings and cards.
- The **39,855 px astronaut voyage through the greeble vortex and white-sticker cobalt corridor**, culminating in the **glass-shattering desktop monitor exit** and **LED-smiley visor astronaut surrounded by spinning diamonds and pop-art stickers**.
- The **datum `+  +  +  +  +` crosshair bar**, **white circular `✕` video cursor**, and **3-card electric-cobalt mobile menu stack**.
