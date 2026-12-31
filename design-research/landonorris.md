# Reference Study 09 — Lando Norris (`https://landonorris.com/`)

- **URL studied**: `https://landonorris.com/` (HTTP `200`, Cloudflare HIT, Webflow + OFF+BRAND; plus Taxi.js SPA routes `/on-track` and `/calendar`)
- **Document title**: `"McLaren Formula 1 Driver — Lando Norris"`
- **Viewports inspected**: Desktop `1440×900` (`documentHeight: 13,582 px` home, `15,553 px` `/on-track`, `6,191 px` `/calendar`), Mobile `390×844` (`DPR 2`, `10,089 px` home, WebGL canvas `780×1688`), plus keyboard traversal, Lighthouse snapshot, and `prefers-reduced-motion: reduce`
- **Evidence legend**:
  - `OBSERVED` — Directly seen in rendered desktop/mobile screenshots inspected in this report, interactive states, or console output
  - `VERIFIED` — Confirmed via DOM, `getComputedStyle`, `document.fonts`, `performance` / DevTools trace, Lighthouse, network log, or `lando-by-OFF+BRAND.05.js`
  - `INFERRED` — Design/intent interpretation grounded in stated evidence
  - `could not inspect` — Explicitly omitted where tooling or unminified source visibility was unavailable

---

## 1. Intent

- **Primary Audience (`INFERRED` from copy, store promos, and partner ecosystem)**: Global Formula 1 fans, motorsport/lifestyle followers, Gen-Z apparel shoppers (`store.landonorris.com` / `landonorris.store`), press/media, and commercial brand sponsors (`Google`, `Ralph Lauren`, `TUMI`, `Hilton`, `PlayStation`, `Uber`, `Quadrant`, `Pure Electric`, `Bell Helmets`).
- **Desired Emotional Shift (`INFERRED` from visual identity and choreography)**: Project **personal championship swagger fused with editorial fashion craft** — elevating a single athlete's site far above a generic racing bio into a kinetic cultural brand (*"Redefining limits, fighting for wins... on and off the track"*).
- **Primary Desired Action (`OBSERVED` / `VERIFIED`)**: Drive fans straight into the **Lando Store** (`STORE` persistent acid-lime CTA + World Drivers' Champion merch drop), explore **On Track** stats/calendar/helmets and **Off Track** campaigns, follow social channels (`TikTok`, `Instagram`, `YouTube`, `Twitch`), or initiate sponsor inquiries (`business@landonorris.com`).
- **What Could Not Be Inspected**: Creator brief (`could not inspect` — studio credited in bundle URL `lando-by-OFF+BRAND.05.js`), unminified source code, exact clean cold-load preloader curtain duration (an audit `initScript` syntax error disrupted the first reload tab before clean Tab 20 replaced it), field CrUX / real-user INP, internal WebGL FPS under reduced motion, and subpages `/off-track` and `/partnerships` plus `TRACK VISUALISER` toggle interaction.

---

## 2. Story Map

| # | Beat | Message | On Screen | What Moves | Emotion | How It Leads Into the Next Beat |
|---|---|---|---|---|---|---|
| **00** | **Transition Curtain** (`.transition-w`) | Motorsport badge / branded sweep between routes. | `VERIFIED`: Fixed `#000000` curtain holding `page-transition.riv` (`z-index: 9999`), hiding cleanly (`visibility: hidden`) on settled load. | Plays across initial entry and **`~3.0–3.5 s`** Taxi.js SPA swaps (with `1.3–1.7 s` main-thread stall observed mid-transition). | Brisk theatrical reset. | Clears onto Lando's portrait + sliced 3D helmet. |
| **01** | **Hero (`s home-hero`, `y = 0–1800 px` sticky)** | *Lando Norris — McLaren F1 since 2019* (plus immediate `Next Race: Sakhir GP`). | `OBSERVED`: Off-white `#f4f4ed` canvas etched with delicate topographic contour lines. Lando's studio portrait crowned by a **sliced/peeling 3D McLaren helmet** revealing one eye through spiral bands (`steps/89`). Mobile (`steps/300`) shows Lando beneath a **wireframe translucent helmet shell** + yellow `TAP TO LOCK` button. Top bar: `LANDO NORRIS`, centered `LN4` monogram, `#d2ff00` acid-lime `STORE` button + thin-bordered `−_` menu toggle. Bottom-left `NEXT RACE` card (`Sakhir GP` circuit outline + wreath). | `OBSERVED` / `VERIFIED`: Persistent `Three.js r174` helmet rotates/splits around the portrait in response to pointer/scroll; scrolling out shifts `body` background dark olive `#282c20`. | Arresting personal magnetism & playful luxury edge. | Scroll drops from light portrait directly into dark olive manifesto authority. |
| **02** | **Manifesto (`s`, `y = 1800–2833 px`)** | *Redefining limits, fighting for wins... defining a legacy on and off the track.* | `OBSERVED`: Deep olive `#282c20` canvas with subtle contour lines, helmet-wreath emblem (`MCLAREN F1 SINCE 2019`), and colossal centered dual-voice headline: **`Mona Sans Variable`** uppercase (`LIMITS`, `FIGHTING FOR`, `TRACK.`) paired with **`Brier`** serif accents (`REDEFINING`, `WINS`, `LEGACY`) in `#d2ff00` / `#b2c73a` lime (`steps/109`). | Scroll reveals manifesto smoothly; background immediately begins interpolating toward off-white `#f4f4ed`. | Confident, mythic athlete manifesto. | Seamless scroll color-shift glides laterally into the career timeline. |
| **03** | **Horizontal Career Track (`is-horizontal-track`, `y = 2833–5976 px`)** | *From karting at 7 to F1 wins* — curated life highlights on and off the circuit. | `OBSERVED`: Staggered gallery of editorial photography (`Qatar, 2024`, `FIA Prize Giving, 2024`, `Miami GP, 2024`, `Monaco, 2023`, `Britain, 2025` with checkered flag badge `1`, `Battersea, 2024`, `High Performance Gala, 2024`, `Barcelona, 2024`, `austria, 2020`, `US, 2024`) interspersed with two quotes + Lando's handwritten signature strokes (`signature.riv`). Mobile collapses vertically. | `OBSERVED`: Desktop pins viewport and translates `.horizontal-track` left (`0 → -3,142.65 px`) while `body` smoothly cross-fades **`#282c20` olive → `#f4f4ed` off-white** (`steps/116` → `123`). | Intimate, documentary pride; humanizes a global superstar. | Horizontal timeline exits on bright `#f4f4ed` straight into the literal split of Lando's two worlds. |
| **04** | **On Track / Off Track Split (`is-otot-home`, `y = 5976–7776 px`)** | *Two identities, one driver* — racing telemetry vs lifestyle/campaigns. | `OBSERVED`: Symmetric split framed by two facing side-profile portraits (lime helmet right-facing left edge vs bare head left-facing right edge) flanking `ON TRACK` (with **hand-drawn acid-lime Rive scribble `"ON"`**) and `OFF TRACK`, each with 1-line desc + tiny `50×50` (mobile `36×36`) lime arrow square (`steps/135`). Followed by full-bleed `"Lando lifting helmet up"` photo. | `OBSERVED`: Rive brush stroke draws dynamically over `"ON"`; full-bleed exit photo bridges cleanly into obsidian black. | Sharp editorial symmetry — clear mental model for the entire site IA. | Darkness descends straight into the collector gallery of Lando's signature helmets. |
| **05** | **Helmets Hall of Fame (`home-helmets`, `y = 7776–9948 px`)** | *16 iconic designs* (2019–2025) turning equipment into collectible pop art. | `OBSERVED`: Obsidian `#111112` band. 4-column staggered desktop grid (2-col mobile, `steps/334`) of notched-corner black cards featuring **`Season 2025`**, **`Discoball 2025`**, **`Dark Glitter 2025`**, **`Porcelain 2024`**, **`Japan 2024`**, **`GIF 2024`**, **`Dark Mode 2024`**, etc. (`steps/147`). Followed by `view on track` CTA band. | Hover scales `-hover.webp` layer (`1.05×`); **cards are non-clickable** (no modal or detail view). *(Notice `LANDO NORRIS` header overlaps `"HALL OF FAME"` at the top seam!)* | Covetable collector craft; immediately showcases visual personality. | Transitions back up to crisp `#f4f4ed` for the commercial payoff. |
| **06** | **World Drivers' Champion Store Promo (`is-lando-exe`, `y = 9948–10855 px`)** | *Wear the moment* — championship capsule merch drop. | `OBSERVED`: Split promo pairing `WORLD DRIVERS' CHAMPION` (`Mona Sans` + `Brier`), brief fan copy, `#d2ff00` **`VISIT THE STORE ↱`** button (`landonorris.store`), and asymmetric collage of golden `LN1` Champion hoodie/tees/signature foil (`steps/165`). | Static high-impact editorial collage on light ground. | Triumphant commercial urgency. | Flows straight into institutional brand partnerships. |
| **07** | **Partners & Campaigns + Socials (`y = 10855–12615 px`)** | *Trusted by global icons* + live fan community (`TikTok`, `Instagram`, `YouTube`, `Twitch`). | `OBSERVED`: Giant **acid-lime Rive brush word `"Collabs"`** slashing across `"PARTNERS & CAMPAIGNS"` above a marquee of monochrome SVG partner logos (`Google`, `Ralph Lauren`, `PS`, `quadrant`, `TUMI`, `Hilton`, `Uber`, `LN4`; `steps/171`). Followed by `WHAT'S UP ON SOCIALS` + 4 social links. | Partner marquee clones SVGs (`17 → 62` `<img>` tags); Rive draws `"Collabs"` stroke dynamically. | Cultural clout & social energy. | Light ground dissolves into a lime-bezeled closing monument. |
| **08** | **Notched-Visor Footer (`is-footer`, `y = 12615–13582 px`)** | *Always bringing the fight.* Complete index, sponsor strip, enquiries & legal. | `OBSERVED`: Stunning **acid-lime `#d2ff00` outer bezel notched like a helmet silhouette** framing an olive `#282c20` card (`steps/183`, mobile `steps/340`). Centered glowing signature above `"ALWAYS BRINGING THE FIGHT."`, Lando's lime helmet centered below, `PAGES` left, `FOLLOW ON` right, partner SVGs along base, `BUSINESS ENQUIRIES ↱` pill, legal corners (`© 2026 Lando Norris`, `PRIVACY POLICY`, `TERMS`). | Persistent top bar smoothly anchors above glowing lime gradient. *(Mobile `STORE` overlaps `"TIKTOK"` while scrolling past Socials!)* | Iconic brand lockup — unmistakable athlete signature right down to the last pixel. | Terminal band; links lead cleanly into `/on-track`, `/off-track`, `/calendar`, or external `Store`. |
| **Sub** | **SPA Subpages (`/on-track`, `/calendar`)** | Real championship data, stats, and 2026 race schedule. | `OBSERVED`: **`/on-track`**: Black canvas, giant lime Rive `"ON"` + `"TRACK"`, glossy gold Champion helmet, live `PREVIOUS`/`NEXT` race cards, giant full-screen **`51`** podium counter (`steps/279`). **`/calendar`**: `"UPCOMING 2026 CALENDAR"` slashed by lime brush `"2026"`, `TRACK VISUALISER` / `CALENDAR LIST` toggles, lime-outlined Yas Marina telemetry card (`steps/286`). | Taxi.js SPA transitions (`~3.0–3.5 s`); **`/calendar` throws an uncaught `TypeError` on `onEnter`!** *(And `LANDO NORRIS` dark text nearly vanishes on black `/on-track` header!)* | High-contrast motorsport telemetry dashboard energy. | Loop seamlessly back via top-left `LANDO NORRIS`, `LN4`, or full-screen Drawer (`steps/205`). |

---

## 3. Continuity

Six unmistakable brand pillars fuse lifestyle luxury, motorsport data, and fandom commerce:

1. **The Dual-Voice `Mona Sans` + `Brier` Typography (`VERIFIED` + `OBSERVED`)**: Every major headline alternates bold uppercase grotesque (`Mona Sans Variable`) with expressive editorial serif highlights (`Brier`) — instantly recognizable in Manifesto (`steps/109`), `ON/OFF TRACK` (`steps/135`), `WORLD DRIVERS' CHAMPION` (`steps/165`), `PARTNERS & CAMPAIGNS` (`steps/171`), and the Footer (`steps/183`).
2. **Acid-Lime `#d2ff00` + Olive `#282c20` + Warm Off-White `#f4f4ed` Triad (`VERIFIED` + `OBSERVED`)**: Rather than generic red/black motorsport clichés, Lando owns his signature **blob-pattern neon lime (`#d2ff00`)**, deep racing olive (`#282c20`), and matte cream (`#f4f4ed`) — smoothly interpolating `body` background color across the scroll journey.
3. **Topographic Contour Lines (`OBSERVED`)**: Ultra-delicate contour lines drift behind the Hero, Manifesto, Horizontal Gallery, `ON/OFF TRACK`, Menu Drawer, and Footer — subtly evoking track elevation maps and Lando's signature organic blob pattern.
4. **Hand-Drawn Lime Rive Brush Marks (`VERIFIED` + `OBSERVED`)**: Animated `.riv` scribble strokes cross out active menu items (`HOME` squiggle, `steps/205`), slash across `ON` (`steps/135`, `272`), `Collabs` (`steps/171`), and `2026` (`steps/286`), and animate Lando's signature (`signature.riv`).
5. **The Helmet Silhouette & `LN4` Monogram (`OBSERVED`)**: Appears as the sliced 3D hero reveal, mobile wireframe crown, helmet-wreath crest, `16`-helmet notched collector gallery, and the notched **helmet-bezel Footer frame** (`steps/183`).
6. **Persistent Color-Preview Navigation Drawer (`OBSERVED`)**: Desktop `Menu` pairs bold stacked links on the right with a 2×2 monochrome photo grid on the left where hovering a destination lights up only that matching photograph in full color (`steps/221` Miami orange cap!).

---

## 4. Visual System

### Typography (`VERIFIED` via `document.fonts` & `getComputedStyle`)
- **Primary Variable Grotesque**: `Mona Sans Variable` (`200 900`, `font-display: swap`):
  - `h2.text-impact-reg-mona`: **`93.33px`** (`79.33px` lh, `-3.33px` ls)
  - `h2.text-title-lg-mona`: `60px` (`53.16px` lh, `700`) → `28.20px` on `390px` mobile
  - `body`: `14px` / `20px`; `p`: `16.67px` / `20.83px` (`13.56px` mobile)
  - **`h3` helmet labels on mobile**: **`9.76px / 9.76px`** (tiny!)
- **Display Serif Accent**: `Brier` (`700`, `font-display: swap`):
  - `h2.text-impact-reg-brier`: **`97.5px`** (`78.98px` lh, `-2.92px` ls) → `43.38px` mobile
- Also loads WebGL **MSDF font atlases** (`Brier-Bold-msdf.json`, `MonaSans-Bold-msdf.json`).
- **Fluid Base**: `html` = `13.33px` at `1440px` → `10.84px` at `390px`.

### Colour Palette & WCAG Contrast (`VERIFIED` `:root` tokens)
- `--color--dark-green: #282c20` | `--color--white: #f4f4ed` | `--color--cream: #efefe5` | `--color--black: #111112`
- `--color--lime: #d2ff00` | `--color--lime-off: #b2c73a` | `--color--orange: #ff6b00`
- **Contrast Audit**:
  - **Strong (AAA on `#282c20`)**: `#d2ff00` (**`12.26:1`**), `#f4f4ed` (**`12.92:1`**), `#b2c73a` (`7.56:1`), `#b4b8a5` (`7.03:1`).
  - **Fails on `#f4f4ed` light ground**: **`#d2ff00` = `1.05:1`** (also used as the `:focus-visible` ring!), `#b2c73a` = `1.71:1`, `#b4b8a5` = `1.84:1`, `#ff6b00` = `2.58:1`.

### Grid, Layout & Responsive Adaptation (`OBSERVED` + `VERIFIED`)
- **Desktop (`1440×900`)**: Full-bleed edge-to-edge bands transitioning between `#f4f4ed`, `#282c20`, and `#111112`, unified by thin `1px` notched card borders (`Helmets`, `NEXT RACE`, `Yas Marina`), zero rounded bloat except pill-cornered `#d2ff00` CTAs and the notched footer frame.
- **Mobile (`390×844`, `0px` horizontal overflow)**: Disables horizontal track pinning cleanly (`transform: none`), swaps hero helmet for a translucent wireframe shell + `TAP TO LOCK` toggle (`steps/300`), stacks Helmets 2-up (`steps/334`), and keeps **`canvas.gl` at full `2.0×` DPR (`780×1688`)**.

### Imagery, 3D & Rive Pipeline (`VERIFIED`)
- **Three.js r174 (`canvas.gl`)**: `3` GLBs (`helmet-21.glb`, `disco-02.glb`, `tracks-06-test.glb`), Draco WASM decoder, `2` HDRIs (`studio_small_08_1k--light.hdr` / `--faded.hdr`), `20+` WebP PBR/matcap textures.
- **Rive (`@rive-app/canvas-lite@2.26.4`)**: `8` `.riv` animations across **`21` `<canvas>` elements** (`page-transition.riv`, `signature.riv`, `btn-ui.riv`, `circuits.riv`, `reef.riv`, `phrases.riv`, `ln4.riv`, `mob-landscape.riv`).
- **Photography**: `133` initial `<img>` tags (`198` post-scroll due to marquee cloning; `0/133` have explicit `width`/`height`!).

---

## 5. Motion and Interaction

| Effect / Interaction | Trigger & Timing (`OBSERVED` / `VERIFIED`) | Purpose | What Would Be Lost Without It |
|---|---|---|---|
| **Sliced 3D Helmet Hero Reveal (Desktop) / Wireframe Shell (Mobile)** | Pointer/scroll (`Three.js r174` + `helmet-21.glb`, `steps/89` vs `300`). | Signature icon moment merging driver *person* and racing *armor*. | Static headshot becomes a standard athlete banner; loses the entire site's unforgettable hook. |
| **Scroll-Scrubbed Palette Interpolation + Horizontal Track** | Native + Lenis scroll (`y = 2833–5976 px`, `#282c20` → `#f4f4ed`, `translateX(-3142.65px)`). | Transitions smoothly from dark manifesto intimacy into bright lifestyle gallery without a jarring cut. | Vertical dark/light bands still tell the story *(and would fix `19.4 FPS` scroll drops + mobile consistency!)*, losing cinematic pacing. |
| **Rive Hand-Drawn Lime Scribbles** | Scroll/hover (`ON`, `Collabs`, `2026`, active menu `HOME`, signatures). | Injects raw human playful rebellion against razor-sharp luxury typography. | Static vector swooshes work cleanly, losing expressive kinetic draw-in energy. |
| **Menu 2×2 Photo Color-Spotlight Hover** | Hover nav link in drawer (`steps/205` → `221`). | Turns a simple 4-link drawer into a rich editorial mood preview. | Plain links remain faster/lighter, losing delightful polish *(though `Escape` + focus trap are mandatory fixes!)*. |
| **Store SplitText Character Roll-Up & Helmet Hover Scale** | Hover `Store` (`-16.66px` `.char` roll) or helmet card (`1.05×` scale). | Tactile mechanical micro-feedback matching premium merch feel. | Zero structural loss; helmet cards *should* actually open a detail modal or spec sheet on click! |
| **Taxi.js SPA Curtain Transitions** | Route navigation (`~3.0–3.5 s` with `1.3–1.7 s` main-thread stall!). | Keeps persistent WebGL canvas alive across routes. | **Currently actively harmful on `/calendar`** (triggers uncaught `TypeError` + `1.7 s` freeze). |

---

## 6. Copy

- **Voice (`OBSERVED`, `INFERRED` brand stance)**: Confident, minimal, youthful-champion register — short punchy slogans (`"ALWAYS BRINGING THE FIGHT."`, `"Redefining limits, fighting for wins..."`, `"Wear it, frame it, treasure it forever."`) paired cleanly with understated British phrasing (`"business enquiries"`, `"other such promotional materials"`, `"mclaren f1 since 2019"`).
- **Division of Labor Between Copy & Visuals (`OBSERVED`)**: Copy rarely exceeds 2 short lines; photography, 16 helmets, giant numerals (`51`), race metadata (`5.281 KM`, `58` laps), and Rive brush marks carry the visual weight.
- **Copy, Link & Alt Inconsistencies (`VERIFIED`)**:
  - Alt typo: **`"Lando lifting tophy"`** (missing `r`).
  - SR duplicate `<h2>` missing spaces: **`"WHAT’S UPON SOCIALS"`**, **`"&CAMPAIGNS"`**, **`"F1 RESULTHIGHLIGHTS"`**, **`"PRE-F1 CAREER2007-2019"`**, **`"UPCOMING2026 SCHEDULE"`**, **`"HELMETSHALL OF FAME"`**.
  - Mismatched YouTube URLs: Nav drawer = `youtube.com/landonorris04` vs Socials/Footer = `youtube.com/@LandoNorris`.
  - Mismatched Store URLs: Nav/Footer = `store.landonorris.com/` vs WDC promo = `landonorris.store/`.

---

## 7. Build

- **Core Stack (`VERIFIED`)**: **Webflow** (`lando-offbrand.shared.35e32b669.css`), **jQuery 3.5.1**, custom studio bundle **`https://lando.itsoffbrand.io/dev-js/lando-by-OFF+BRAND.05.js`** (left at `/dev-js/` path!), **Three.js r174** (`Draco` WASM, 3 GLBs, 2 HDRIs), **Rive** (`@rive-app/canvas-lite@2.26.4/rive.wasm`, 8 `.riv`s across `21` `<canvas>`es), **Lenis** smooth scroll, **Taxi.js** SPA routing pattern, first-party proxied GA4 (`G-P8L2KTXDN0`).
- **Network Payload (`VERIFIED`, initial `57` resources / `134` post-scroll)**: Third-party cold trace transfer led by **`itsoffbrand.io`: `4.7 MB` (`1,559 ms` main thread)**, `website-files.com`: `251.4 kB`, `unpkg.com`: `205.9 kB`, `cloudfront.net`: `32 kB`. `25` `itsoffbrand.io` assets served with short 24h TTL (`1.1 MB` cache waste). `/calendar` prefetch HTML decodes to **`976.3 KB`** (`8,965` DOM nodes!).
- **CSS / HTML Hygiene Defects (`VERIFIED`)**: `--text--btn-tertiary: .875px` typo (vs `rem`); invalid `--nav-height: calc(3.75rem (var(--gap) * 2))` (missing `+`); leaked Webflow deleted var `--gap--med<deleted|...>`; invalid selector `[split-text]:not[data-oval-scroll] .line`; duplicate `.dg` (dat.gui) CSS (`5,852` chars ×2); duplicate `<meta name="viewport">`; duplicate `<link rel="preconnect">`.

---

## 8. Weaknesses

### Runtime Bugs, Performance & Visual Collisions (`OBSERVED` / `VERIFIED`)
1. **Uncaught Production Crash on `/on-track` → `/calendar` (`VERIFIED`)**: `TypeError: Cannot read properties of undefined (reading 'getAttribute')` at `lando-by-OFF+BRAND.05.js:5476:12047` inside `onEnter`.
2. **Severe Active-Scroll Frame Drops (`19.4 FPS`) & Forced Reflows (`150 ms`) (`VERIFIED`)**: 1.5s scroll test (`y=0 → 6178`) dropped to **`19.4 FPS`** (`51.56 ms` avg, **`133.4 ms` max**, `13/32` frames `>50 ms`) across simultaneous Three.js + 21 Rive canvases + Lenis + lazy-image decoding. Taxi.js SPA swaps also stall main thread **`1.3–1.7 s`**. *(Cold hero `LCP = 226 ms`, `CLS = 0.00`; field INP not measured.)*
3. **`/calendar` Massive DOM (`8,965` Elements, `976 KB` HTML)**: Heavy unvirtualized DOM bloat (`/on-track`: `3,026`).
4. **Header Logo Contrast Failures & Collisions (`OBSERVED`)**: Dark `LANDO NORRIS` wordmark practically **vanishes on black `/on-track`** (`steps/272`, `279`), overlaps `"HALL OF FAME"` (`steps/147`), touches tiny photo captions (`QATAR, 2024`, `MONACO, 2023`), and mobile `STORE` overlaps `"TIKTOK"` (`steps/340`).

### Accessibility — Keyboard, Touch Targets & Reduced Motion (`VERIFIED` + `OBSERVED`)
1. **Invisible `:focus-visible` Ring on Light Sections (`1.05:1`) (`VERIFIED`)**: `#d2ff00` outline looks crisp on `#282c20` (`12.26:1`), yet becomes completely **invisible on `#f4f4ed` off-white** (`1.05:1`) across the lower half of the page!
2. **Broken Drawer Keyboard Behavior & Hidden Tab Stop (`VERIFIED`)**: **`Escape` does NOT close `.nav-menu-w`**, **NO focus trap** (`Tab` escapes straight to `Sakhir gp` behind the menu); footer `Sign Up` (`a.is-hidden`, `opacity: 0; pointer-events: none`) stays **keyboard-tabbable**; `0` `<header>`/`<nav>`/`<footer>` landmarks; `0` skip links.
3. **`22` of `24` (`91.7%`) Mobile Touch Targets `< 44×44 px` (`VERIFIED`)**: Includes `11px`-tall social/legal links, `33px`-tall CTAs, `36px` ON/OFF arrows, and `38px`-tall mobile drawer links; mobile `h3` helmet labels drop to **`9.76px`**.
4. **Images Missing Dimensions & Alt Text (`VERIFIED`)**: **`133/133` `<img>` lack `width`/`height`**, **`115/133` have `alt=""`** (all 16 helmets & all partner SVGs!), `0/85` `<svg>`s have `aria-hidden` or `<title>`.
5. **Zero `prefers-reduced-motion: reduce` Support (`VERIFIED`)**: `0` CSS rules, Lenis + WebGL + horizontal track + bg color interpolation all keep running unchanged *(positive: `0` text stuck hidden!)*.
*(Note Lighthouse scored Accessibility `96` / SEO `100` / Agentic Browsing `100` while flagging `color-contrast` mid-transition — proving again how automated scores miss focus-ring invisibility, missing `Escape`, `91.7%` tiny mobile targets, and JS crashes!)*

### Spectacle That Hurts (`OBSERVED` / `VERIFIED` / `INFERRED`)
- **`21` Simultaneous Canvases + `3.5 s` Blocking SPA Transitions**: Stacking a full Three.js helmet engine, 21 Rive canvases, Lenis, and `1.7 s` stalled Taxi.js route curtains crushes mid-scroll frame rates (`19.4 FPS`) and triggers the `/calendar` `TypeError` — when selective lazy-mounting and lightweight CSS transitions would feel far snappier.

---

## 9. Reusable Principles vs. Signature Elements

### Reusable Principles (Transferable Craft Rules)
1. **Build Brand Ownership Around One Distinct Hue Triad + Dual Type Voice** (`OBSERVED` / `VERIFIED`): Stepping away from predictable category colors (F1 red/black) into a bold athlete-owned palette (`#282c20` / `#f4f4ed` / `#d2ff00`) paired with grotesque + serif highlights builds instant recall in 0.5 seconds.
2. **Use One Recurring Visual Metaphor Across Every Layer** (`OBSERVED`): Repeating topographic contour lines and helmet geometry from Hero → Gallery → Collector Cards → Footer bezel turns disparate content (results, fashion, merch, sponsors) into one unmistakable universe.
3. **Sync Theme, Wordmark & `:focus-visible` Color Together** (`VERIFIED` / `OBSERVED`): Scroll-interpolating backgrounds and SPA route swaps *must* update both header luminance and `:focus-visible` ring color — never leave `#d2ff00` outlines on `#f4f4ed` (`1.05:1`) or dark wordmarks on `#111112`.
4. **Pause/Unload Heavy Canvases & Avoid Unvirtualized `8,900`-Node Subpages** (`VERIFIED`): Cap simultaneous Rive/WebGL loops via `IntersectionObserver`, keep SPA swaps non-blocking, and guard `onEnter` route hooks against missing DOM nodes.
5. **Pair Dramatic Editorial Scale With `>= 44×44 px` Touch Targets & Real `Escape` Traps** (`VERIFIED`): Fashion/brand typography shouldn't shrink mobile buttons to `11px` tall or skip basic drawer keyboard traps.

### Signature Elements (Belonging Exclusively to Lando Norris — Do Not Copy)
- The **sliced/peeling 3D McLaren helmet hero reveal** (and mobile **wireframe translucent helmet crown**).
- The **organic blob neon-lime `#d2ff00` + olive `#282c20` + topographic contour line** system with **`Brier` + `Mona Sans Variable`**.
- The **hand-drawn lime Rive scribble marks** crossing `HOME`, `ON`, `Collabs`, and `2026`.
- The **notched-corner helmet collector gallery** and **notched helmet-silhouette acid-lime footer bezel**.
