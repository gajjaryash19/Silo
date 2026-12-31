# Reference Study 06 — Persepolis Reimagined (`https://persepolis.getty.edu/`)

- **URL studied**: `https://persepolis.getty.edu/` (HTTP `200`, `0` redirects; CloudFront hit; 2022 build `Last-Modified: Wed, 03 Aug 2022 07:51:43 GMT` — Getty Villa Museum exhibition *Persia: Ancient Iran and the Classical World*, produced by **Media.Monks**)
- **Document title**: `"Persepolis Reimagined"`
- **Viewports inspected**: Desktop `1440×900` (`DPR 1`, virtualized full-viewport scroll, `scrollHeight: 900 px`), Mobile `390×844` (`DPR 2` touch emulation, WebGL canvas at full `2×` = `780×1688`), plus `prefers-reduced-motion: reduce` reload, Accessibility Options dialog (`High Contrast` + `Larger Text`), and keyboard traversal
- **Evidence legend**:
  - `OBSERVED` — Directly seen in rendered desktop/mobile screenshots, interactive states, or console/network logs
  - `VERIFIED` — Confirmed via DOM, `getComputedStyle`, `document.fonts`, `performance` / DevTools trace, interactive test, or minified bundle inspection (`vendors.js`, `app.js`)
  - `INFERRED` — Design/intent interpretation grounded in stated evidence
  - `could not inspect` — Explicitly omitted where tooling or source visibility was unavailable

---

## 1. Intent

- **Primary Audience (`INFERRED` from museum framing, copy depth, and 8-language accessibility panel)**: Museum visitors (physical and remote), history/art students, educators, and global cultural audiences — explicitly supported across `8` languages (`English`, `Arabic`, `Español`, `فارسی`, `Français`, `हिंदी`, `简体中文`, `繁體中文`) with dedicated accessibility controls (`Reduce Motion`, `High Contrast`, `Larger Text`, `No Dragging Interactions`).
- **Desired Emotional Shift (`INFERRED` from atmospheric arc)**: Transport visitors from **distant, monochrome archaeological ruin** (misty hillside twilight) into **living, sunlit imperial wonder** (polychrome painted bull statues, crimson columns, glowing trilingual cuneiform), and finally into **bittersweet reverence** (*"No empire lasts forever... The remains of the city have endured"*).
- **Primary Desired Action (`OBSERVED` / `VERIFIED`)**: Complete the 6-monument virtual pilgrimage (`Gate of All Nations` → `Hall of 100 Columns`), inspect curatorial essays (`Imperial Iconography`), artworks (`Art Index`, `19` museum pieces), and ruins comparison portals (`Click to reveal present-day view`), then continue to the Getty exhibition (`https://www.getty.edu/persia`) or buy the exhibition catalogue (`shop.getty.edu`).
- **What Could Not Be Inspected**: Creator brief/rationale (`could not inspect` — inferred from exhibition credits and `About this Project` copy), unminified source code/maps, exact INP & CrUX field metrics, visual preloader frame (`"50"`/`"64"` captured only in a11y snapshots), audible audio playback quality, RTL mirroring (`Arabic` / `فارسی`), and clicking open every single interior hotspot modal across Chapters 2–6 (all 6 room entries + full extracted verbatim copy were inspected, plus deep interactive walkthroughs of Gate of All Nations, `Imperial Iconography`, artwork lightbox, Trilingual Inscription audio, View Map, Art Index, Present-day Persepolis, and About).

---

## 2. Story Map

Native scrolling is disabled (`overflow: hidden; scrollHeight: 900 px`). `.scroll-wrapper--RPiZGV` drives a virtualized **3D first-person architectural pilgrimage** across **6 monumental chapters** (`location.href` stays `/` throughout — zero deep-linking!).

| # | Beat | Message | On Screen | What Moves | Emotion | How It Leads Into the Next Beat |
|---|---|---|---|---|---|---|
| **00** | **Counter Preloader** (`0 → 100`) | Measured arrival into an archival reconstruction. | `OBSERVED` / `VERIFIED`: Inline `#252525` charcoal background, centered sand-gold `#f6cea0` `Maghfirea` percentage counter (`0` → `50` → `64` → `100`). | Counter increments across eager load (`~159.7 MB` session resources), causing tiny proportional-digit shifts (`CLS 0.0019`), then hides. | Quiet, museum-threshold hush. | Clears into dark twilight fog over the ancient hillside. |
| **01** | **Twilight Intro & Title Screen** (`4` narrative slides + `ENTER`) | *2,500 years ago, Achaemenid Persia built Persepolis.* | `OBSERVED`: Monochrome misty hillside & gnarled tree silhouette (`Getty` top-left, circular Gear A11y + Speaker buttons bottom-right). Mist gradually parts across slides 1–3 (`"Today, we know it as Persepolis."`) before warm golden-hour sunlight floods the citadel behind **`Persepolis Reimagined`** SVG `<h1 aria-label>` and a pulsing gold-ringed circular **`ENTER`** button (`"Click enter to continue"` / mobile `"Tap enter to continue"`). | `OBSERVED`: Fog recedes step-by-step on scroll; `ENTER` fills solid white on hover; post-enter aerial flyover glides over the full reconstructed citadel (*"Imagine you're a dignitary during this time..."*). | Cinematic wonder, reverence, sense of time travel. | Aerial flyover drops visitors directly in front of the monumental `Gate of All Nations`, casting them in the dignitary's footsteps. |
| **02** | **Ch. 1 — Gate of All Nations** (`5` POI dots) | *The threshold* — Xerxes' gateway guarded by royal bulls & trilingual kingship. | `OBSERVED`: Painted sandstone gate flanked by colossal bull statues and translucent white human-scale guards; golden rosette `1` badge; top-right rosette menu button; bottom-left `About this Project →`; right-edge 5-dot rail (hidden on mobile). Key POIs: **Bull Statues** (with circular lotus-rosette **present-day ruins portal** + `"Imperial Iconography"` essay button), **Lamassu Statues**, **Trilingual Inscription** (`"Audio — Listen to the translation"`). | `OBSERVED`: Clicking the rosette portal reveals full-bleed daylight ruins (`past-present/5.webp`); `"Imperial Iconography"` slides open a `#252525` **horizontal-scrolling museum essay** + artwork lightbox (`Royal Sphinxes beneath a Winged Disk`); **audio highlights the exact corresponding lines of cuneiform directly on the 3D wall** with synced subtitles (*"king of kings, king of the lands of many people,"*). | Awe, scholarly discovery, tangible connection between ancient paint and stone ruins. | Passing through the Gate opens onto a fog wipe (`fogTransitionIn1080p.mp4`) unveiling the Apadana. |
| **03** | **Ch. 2 — Apadana** (`8` POI dots) | *Monumental diplomacy* — 23 nations bringing tribute among 72 painted columns. | `OBSERVED`: Polychrome stairway reliefs, towering rose-fluted columns, painted blue bull capitals, human-scale silhouettes (`"There were 72 columns in the Apadana."`). *(Note: stuck `"Discover"` cursor ring overlaps `"a"` in `"Apadana"`.)* | `OBSERVED`: Volumetric fog parts; camera glides down from exterior staircase into the towering interior colonnade. | Grandeur, multicultural imperial scale. | Scroll / 3D site map moves deeper into the royal ceremonial heartland. |
| **04** | **Ch. 3 — Palace of Xerxes** (`6` POI dots) | *Rituals & royal feasts* — private ceremony and court hospitality. | `OBSERVED`: Entry scene introducing Xerxes' ceremonial hall (`Lion and Bull in Combat`, `Persian Guard`, `Tribute Bearer`, `Royal Feasts`). *(Stuck `"Discover"` ring over right guard; `Uncaught (in promise)` console error.)* | Virtual camera tracks forward across architectural reliefs. | Intimate courtly pomp. | Leads toward the king's quiet residential wing. |
| **05** | **Ch. 4 — Southeastern Palace** (`3` POI dots) | *Private royal sanctuary* — away from audience halls and plazas (`Persian Court Dress`). | `OBSERVED`: Quieter residential space entry (`"Seemingly a more private space..."`). *(Stuck `"Discover"` ring right of title; `Uncaught (in promise)`.)* | Camera transitions calmly through residential portals. | Relief, human domestic contrast after public monumentality. | Advances to where the empire stored its wealth. |
| **06** | **Ch. 5 — Royal Treasury** (`4` POI dots) | *Armory & storehouse* — securing tribute with only two entrances (`Relief of Tribute Giving`, `Short Sword (Akinakes)`). | `OBSERVED`: Secure guarded interior (`"Only two entrances..."`). *(Stuck `"Discover"` ring; `Uncaught (in promise)`.)* | Virtual glide linking guarded corridors toward the vast final hall. | Material weight, strategic protection. | Transitions into the second massive audience hall — and the empire's fall. |
| **07** | **Ch. 6 — Hall of 100 Columns & Present-Day Finale** (`3` POI dots) | *Impermanence & endurance* — burned by Alexander in 330 BC, enduring 2,500 years later. | `OBSERVED`: Moody crimson-lit hall shrinking into darkness behind warm `#f6cea0` heading **`Present-day Persepolis`**, reflecting on 330 BC and diversity (*"The remains of the city have endured..."*), CTA `"Learn about Persepolis Recovered"`. *(Stuck `"Discover"` ring sits directly over `"diversity of the"` text!)* | Slow pullback into quiet dim interior atmosphere. | Elegiac closure, awe at survival across millennia. | Invites reflection via `About this Project` credits, `Art Index`, or `View Map` globe. |
| **Global** | **3D Isometric Menu, Relief Map, Art Index, A11y & About** | Orientation, global context, real artifacts, inclusive tools & credits. | `OBSERVED`: **Menu**: 3D isometric citadel with pins `1–6` (`Current` navy, `Visited` gold, `To visit` white) + top pill toggle (`Explore Persepolis` / `Art Index`) + circular Persian-bordered **`View Map`** globe (Achaemenid Empire relief map: `ASIA MINOR`, `EGYPT`, `MESOPOTAMIA`, `PERSIA`, `PERSEPOLIS`). **Art Index**: `5` categories (`01 Sculptures`–`05 Coins and Seals`), `19` museum pieces. **About / Footer**: Exhibition credits, share icons, Getty exhibition/catalogue links (`Media.Monks`). | Smooth 3D aerial orbit (`Menu`), horizontal category scroll (`Art Index`), `role="dialog"` Accessibility panel (`8` languages, `High Contrast`, `Larger Text`, `Reduce Motion`, `No Dragging`). *(Mobile menu swaps right rail for crisp horizontal 6-dot carousel + peeking bottom sheet, `0EJzBU`.)* | Curatorial richness and cultural respect — museum exhibition transformed into living spatial archive. | Circular loop back to any chapter `1–6` or outward to `getty.edu/persia`. |

---

## 3. Continuity

Five deeply authentic threads bind all 6 monuments, essays, maps, and utilities into **one museum-grade historical world**:

1. **Persian Rosette & Golden `#f6cea0` Motif (`OBSERVED`)**: An intricate lotus-rosette geometry appears everywhere — chapter number wreath (`1`, `2`), present-day ruin portal border, top-right menu button icon, active POI rail indicator, `PERSEPOLIS` map pin, and circular mobile menu dot.
2. **Consistent Warm Charcoal + Sandstone-Gold Palette (`VERIFIED` + `OBSERVED`)**: Every UI layer (`preloader`, `editorial essays`, `artwork lightbox`, `Accessibility options`, `About`, `Art Index`) rests on matte charcoal `#252525` ink-paper paired with warm sunlit sand-gold `#f6cea0` display serif headings (`Maghfirea`) and crisp white body copy (`Graphik` / `Sabon Next`).
3. **Human-Scale Ghost Figures (`OBSERVED`)**: Translucent pale-white human silhouettes stand beside the towering Bull Statues (`Gate of All Nations`) and colossal Apadana columns — instantly giving remote visitors visceral architectural scale without HUD measurement clutter.
4. **Past ↔ Present Bridge (`OBSERVED`)**: Rather than leaving reconstruction disconnected from real archaeology, circular rosette portals peel back the 3D rendered palace to show real photographs of the ruins, and curatorial essays pair ancient walls directly with museum photography (`Louvre`, `LACMA`, `MFA Boston`).
5. **Accessible, Multilingual Architecture (`OBSERVED` / `VERIFIED`)**: The persistent Accessibility button sits cleanly in the bottom-right corner across every screen (top-left on mobile), honoring system `prefers-reduced-motion: reduce` automatically and offering `8` languages plus `High Contrast`, `Larger Text`, and `No Dragging`.

---

## 4. Visual System

### Typography (`VERIFIED` via `document.fonts` & `getComputedStyle`)
- **Display Serif**: `Maghfirea` (`400`, `maghfirea-webfont.woff2` — *note: declared twice in `document.fonts`*):
  - Chapter titles (`Hall of 100 Columns`): **`153.125px`**; `Present-day Persepolis`: `77.5px`; `About` `h1` / `Royal Treasury` `h5`: `48.75px` (`line-height: 48.75px`, color `#f6cea0`); Art Index card `h3`: `35px`; mobile Gate `h2`: `75px`; mobile Intro `h3`: `30px` (down from `48.75px`).
- **UI Sans**: `Graphik` (`400`, `500`, `Graphik-Regular-Web.woff2` / `Graphik-Medium-Web.woff2`). Header button `25.5px`; menu items `24px`.
- **Editorial Essay Serif**: `Sabon Next` (`400`, `SabonNext-Regular.woff2`) — classic bookish reading comfort inside museum essays and lightboxes.
- **Multilingual Fallbacks (declared, unloaded)**: `Noto Sans/Serif TC/SC`, `Noto Naskh`, `Vazirmatn`, `Martel`, `Martel Sans` + external `fast.fonts.net` stylesheet.

### Colour Palette (`VERIFIED` `:root` / computed styles + `OBSERVED`)
- **Primary Dark Canvas**: `#252525` (`rgb(37, 37, 37)` — preloader, essays, lightboxes, Art Index, A11y dialog)
- **Primary Accent**: `#f6cea0` (`rgb(246, 206, 160)` — warm sand-gold headings, rosette frames, active toggles, pill outlines, links)
- **UI Ink & Neutrals**: `#FFFFFF` (primary copy & buttons), muted cool grey captions (note subtle contrast risk on `Royal Sphinxes` credit text inside `#252525` lightbox)
- **In-World Polychrome Accents**: Derived straight from archaeological pigment reconstruction (lapis blue, ochre gold, crimson column shafts, turquoise/emerald lotus friezes).

### Grid, Layout & Responsive Framing (`OBSERVED` + `VERIFIED`)
- Full-bleed `100% × 100%` viewport stage (`#252525`, `1440×900` desktop / `390×844` mobile, `0px` horizontal overflow).
- **Essays & Lightboxes**: Crisp 50/50 split museum monograph panels (`Imperial Iconography` scrolls **horizontally** on vertical wheel inside desktop!).
- **Art Index**: Horizontal gallery strip across `5` numbered categories (`01 Sculptures`–`05 Coins and Seals`), `4`-up card view on desktop (note bottom-right FAB overlap over card 4 caption!).
- **Mobile (`390×844`)**: Replaces right-edge dot rail with a peeking bottom-sheet drawer (`^ Bull Statues`) and converts the 3D overview map into a crisp swipeable 6-dot horizontal carousel (`0EJzBU`) over `Art Index` / `About` rows.

### Imagery & 3D Pipeline (`VERIFIED`)
- **Raw JSON 3D Scenes (NO Draco/glTF/KTX2/WASM!)**: `Overview.json` (`10.25 MB`), `Apadana.json` (`9.86 MB × 2`!), `GateOfAllNations.json` (`8.16 MB × 2`!).
- **Heavy WebP Lightmaps & Video**: `intro_masked.mp4` (**`26.09 MB`**!), `Mat_GroundPlane4k.webp` (`8.03 MB`), `Overview/LightMap.webp` (`4.38 MB`), `hadish_stairs.webp` (`4.18 MB × 2`!), `Apadana/LightMap.webp` (`3.35 MB × 2`), `HallOf100Columns/LightMap.webp` (`3.32 MB`), `apadana_stairs.webp` (`3.30 MB × 2`).
- **Real Museum Photography**: `22` `<img>` tags (plus `97` WebP textures fetched in session) sourced from Getty, Louvre, LACMA, and MFA Boston.

---

## 5. Motion and Interaction

| Effect / Interaction | Trigger & Timing (`OBSERVED` / `VERIFIED`) | Purpose | What Would Be Lost Without It |
|---|---|---|---|
| **Preloader % Counter** | Cold initial load (`0 → 50 → 64 → 100`, inline HTML `#252525`). | Masks eager download of heavy 3D scene JSONs/audio. | Blank screen during asset fetch (though switching to Draco GLB + lazy audio would slash load time!). |
| **Fog Recede & Aerial Citadel Approach** | Virtual scroll through Intro (`4` slides) → `ENTER` → flyover. | Builds time-travel anticipation before placing the visitor at human eye level at the Gate. | Hard-cutting straight into the Gate loses emotional scale and geographical orientation. |
| **Circular Rosette Present-Day Portal** | Click/tap portal beside `Bull Statues` (`past-present/5.webp`). | Connects speculative 3D polychrome reconstruction straight to physical archaeological proof. | Essential interpretive magic — without it, users might mistake the painted palace for pure fantasy. |
| **Live Cuneiform Line Highlight + Subtitles** | Click `"Audio — Listen to the translation"` at Trilingual Inscription (`steps/2P61DU`). | Synchronizes ancient carved script on the 3D wall with spoken translation & English captions. | One of the single best educational micro-interactions across all 9 sites — static audio text loses the spatial thrill of *reading the actual carved stone*. |
| **Horizontal Essay Scroll & Artwork Lightbox** | Click `"Imperial Iconography"` → wheel scrolls right → click glazed-brick artwork. | Mimics walking laterally past museum exhibition wall panels and stepping up to a vitrine plaque. | Standard vertical blog modal works functionally (and avoids scroll-direction surprise), though horizontal gallery framing is evocative. |
| **3D Isometric Site Map & Fog Chapter Transitions** | Top-right rosette menu (`1–6` pins) → `fogTransitionIn1080p.mp4`. | Gives effortless spatial mental model (`Current`/`Visited`/`To visit`) while masking scene swaps behind drifting Persian mist. | Without the 3D overview, users get lost between 6 rooms with no URL breadcrumbs. |
| **Achaemenid Empire Relief Map (`View Map`)** | Bottom-left globe button inside Menu (`Su0VHB`). | Grounds Persepolis geographically across modern borders (`Egypt` → `Iran` → `India`). | Text-only caption loses visceral appreciation of the empire's geographic reach *(needs a DOM/screen-reader equivalent!)*. |
| **Custom `"Discover"` Cursor Ring** | Pointer hover over 3D hotspots (`.custom-cursor-3y56vsA`). | Signals interactive hotspots in open 3D space. | **Currently actively harmful when stuck**: freezes on screen across menu jumps overlapping headlines/copy (`Apadana`, `Present-day Persepolis`, `About`). |

---

## 6. Copy

- **Voice (`OBSERVED`, `INFERRED` brand stance)**: Accessible museum curator — authoritative, scholarly, vivid, never dry or elitist. Uses inviting second-person staging (*"Imagine you're a dignitary during this time..."*), concrete historical specifics (*"111 steps"*, *"72 columns"*, *"twenty-three nations"*, *"around 550 BC"*, *"330 BC"*, *"Old Persian, Elamite, and Babylonian"*), and clear museum provenance citations.
- **Copy–Visual Labor Split (`OBSERVED`)**: On-scene overlays stay concise (1 short paragraph, `~30–45 words`) so monumental architecture always dominates; deep context lives progressively inside opt-in essays (`Imperial Iconography`), artwork plaques, and audio transcriptions.
- **Production Copy, Alt & Consistency Bugs (`VERIFIED` / `OBSERVED`)**:
  - Placeholder alt texts shipped live: **`alt="Alt description for bull statues ruins"`** (`past-present/5.webp`) and **`alt="Alt text"`** (`goldDaric.webp`).
  - Typos in alt/titles/prose: `"silver wine cupe"`, `"in a in gold ornamented scabbard"`, `"grapsing two lions"`, `"Pitcher (Oinoche)"` (vs URL `oinochoe`), `"Lion’s Heads"` (link) vs `"Head"` (heading), `"bull leaf protomes"`, `"465 B.C."` (vs `"BC"` everywhere else), `"day—wearing"` vs `"Persia — the"`.
  - Incomplete touch copy adaptation: Mobile adapts intro to `"Tap enter to continue"`, yet still says **`"Scroll to explore"`** (`O4wxFQ`) and **`"Click to reveal present-day view"`** (`JXfS2a`).

---

## 7. Build

- **Core Stack (`VERIFIED` via bundle strings)**: **Vue** (`vue-i18n-manager`) + **Webpack** (`vendors.js` `747 KB`, `app.js` `802 KB`, async chunk `1.js`), **GSAP 3.9.1** (`window.gsapVersions`) + **SplitText**, **Media.Monks `ScrollTracker`**, **WebGL 2.0** (`THREE.` error strings in `app.js`; raw JSON geometry — **no Draco, KTX2, glTF/GLB, WASM, or Web Workers**), **Web Audio API** (`26` XHR `.ogg` buffers + `1` `.mp3`), **Plausible** + **GTM** (`GTM-5ZQJW92`) + deprecated **GA3** (`analytics.js`). Agency: **Media.Monks**.
- **Network Totals (`VERIFIED`, full 6-room session, site-only)**: `170` resources (`0` failed `>=400` requests), **`159.7 MB` (`163,529 KB`) encoded**, **`48.3 MB` (`49,432 KB`) transferred** on cached reload (`74.7 MB` WebP textures, `37.8 MB` JSON scenes, `26.7 MB` `intro_masked.mp4`, `13.7 MB` `.ogg` audio, `11.7 MB` fog `.mp4`s). **Duplicate downloads** verified on `Apadana.json`, `GateOfAllNations.json`, `hadish_stairs.webp`, `Apadana/LightMap.webp`, and `apadana_stairs.webp`!
- **Console Errors & Warnings (`108` messages, `VERIFIED`)**: `4×` repeatable **`Uncaught (in promise)`** errors on every menu-to-room transition (`activateHotspot` ← `onHotspotMouseEnter` ← `drawLoop`), `vue-i18n-manager` missing key warnings (`"menu.language.null"`, `""`), GSAP missing-target/plugin warnings, and unstripped debug logs (`track [object Object]`, `[BULLET NAV ACTIVE]`).

---

## 8. Weaknesses

### Performance & Mobile Asset Waste (`VERIFIED`)
1. **Colossal `159.7 MB` Uncompressed Asset Footprint**: `intro_masked.mp4` alone is **`26.09 MB`**; raw uncompressed JSON 3D scenes total **`37.8 MB`**; `26` `.ogg` files (`13.7 MB`) queue eagerly right after load (`5,372 ms` critical chain); and `Apadana.json`, `GateOfAllNations.json`, `hadish_stairs.webp`, `Apadana/LightMap.webp`, and `apadana_stairs.webp` download **twice**.
2. **Zero Mobile Asset Downgrade (`390×844`, `DPR 2`)**: Mobile downloads the exact same `2k` dome, `4k` ground plane, and `1080p` fog videos and renders at full `2×` DPR (`780×1688`), risking mobile GPU/memory crashes.
3. **Render-Blocking Assets & Legacy Polyfills**: `5` render-blocking requests (`app.js`, `vendors.css`, `vendors.js`, `app.css`, `fast.fonts.net` with `no-store`) cost `222 ms` FCP/LCP; `vendors.js` carries `22.2 KB` of legacy Babel polyfills; `Maghfirea` declared twice; `0` `<link rel="preconnect">`; Art Index images omit `loading="lazy"`. *(Bright spots: initial cold loader `LCP = 238 ms`, `FCP = 240 ms`, `CLS = 0.00`, active WebGL **`56 FPS`** with `0` frames `>50 ms`!)*

### Bugs & Visual Polish Defects (`OBSERVED` / `VERIFIED`)
1. **Stuck `"Discover"` Custom Cursor Ring Across Every Room Jump (`Apadana`, `Palace of Xerxes`, `Southeastern Palace`, `Royal Treasury`, `Hall of 100 Columns`, `Present-day Persepolis`, `About`)**: Freezes on screen overlapping headlines and body copy (`"diversity of the"`, `"Special Thanks"`, `"Apadana"`).
2. **Repeatable `Uncaught (in promise)` Runtime Error**: Fires on every menu-to-room transition inside `activateHotspot` (`app.js:1:742518`).
3. **Art Index FAB Overlap (`steps/303`)**: Bottom-right circular Accessibility & Sound buttons sit directly on top of the 4th card's museum credit (`"Boston, Museum of Fine Arts"`).
4. **Subtle Scrim & Contrast Gaps**: White rosette `"1"` sits over busy colorful lotus tile frieze (`YROoDB`); thin white Close `×` over bright sky inside present-day ruins modal (`qxUNDN`); dimmed scroll-revealed quote in horizontal essay panel; white room titles sit over sunlit architecture with minimal scrim.

### Accessibility, Navigation & Security (`VERIFIED` + `OBSERVED`)
1. **Zero URL Deep-Linking**: `location.href` stays `https://persepolis.getty.edu/` across all 6 rooms, `Art Index`, `View Map`, and `About` — users cannot bookmark, share, or press browser Back to return to a monument!
2. **Broken `Escape` Handling & Modal Focus**: Pressing `Escape` closes **neither** the editorial essay overlay **nor** the Accessibility Options `role="dialog"`; ruin modal resets focus to `<main>`; artwork lightbox leaves focus *behind* the overlay; `"Close menu"` `aria-label` is misapplied to essays/audio/a11y dialogs.
3. **Missing Labels, SplitText Screen-Reader Breakage & Skip Link**: `0` skip links; right-edge POI dots (`20×20px`), present-day reveal portals, share links, and `<select>` Language control lack `aria-label` / `<label>`; SplitText breaks essay `<h1>` and lightbox `<h2>` into letter-by-letter announcements (`"I m p e r i a l..."`); `View Map` WebGL canvas has zero DOM text/legend equivalent; Art Index inverts `<h3>` before `<h2>`.
4. **Undersized Mobile Touch Targets**: `Accessibility` and `Sound` buttons shrink to **`30×30 px`**, and 4 mobile menu links are **`360×30 px`** (`< 44×44 px`).
5. **External Link Hygiene**: All `target="_blank"` links miss `rel="noopener noreferrer"`, and `http://numismatics.org/collection/1977.158.11` uses unencrypted `http://`.

*(Standout accessibility positive: **`prefers-reduced-motion: reduce`** is actively detected in JS and automatically enables the built-in `Reduce Motion` toggle (`aria-pressed="true"`), zeroing CSS transition durations with zero stuck-hidden text — though baseline `@media (prefers-reduced-motion)` CSS is absent.)*

### Spectacle That Hurts (`OBSERVED` / `VERIFIED` / `INFERRED`)
- **Custom Cursor Overlay Without State Cleanup**: Adding a `"Discover"` ring over 3D hotspots feels refined only while moving — failing to hide/reset it on route swaps turns a decorative cue into persistent text-blocking graffiti across every remaining chapter and credits screen.
- **Uncompressed 3D JSON + Upfront 26-File Audio Queue**: Delivering an extraordinary reconstruction without Draco/KTX2 compression, duplicate-fetch caching, or per-room lazy loading bloats the site to `159.7 MB` — shutting out bandwidth-constrained students and mobile devices across the exact global audiences the 8-language selector tries to serve.

---

## 9. Reusable Principles vs. Signature Elements

### Reusable Principles (Transferable Craft Rules)
1. **Anchor Spectacle in Human Scale & Real-World Proof** (`OBSERVED`): Pairing translucent human silhouettes beside towering columns and circular present-day ruin portals beside 3D reconstructions keeps spectacle grounded in truth rather than fantasy.
2. **Synchronize Audio With Spatial Highlights on the Artifact Itself** (`OBSERVED`): Highlighting the exact lines of cuneiform on the 3D stone wall in sync with spoken narration and captions transforms passive listening into unforgettable active reading.
3. **Build First-Class Inclusive Controls Into Immersive Worlds** (`VERIFIED`): Auto-detecting `prefers-reduced-motion: reduce` into a user-visible `Reduce Motion` switch alongside `High Contrast`, `Larger Text`, `No Dragging`, and 8 languages sets a gold standard for public/cultural WebGL sites — *as long as CSS baselines, `Escape`, focus restoration, and `44×44 px` targets finish the job*.
4. **Always Sync Custom Cursors to Route Lifecycle & Never Ship Without Deep-Linking** (`VERIFIED`): Reset custom cursor state on every route/overlay change, and push hash/path URLs per chapter so visitors can bookmark, share, and use the browser Back button.
5. **Compress & Stream 3D Assets for Global Audiences** (`VERIFIED`): Never ship raw JSON meshes (`37.8 MB`) or 26 eager `.ogg` files (`13.7 MB`) or skip mobile LODs — Draco/Meshopt GLB + KTX2 + per-room lazy loading protect the very international mobile audience the project celebrates.
6. **Audit Editorial Alt Text, Typos & Touch Terminology Before Launch** (`VERIFIED`): Placeholder strings (`"Alt text"`, `"Alt description..."`), typos (`"cupe"`, `"grapsing"`), and desktop-only `"Click"`/`"Scroll"` copy on phones undermine museum-caliber credibility.

### Signature Elements (Belonging Exclusively to Persepolis Reimagined — Do Not Copy)
- The **Achaemenid lotus-rosette portal, chapter wreath, map pin, and menu icon system** rendered in sand-gold `#f6cea0` over matte charcoal `#252525`.
- The **`Maghfirea` + `Sabon Next` + `Graphik`** typographic triad paired with painted polychrome bull statues & Apadana columns.
- The **3D isometric citadel overview menu** (`Current`/`Visited`/`To visit` pins) + **Achaemenid Empire relief map**.
- The **live-highlighted trilingual cuneiform wall audio** and **fog-curtain Persian palace transitions**.
