# Reference Study 02 — Igloo Inc. (`https://www.igloo.inc/`)

- **URL studied**: `https://www.igloo.inc/` (SPA routes `/portfolio/pudgy-penguins` and `/portfolio/overpass`, plus interactive social carousel `LinkedIn`, `X / Twitter`, `Medium`)
- **Viewports inspected**: Desktop `1440×900` (`DPR 1`, virtual infinite-loop scroll), Mobile `390×844` (`DPR 3` touch emulation, canvas capped at `1.5×` DPR = `585×1266`), plus `prefers-reduced-motion: reduce` emulation and keyboard-only traversal
- **Evidence legend**:
  - `OBSERVED` — Directly seen in rendered desktop/mobile screenshots or visual transitions
  - `VERIFIED` — Confirmed in DOM, Shadow DOM, `getComputedStyle`, `document.fonts`, `performance` / DevTools trace, network log, or bundled JS runtime
  - `INFERRED` — Design/intent interpretation grounded in stated evidence
  - `could not inspect` — Explicitly omitted where tooling or source visibility did not permit direct inspection

---

## 1. Intent

- **Primary Audience (`INFERRED` from Manifesto, portfolio IP, and craft level)**: Web3/consumer-brand founders, entertainment IP partners, crypto-native investors, and creative technologists evaluating Igloo Inc. (parent company of Pudgy Penguins and OverpassIP) — alongside the broader digital design/Awwwards craft community (explicitly credited via console signature `🧊 by https://abeto.co`).
- **Desired Emotional Shift (`INFERRED` from visual progression and audio)**: Move the visitor out of skepticism toward noisy Web3 marketing into **monumental, chilled awe and frontier authority** — framing Igloo not as a fleeting crypto site, but as an atmospheric, frost-carved research outpost building *"the next generation of consumer brands at the intersection of Community, AI, and crypto."*
- **Primary Desired Action (`OBSERVED` / `INFERRED`)**: Scroll through the closed-loop 3D journey to absorb the manifesto, inspect Igloo's two flagship portfolio IP artifacts (`Pudgy Penguins`, `Overpass`) via immersive case-study dives, and exit/connect through the curated social pedestal (`LinkedIn`, `X / Twitter`, `Medium`).
- **What Could Not Be Inspected**: Creator creative brief (`could not inspect` — inferred from Manifesto, portfolio copy, and `abeto.co` attribution). Direct MCP coordinate pointer clicks inside the `<canvas>` could also not be executed (`could not inspect` — `mcp_chrome_devtools_click` accepts DOM snapshot `uid`s only and `<canvas>` sits inside a closed `ShadowRoot`), so case-study transitions were verified via SPA `popstate` + `Escape` and carousel switching via `ArrowLeft` / `ArrowRight`.

---

## 2. Story Map

`igloo.inc` disables native scrolling (`overflow: hidden; touch-action: none; scrollHeight: 900`) and runs a continuous, modulo-wrapped **infinite 3-scene virtual scroll loop** with auto-centering snap (`> 1.4s` idle).

| # | Beat | Message | On Screen | What Moves | Emotion | How It Leads Into the Next Beat |
|---|---|---|---|---|---|---|
| **00** | **ASCII Preloader** (`#loader`, Fast 3G cold load) | Raw terminal discipline booting a synthetic world. | `OBSERVED`: Full-bleed cool slate (`#A0A5B1`) canvas with centered white `17px` bold monospace `.ascii` string (`===+++===-` / `+==--==++=`) emitting soft glow. | `VERIFIED` / `OBSERVED`: CSS `@keyframes head` (`5s infinite`) cycles ASCII spinner while 95+ Draco/KTX2/OGG assets load and Three.js shaders compile. | Quiet, clinical anticipation. | `OBSERVED`: Fade/dissolve hands straight into a luminous architectural wireframe birth of the world. |
| **01** | **Wireframe Genesis** (Entry transition) | Everything here is precision-engineered geometry. | `OBSERVED`: Translucent white wireframe igloo dome and tunnel centered inside an isometric faceted mountain wireframe grid dotted with numeric coordinates (`41`, `47`, `54`, `32`, `29`, `38`). | `OBSERVED`: Wireframe fades and blooms into solid sculpted ice terrain while individual igloo blocks settle from an exploded orbit. | Awe, spatial scale, technical precision. | `OBSERVED`: Blocks snap inward with glowing core seams, anchoring the solid Mountain Igloo. |
| **02** | **Scene 0 — Mountain Igloo & Manifesto** | *Who Igloo is* — building next-gen brands at the intersection of Community, AI, and crypto. | `OBSERVED`: Weathered snow-and-ice igloo glowing faintly from within on a misty glacial ridge. Top-left: custom glowing `IGLOO` logotype + `// Copyright © 2026 / Igloo, Inc. / All Rights Reserved.` Top-right: `////// Manifesto` + 4-line mission. Bottom-left: `Scroll down to discover.` + `[speaker] Sound: Off/On`. | `OBSERVED`: Subtle snow flurries drift; hovering/moving pointer orbits camera subtly; scrolling begins exploding igloo blocks outward with wireframe triangulation lines linking nodes (`39`, `42`, `49`, `25`, `22`); `Scroll down to discover.` fades out past `25%` scroll. | Grounded authority, calm mystery, curiosity. | `OBSERVED`: Chromatic RGB smear streaks mountains and text diagonally across a rising white mist (`steps/125`), sweeping the world into a suspended glacial void. |
| **03** | **Scene 1 — Portfolio Cube 1: Pudgy Penguins** | *Proof 01* — consumer Web3 entertainment IP frozen as a museum specimen. | `OBSERVED`: Suspended, chipped, refractive glacial ice shard (`cube3.drc`) encasing a frosted 3D Pudgy Penguin (`pudgy.drc`). White thin leader lines call out `PORTFOLIO_CO_01 / PUDGY PENGUINS`, live `TEMP 35.60 / + 02.00`, and `D 01.02.2020 / CLICK TO EXPLORE` over a faint `+`-dotted mist backdrop with blurred numerals (`2024`, `22°`, `LOAD OFF / 2`). | `OBSERVED`: Ice specimen floats and tilts smoothly; `TEMP` telemetry ticks continuously; character strings scramble-decode on arrival; clicking plunges camera inward. | Tactile intrigue — inspecting an artifact suspended in cryogenic glass. | `OBSERVED`: Either diving inside (`/portfolio/pudgy-penguins`) OR scrolling onward lifts Cube 1 overhead to reveal Cube 2. |
| **04** | **Portfolio Case Study Interior** (`/portfolio/pudgy-penguins` & `/portfolio/overpass`) | *The business thesis* — how Igloo scales IP from collectibles to mainstream licensing & brand participation. | `OBSERVED`: Deep charcoal/obsidian frost backdrop (`#0e1217`-feel) showing the dark silhouette of the rotated artifact behind left-aligned crisp monospace `////// Summary` copy, `/// Discover` links (`[X] ↗`, `[IG] ↗`, `[LI] ↗`, `[TK] ↗`), `/// Visit` (`[website] ↗`), and top-right `[ Close ]` corner brackets. | `OBSERVED`: Entry blooms into dark void (`steps/275`) while monospace lines decode character-by-character (`steps/294`, mobile `mOicaS`); `Escape` or `[ Close ]` fires radial chromatic zoom back out to the bright cube (`steps/286`). | Editorial clarity, sudden quiet intimacy after bright icy glare. | `OBSERVED`: Closing returns seamlessly to the exact cube position in the scroll timeline so forward momentum resumes cleanly. |
| **05** | **Scene 1 — Portfolio Cube 2: Overpass** | *Proof 02* — NFT IP licensing infrastructure solving real ecosystem friction. | `OBSERVED`: Striated vertical ice monolith (`cube1.drc`) refracting the 3D Overpass `IP` cube logo (`overpass_logo.drc`) with subtle dispersion. Leader callouts: `PORTFOLIO_CO_02 / OVERPASS`, `TEMP 29.27 / -01.51`, `D 06.01.2023 / CLICK TO EXPLORE`. | `OBSERVED`: Monolith rotates slowly while refracting background light; same crisp scramble telemetry and dive-in capability (`/portfolio/overpass`). | Continuity of rigor — second proof deepens the *"Community + IP + crypto"* claim. | `OBSERVED`: Scrolling forward rockets Cube 2 upward out of frame, exposing a glowing stone aperture below. |
| **06** | **Shattered Ring Portal** (Scene 1 → Scene 2) | *Threshold crossing* — plunging from archived works into live community channels. | `OBSERVED`: Segmented granite/ice concentric rings (`shattered_ring.drc`, `shattered_ring2.drc`) cracking apart amid rainbow prismatic lens halos and delicate glowing triangular wireframe polygons (`steps/174`, `180`). | `OBSERVED`: Camera dives vertically straight down through the widening ring core while misty wireframe shards slide past the lens. | Kinetic threshold rush; sensory punctuation before the closing plinth. | `OBSERVED`: Passing through the luminous ring drops the overhead halo straight above a circular floor stage. |
| **07** | **Scene 2 — Volumetric Social Pedestal** (`LinkedIn`, `X / Twitter`, `Medium`) | *Where to follow & join* — Igloo's living social channels sculpted out of ice particles. | `OBSERVED`: Circular grooved stone plinth (`floor.drc`) crowned by the glowing portal ring overhead. Floating above: dense 3D particle sculptures (`peachesbody_64.ktx2` penguin with headphones for `LinkedIn`, `x_64.ktx2` for `X / Twitter`, `medium_32.ktx2` for `Medium`). Floor label displays `Medium | [ LinkedIn ] | X / Twitter` flanked by wireframe `<` `>` chevrons. | `OBSERVED`: Pressing `ArrowLeft`/`ArrowRight` (or clicking chevrons) shatters the particle sculpture into luminous icy sparks while scrambling the active floor label (`[ LinkeeJp ]` → `[ LinkedIn ]`) before re-coalescing into the next icon. | Playful tactile reward at the end of the expedition; keeps audience engaged on the landing plinth. | `OBSERVED`: Scrolling further breaks the stone floor upward into rainbow-fringed shards (`steps/207`), rising directly back out into the Scene 0 Mountain Igloo — closing the infinite loop. |

---

## 3. Continuity

Every visual, spatial, and auditory layer across `igloo.inc` behaves like **one unbroken cryogenic laboratory**:

1. **Atmospheric Materiality (`OBSERVED`)**: A single cool slate `#A0A5B1` fog base anchors the Preloader, Scene 0 mountain ridge, Scene 1 void, Shattered Ring, and Scene 2 pedestal. The only major tonal break is entering a case study interior (`OBSERVED`: dark abyss), creating immediate reading contrast without breaking the glacial world (the dark ice artifact stays silently visible behind the text).
2. **Triangulation & Cryo-Telemetry Language (`OBSERVED`)**: White wireframe lines, tiny `+` crosshairs, `[ bracketed ]` action chips, numeric node indices (`39`, `42`, `49`), and `///` section markers (`////// Manifesto`, `////// Summary`, `/// Discover`, `/// Visit`) unify the 3D scenery and HUD labels into one CAD/scientific instrument aesthetic.
3. **Typography System (`VERIFIED` / `OBSERVED`)**: **Zero DOM text** — all UI and editorial copy across every scene uses one crisp monospace MSDF bitmap atlas (`IBMPlexMono-Medium`) paired with character-scramble decode transitions (`steps/139`, `326`, mobile `mOicaS`), so HUD callouts and longform summaries speak the exact same visual voice.
4. **Camera & Infinite Loop Topology (`OBSERVED` / `VERIFIED`)**: Rather than hitting a dead-end footer, the virtual scroll uses modulo wrapping (`scroll.total`) plus chromatic RGB smear/zoom wipes so Scene 2 physically ascends back into Scene 0 (`steps/207`).
5. **Continuous Multi-Stem Web Audio (`VERIFIED`)**: `18` `.ogg` audio files (`music-highq.ogg`, `room.ogg`, `wind.ogg`, `igloo.ogg`, `shard.ogg`, `circles.ogg`, `particles.ogg`, UI clicks/beeps) cross-fade continuously by camera altitude and state (`Sound: Off/On` bottom-left persistent toggle).

---

## 4. Visual System

### Typography (`VERIFIED` via `document.fonts` & network assets + `OBSERVED`)
- **Visible Rendering Method**: 100% WebGL **MSDF (Multi-channel Signed Distance Field) bitmap font atlas** (`IBMPlexMono-Medium.json` + `IBMPlexMono-Medium-datatexture.ktx2`, decoded by `msdfworker-ac346fa7.js`).
- **Dead CSS Font Declarations (`VERIFIED`)**: `@font-face` rules for `IBMPlexMono-Medium` and `IBMPlexMono-Regular` remain in CSS but stay `status: "unloaded"` because no DOM text nodes exist. Fallback `html`/`body` computed font is `"Times New Roman"` (`16px`).
- **Preloader Text**: `.ascii:before` CSS monospace `17px` bold (`text-shadow: 0px 0px 5px rgba(255,255,255,0.4)`).
- **Logotype (`OBSERVED`)**: Custom glowing geometric wordmark `IGLOO` (lowercase dotless `i` aligned to cap-height bold `GLOO` letterforms, `140×29.4px` on `390px` mobile).

### Colour Palette (`VERIFIED` + `OBSERVED`)
- **Canvas Ground & Fog**: `--bgColor: #A0A5B1` (`rgb(160, 165, 177)` — cool glacial blue-grey slate).
- **Primary Light / HUD Ink**: `#FFFFFF` (crisp white MSDF text, hairline wireframe leaders, incandescent igloo mortar core).
- **Case Study Interior Void**: Deep frost charcoal/navy-black (`OBSERVED` in `steps/279`, `300` — dark background giving crisp high contrast to pale-grey/white monospace summary copy).
- **Optical Accent**: Prismatic **RGB chromatic dispersion** (`cyan` / `amber-red` / `violet` spectral fringes along refractive ice edges, transition wipes, and ring halos — zero arbitrary brand accent swatches!).

### Grid, Spacing & Responsive Framing (`VERIFIED` + `OBSERVED`)
- **Safe Margins (`VERIFIED`)**: `50px` / `45px` outer HUD grid padding at `1440×900` → tightens to `25px` (`gridSizeMobile: 25, topMarginMobile: 25`) at `390×844` (`OBSERVED` in `1GqdN3`).
- **Mobile Scene Adjustments (`OBSERVED` + `VERIFIED`)**:
  - `1440×900`: Manifesto sits top-right while Igloo occupies center; Scene 2 plinth centers cleanly with generous horizontal room for `Medium | [ LinkedIn ] | X / Twitter`.
  - `390×844`: Scene 2 plinth label shifts `+80px` upward (`bottomPosition = 739px`) to avoid colliding with `Sound: On`, while flanking carousel labels (`Medium`, `X / Twitter`) clip subtly at the narrow `390px` edges (`ZFsCjM`). Case study prose wraps cleanly (~35–42 chars/line, `mOicaS`), though `/// Discover` and `/// Visit` links fall below the fold until vertically scrolled inside the view.

### Imagery & 3D Asset Pipeline (`VERIFIED`)
- **Zero Raster Photos (`<img>` count: `0`)**: Every visual element is real-time 3D WebGL geometry (`20` `.drc` Draco-compressed meshes, `550 KB` total) shaded with `45` `.ktx2` GPU-compressed Basis textures (`11.0 MB`), `cubes_env.exr` (`259 KB` HDR reflection map), and volumetric voxel/particle fields (`peachesbody_64.ktx2`, `x_64.ktx2`, `medium_32.ktx2`).

---

## 5. Motion and Interaction

| Effect / Interaction | Trigger & Timing (`OBSERVED` / `VERIFIED`) | Purpose | What Would Be Lost Without It |
|---|---|---|---|
| **ASCII Spinner (`#loader`)** | Cold initial load until Three.js scene & textures upload (`@keyframes head` `5s infinite`; `~3.9s–5.2s` boot). | Masks `~15.67 MB` WebGL asset loading and shader compilation inside an atmospheric terminal aesthetic. | Without a loader (or better yet, with progressive scene streaming), users would stare at a blank `#A0A5B1` rectangle for ~4–5s. |
| **Virtual Loop Scroll & Auto-Center Snap** | Wheel (`{ passive: false }`), pointer drag, `ArrowDown`/`ArrowUp` (`scrollMultiplier: 0.00075`), damped lerp + `> 1.4s` idle `autoCenter`. | Prevents landing awkwardly between 3D diorama stages and lets the 3-scene portfolio cycle infinitely with zero dead-end footer. | Without `autoCenter` snap, stopping halfway inside fog transitions leaves the viewport empty; without virtual scroll, native scroll could still drive camera progress (and preserve browser scrollbars/a11y!). |
| **Igloo Exploded Nodes + Chromatic Smear Transition** | Scroll-scrubbed leaving Scene 0 (`steps/29` → `steps/125`). | Physicalizes Igloo's *"intersection of Community, AI, and crypto"* as interlocking architectural blocks dissolving into deep space. | Without the transition smear, jumping from mountain landscape into floating ice shards would feel like an abrupt hard cut between unrelated scenes. |
| **Ice Refraction, Live `TEMP` & Scramble Decode** | Continuous hover tilt + ambient `TEMP` ticking + character scramble on enter (`steps/139` → `143`). | Makes static Web3 logos feel tangible, rare, and actively monitored inside cryogenic glass. | Static 2D cards with Pudgy Penguins / Overpass logos would look ordinary and instantly erase the site's museum-specimen intrigue. |
| **Camera Dive Into Dark Case Study Void** | Click cube (`popstate` to `/portfolio/*`), scroll inside view, `Escape` / `[ Close ]` radial zoom out (`steps/275`–`300`). | Switches cleanly from bright external spectacle to calm, legible dark-mode reading without breaking WebGL continuity or triggering a page reload. | Opening a separate white HTML page would shatter immersion; conversely, keeping bright fog behind long paragraphs would hurt contrast. |
| **Shattered Ring Portal & Particle Morph Pedestal** | Scroll dive (`steps/174`–`180`) + `ArrowLeft`/`ArrowRight`/chevron click on Scene 2 (`steps/326`). | Turns three plain outbound links (`LinkedIn`, `X / Twitter`, `Medium`) into an interactive sculptural finale before looping back to Scene 0. | Without particle morphing, the ending collapses into 3 plain links on a pedestal — functional, yet losing Igloo's most joyful micro-interaction. |
| **18-Stem Adaptive Web Audio** | Unmutes on initial click/key or `Sound` toggle (`AudioContext` + `audioworker`). | Deepens spatial altitude cues (wind over mountain vs muted hum inside cube void vs crystalline chimes). | Visuals stand alone clearly muted (it starts `Sound: Off`), though audio meaningfully heightens sensory presence when enabled. |

---

## 6. Copy

- **Voice (`OBSERVED`, `INFERRED` brand stance)**: Sparse, architectural, institutional-futurist. Uses CAD/code prefixes (`// Copyright`, `////// Manifesto`, `PORTFOLIO_CO_01`, `TEMP`, `D 01.02.2020`, `/// Discover`, `/// Visit`) rather than hype-heavy crypto slang.
- **Copy–Visual Labor Split (`OBSERVED` / `INFERRED`)**:
  - **Outside case studies**: Copy is radical minimalism (~30 words total across Scene 0, Scene 1 callouts, and Scene 2 labels) — letting the mountain igloo, glowing core, ice-encased penguin, and particle plinth communicate mood, craft caliber, and IP weight.
  - **Inside case studies**: Copy shifts intentionally into dense, clear executive prose (`~125–155` words across 2 paragraphs) explaining *acquisition strategy, NFT licensing mechanics, and brand-and-participant economics* once the visitor explicitly clicks to learn more.
- **Copy Mismatch Defect (`VERIFIED`)**: `<meta name="description">` / `og:description` still reads `"Our mission is to create the largest onchain community, driving the consumer crypto revolution."`, contradicting the rendered Manifesto (`"...consumer brands at the intersection of Community, AI, and crypto."`). Also, mobile touchscreens still show `"CLICK TO EXPLORE"` instead of `"TAP TO EXPLORE"`.

---

## 7. Build

- **Core Stack (`VERIFIED`)**:
  - **Svelte** (`index-2e130bc1.js` + `App3D-d68cb154.js`, `568.5 KB` encoded / `1.83 MB` decoded JS).
  - **Three.js r165** (`window.__THREE__ === "165"`) on required **WebGL2** (`webgl2` context, `antialias: false`, `depth: false`, `stencil: false`, `alpha: true`).
  - **GSAP 3.12.5** (`window.gsapVersions === ["3.12.5"]`).
  - **Closed ShadowRoot Canvas**: `#webgl > div` with `attachShadow({ mode: "closed" })` enclosing `<canvas>`.
  - **WASM Decoders & 4 Web Workers (`VERIFIED`)**:
    - `draco_wasm_wrapper.js` + `draco_decoder.wasm` (20 `.drc` meshes)
    - `basis_transcoder.js` + `basis_transcoder.wasm` (45 `.ktx2` GPU textures)
    - `bitmapworker-046527f8.js`, `exrworker-41cbee65.js` (`cubes_env.exr`), `msdfworker-ac346fa7.js` (MSDF text), `audioworker-036a09db.js` (custom Web Audio API over 18 `.ogg` files — no Howler/Lenis/OGL).
- **Network Totals (`VERIFIED`)**: `105` total requests (`0` failed, `0` third-party domains, `0` JS errors/warnings, console log `🧊 by https://abeto.co`). Main-thread resource timing (`95` entries = `15,373,242 B` encoded / `17.11 MB` decoded) + `291,900 B` worker-fetched assets + `425 B` HTML = **`15,665,567 B` (~14.94 MiB / 15.67 MB)** total eager load (71.5% `.ktx2`, 19.1% `.ogg`).

---

## 8. Weaknesses

### Accessibility — Total Exclusion (`VERIFIED`)
1. **Zero Accessible DOM (`27` DOM Nodes Total)**: `0` headings (`h1`–`h6`), `0` landmarks (`header`, `nav`, `main`, `section`, `footer`), `0` `<button>`, `0` `<a>`, `0` `<img>`, `0` skip links, and `0` `sr-only` mirror nodes. The entire visual UI lives inside `<canvas>` in a closed `ShadowRoot`.
2. **Lighthouse `100` False Positive (`VERIFIED`)**: Lighthouse v13.8.0 scored `Accessibility: 100` solely because axe-core marked every DOM rule `notApplicable` on an empty document — demonstrating why automated scores fail completely on pure-canvas experiences.
3. **Broken Keyboard Navigation (`VERIFIED`)**: `0` focusable elements (`Tab` / `Shift+Tab` / `Enter` / `Space` stay stuck on `BODY` with zero focus rings). Only `ArrowUp/Down`, `ArrowLeft/Right`, and `Escape` work — keyboard-only users **cannot open either case study, cannot click any outbound social/website link, and cannot toggle `Sound: Off/On`**.
4. **Zero `prefers-reduced-motion: reduce` Support (`VERIFIED` + `OBSERVED` in `steps/450`)**: `hasReducedMotionRule: false` in CSS and zero JS checks. ASCII preloader spinner, camera swoops, chromatic RGB shear, character-scramble jitter, and volumetric particle swarms all run at full intensity.

### Usability & Mobile (`OBSERVED` / `VERIFIED`)
1. **Undersized Touch & Pointer Hit-Boxes (`VERIFIED`)**: `Sound: Off/On` hit-box (`NF`) measures **`115.02 × 27.54 px`** and `[ Close ]` (`OF`) measures **`85 × 38.25 px`** on mobile (`95 × 42.75 px` on desktop) — both fail the `44×44 px` minimum target standard.
2. **Touch-Device Copy & Edge Mismatch (`OBSERVED` in `079VkZ`, `mOicaS`, `ZFsCjM`)**: Portfolio cubes still display `"CLICK TO EXPLORE"` on `390×844` touchscreens; Scene 2 neighbor labels (`Medium`, `X / Twitter`) clip at the `390px` screen edges; mobile case study links (`/// Discover`, `/// Visit`) push below the fold behind mid-decode scramble lines (`mOicaS`) without an obvious scroll affordance inside the dark modal.
3. **Virtual Scroll Hijack & Dead-Zone Snapping (`VERIFIED`)**: `overflow: hidden` + `autoCenter` snap removes native scrollbar position awareness, prevents browser Find-in-Page (`Ctrl+F`) and text selection/copying (notably inside long case study summaries!), and blocks bookmarking/discovering sections directly from a menu (zero nav/index exists).
4. **Dead CSS / Unused Fonts (`VERIFIED`)**: Unused `.tp-dfwv` Tweakpane dev CSS and unused `@font-face` declarations for `IBMPlexMono-*` remain in production.

### Performance (`VERIFIED`)
1. **Slow Cold Readiness (`VERIFIED` in Trace)**: Cold uncached `1440×900` load recorded **`3,918 ms` LCP** (`3,879 ms` render delay on the `#loader` text while assets load), a **`5,154 ms` critical dependency chain**, and **`8` main-thread long tasks (`> 50ms`)** led by a **`1,194 ms` blocking task** during `App3D` initialization. *(CLS = `0.00`; exact forced reflow count and INP could not be measured in this capture).*
2. **`15.67 MB` Eager Waterfall (`VERIFIED`)**: All `.ktx2` textures (`11.0 MB`), `.drc` meshes, and `18` `.ogg` audio stems (`2.94 MB`) load up front before Scene 0 becomes interactive, with zero progressive scene-by-scene streaming.
3. **Mid-Transition Frame Dip (`VERIFIED`)**: While idle Scene 0 held `55.34 FPS`, active Scene 2 → Scene 0 scrolling dipped to **`48.14 FPS`** (`18` of `73` frames `> 20 ms`, max `33.4 ms`) on Intel Iris Xe integrated graphics. Also, `mobile` runs the exact same shader/particle complexity without LOD scaling (only `1.5×` DPR cap).

### Spectacle That Hurts (`OBSERVED` / `VERIFIED` / `INFERRED`)
- **Rendering Body Copy & Links Inside Closed-Shadow WebGL**: Rendering the atmospheric 3D mountain, refractive cubes, and particle sculptures in WebGL is the whole point of `igloo.inc` — **rendering clickable buttons, navigation links, and 150-word case-study paragraphs strictly as MSDF canvas textures with zero HTML overlay/mirror DOM is pure harm**. Users cannot select or copy URLs/summaries, cannot `Ctrl+F`, cannot `Tab` to `[website]`, and screen-reader users hit a completely silent wall, while visual quality gains almost nothing over a crisp HTML/CSS overlay synchronized to the 3D background.

---

## 9. Reusable Principles vs. Signature Elements

### Reusable Principles (Transferable Craft Rules)
1. **Unify Environment, Materials & Audio Around One Tactile Metaphor** (`OBSERVED` / `VERIFIED`): When a brand experience chooses an environmental world (here: cryo-glacial precision), let palette (`#A0A5B1` fog + spectral refraction), typography (monospace telemetry), motion physics, and spatial audio all obey the same physical logic instead of mixing random effects.
2. **Use Dark/Light Contrast Shifts to Separate Spectacle From Reading** (`OBSERVED`): Transitioning from bright misty 3D specimens into a deep matte obsidian backdrop inside case studies makes long-form reading effortless without ejecting the user from the spatial experience.
3. **Keep 3D Inside WebGL, Keep UI, Links & Prose in Semantic HTML** (`VERIFIED` / `INFERRED`): Never bake interactive links, `[ Close ]` controls, or multi-paragraph summaries solely onto a `<canvas>` without a synchronized accessible DOM overlay/mirror (`<h1>`–`<h3>`, `<button>`, `<a>`, `:focus-visible`, text selection, and `Ctrl+F` support).
4. **Cap Canvas DPR Intelligently on High-DPI Mobile** (`VERIFIED`): Capping a `3×` DPR phone canvas at `1.5×` (`585×1266` instead of `1170×2532`) preserves crispness while slashing fragment shader pixel cost by 75%.
5. **Stream Heavy Scene Assets Progressively** (`VERIFIED` / `INFERRED`): Never block initial interactivity behind `15.67 MB` of downstream scene textures and audio; render Scene 0 first and stream Scene 1/2 assets asynchronously.
6. **Always Provide a Genuine `prefers-reduced-motion` State** (`VERIFIED`): Even on 3D canvas sites, honor `prefers-reduced-motion` by swapping continuous camera swoops, RGB shear, and spinning loaders for clean static anchor jumps and cross-fades.
7. **Sync `<meta>` Copy & Touch Terminology Across Viewports** (`VERIFIED` / `OBSERVED`): Update `"CLICK TO EXPLORE"` to pointer-agnostic or `"TAP TO EXPLORE"` on touch viewports, size interactive hit-boxes `>= 44×44 px`, and keep `<meta name="description">` aligned with visible hero copy.

### Signature Elements (Belonging Exclusively to Igloo Inc. — Do Not Copy)
- The **frozen Mountain Igloo diorama** with glowing inner mortar seams, exploded wireframe block triangulation, and `IGLOO` glowing logotype.
- The **cryogenic chipped-ice specimen cubes** (`cube1.drc`, `cube3.drc`) enclosing 3D brand mascots (`Pudgy Penguins`, `OverpassIP`) with `PORTFOLIO_CO_XX` / `TEMP` leader lines.
- The **Shattered Ring Portal** plunging vertically onto the **volumetric sphere-clustered social pedestal** (`LinkedIn` penguin, `X`, `Medium`) that wraps seamlessly back into the mountain summit.
- The **ASCII `===+++===-` loader** and **MSDF character-scramble decode + chromatic RGB smear transitions** engineered by `abeto.co`.
