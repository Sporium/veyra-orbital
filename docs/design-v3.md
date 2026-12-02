# VEYRA ORBITAL: Design addendum v3 ("Horizon Scale")

Status: addendum to `docs/plan.md` v2 (approved). Author: architect. Date: 2026-12-02.
Trigger: the human asked for a site that is "very cool, at the level of landonorris.com". The brief still asks for "premium, calm and cinematic" at the arianatmar.com / linear.app / stripe.com level.

**Precedence.** Where this file conflicts with the plan's Design System, Storyboard, Motion language or §10, this file wins. Everything else in `plan.md` stands: the API, the contract, the transaction, the checkpoints, the never-cut list and Q6 = C.

**Reference rule.** landonorris.com sets the bar for *craft*: confident scale, a mood-setting intro, a strong cursor, physical transitions and signature micro-interactions. It is not the source for any look. Do not copy any of its traits: no neon or lime accent, no hand-drawn signature or scribble overlays, no 3D character or helmet-style hero object, no sticker or collage aesthetic, and none of its layouts, copy or assets. Every effect below comes from our own world: horizon, instruments, altitude and sunrise.

---

## 1. Concept: "Quiet altitude", with a bold layer called **Horizon Scale**

"Quiet altitude" stays the emotional base: an observation deck, black space, one warm line of light, nothing bouncing. **Horizon Scale** is the bold layer on top of it: poster-sized words, full-bleed light and precise instruments.

How calm and bold coexist (the rule every section follows):
1. **The pacing is calm and the scale is bold.** Few things move at once, and they move slowly, but what moves is huge: single words up to 25vw, and a horizon that spans the screen.
2. **Precision makes the scale feel expensive.** Every big gesture is paired with a small exact detail: a mono readout, a hairline tick or a tabular number that settles.
3. **Light is the only loud thing.** The accent stays rare at rest, but at four moments sunrise floods the whole frame and then withdraws.
4. **Motion is physical, but there is no gravity.** Things have inertia and momentum, decelerate on expo curves and never overshoot or bounce.
5. **The bold layer can be switched off.** Each bold effect sits on top of a calm version that already works, and `?calm=1` or reduced motion leaves only that calm version.

---

## 2. Typography at poster scale

### 2.1 Font files and axes (overrides plan's Typography list where they differ)

| Role | Family / package | Axes used | Default settings |
|---|---|---|---|
| Display serif | `@fontsource-variable/newsreader` **opsz build** (`opsz.css` + `opsz-italic.css`, Latin) | `opsz` 6–72, `wght` 200–800 | `font-optical-sizing: auto`. Poster and display sizes force `font-variation-settings: "opsz" 72`. Weights: 300 for display, 200 for poster words at rest, 340 for titles. Italic is only for single emphasised words, at 300. |
| Text / UI | `@fontsource-variable/geist` (Latin) | `wght` 100–900 | 400 for body, 500 for UI labels and buttons, 600 is rare. Footer wordmark animates `wght` 200–800 (§5, item 13). |
| Instrument | `@fontsource-variable/geist-mono` (Latin) | `wght` 100–900 | 450 for telemetry, 500 for buttons in mono, always uppercase. `font-variant-numeric: tabular-nums slashed-zero`. |

**Tracking (letter-spacing):**
- Poster: `-0.045em`
- `display-hero`: `-0.035em`
- `display-l`: `-0.025em`
- `display-m`: `-0.015em`
- `title`: `-0.01em`
- Geist body: `0`
- Geist ≥ 20 px: `-0.01em`
- Mono labels: `+0.08em`
- Wordmark: `+0.3em`

**Leading (line-height):**
- Poster: `0.82`
- `display-hero`: `0.86`
- Other tokens as in the plan

**Preload:** only the Newsreader roman opsz+wght Latin woff2 and Geist Latin woff2. The italic and Geist Mono load with `swap`. The plan's 90 KB preload budget still holds. If the Newsreader roman file is over 60 KB, commit 45 subsets it with `pyftsubset` to Basic Latin plus typographic punctuation, keeping both axes.

**Fallback metrics** (`styles/fallbacks.css`, generated once, committed):
- A dev-only script, `scripts/font-fallbacks.mjs`, uses `@capsizecss/metrics` plus `@capsizecss/core` `createFontStack`. It writes `@font-face` fallbacks with `size-adjust`, `ascent-override`, `descent-override` and `line-gap-override`.
- The fallback pairs are:
  - Newsreader to `Georgia`, then `"Times New Roman"`
  - Newsreader Italic to `Georgia Italic`
  - Geist to `Arial`, then `Helvetica`
  - Geist Mono to `"Courier New"`, then `Menlo`
- Acceptance: a 375 and 1440 screenshot of the hero h1 overlaid in fallback and webfont shows less than 2 px drift per line, and CLS stays below 0.02.

### 2.2 Fluid scale additions (added to `tokens.css`; the plan's tokens remain)

| Token | Size | Use |
|---|---|---|
| `display-poster` | `clamp(4.5rem, calc(160vw / var(--chars, 7)), 30rem)` | Single words: chapter words (`Launch.`, `Orbit.`, `Station.`, `Return.`), `Above.` in the Earth section and `Seen.` in the final CTA. Set `--chars` inline to the word length so every word fills about 80% of the viewport width. At 7 characters that is about 22.8vw, and it is capped at 25vw for words of 6 characters or fewer. |
| `display-hero` | `clamp(3.5rem, 0.6rem + 12.5vw, 15rem)` | The hero h1 on three lines: `Seven days` / `*above*` / `everything.`. The middle line is indented to column 4 on desktop and column 2 on mobile. This replaces `display-xl` for the hero. |
| `display-band` | `clamp(3rem, 9vw, 11rem)` | Marquee band (§5, item 6) |
| `mono-xs` | `0.6875rem` | Ruler ticks and corner readouts |

Poster words may bleed past the right margin, up to 6vw beyond it. The section sets `overflow-x: clip`, never `hidden`, so `position: sticky` keeps working. Words never bleed on the left edge, because the reading start must stay intact.

### 2.3 Kinetic type techniques (the only allowed ones)

These override the plan's "line stagger only, no per-letter" rule, but only within the limits below.

1. **Per-character mask reveal.** Only for `display-poster` words.
   - GSAP `SplitText` (free since GSAP 3.13), loaded in the `fx` chunk, with `aria: "auto"` so screen readers read the word.
   - Characters rise `yPercent 110 → 0` inside a clip line, with an 18 ms stagger, 900 ms each, on `--ease-poster`.
   - At most 12 characters per word and 4 split words in the DOM at once. Split after `document.fonts.ready`.
   - **The hero h1 is never split.** It keeps CSS line masks only, so the LCP element is never rewritten.
2. **Line masks.** All other headings, as in the plan, with a 70 ms line stagger.
3. **Outline to fill swap.** Poster words render twice.
   - The bottom copy is outlined: `color: transparent; -webkit-text-stroke: 1px rgb(236 230 218 / .55)`, marked `aria-hidden`.
   - The top copy is the filled real text, clipped by `clip-path: inset(0 calc(100% - var(--fill)) 0 0)`.
   - `--fill` is scrubbed from 0 to 100% over the first 60% of the chapter.
   - **Resting state is always filled.** An outline is never the only visible state of meaningful text (contrast).
4. **Weight scrub.** A chapter word's `wght` goes 200 → 420 over the same span, through `font-variation-settings`.
   - Desktop, full motion level only. One word at a time.
   - Cost: one line relayout per frame. This is first in line to be cut (B1).
5. **Scroll-velocity skew.**
   - `skewY = clamp(lenis.velocity * 0.12, -3, 3)` degrees, lerped back at 0.12 per tick.
   - Applies only to poster words and the marquee band. Transform only.
   - Off on touch devices, because native touch velocity is noisy.
6. **Velocity-coupled marquee.** See §5, item 6.
7. **Glyph scramble.** Mono text only, so widths never shift. See §5, item 4.

Forbidden:
- Splitting body copy.
- Animating `letter-spacing`.
- Per-character animation on more than one element at a time.
- Rotating text.
- Any text animation on `/reserve` form labels.

---

## 3. Intro / boot sequence ("Instrument boot")

Principle: **the LCP text paints first and is never hidden.** The boot happens around the h1, not in front of it. There is no full-screen loader, no percentage counter and no gate.

To make this deterministic without JS, `build/prerender-hero.tsx` now prerenders a **HeroStage** into `index.html`. This overrides the plan, which prerendered only `HeroCopy`. HeroStage contains:
- the h1, subline, CTAs and tag;
- the limb SVG (static paths only);
- the horizon hairline;
- four corner telemetry readouts;
- the flood element.

The whole boot is CSS keyframes in the critical CSS. JS adds only the starfield canvas, the scroll-out and the hand-off. The `index.html` budget rises from 8 KB to **12 KB gz**.

**Counters without JS.** They use `@property --alt { syntax: '<integer>'; inherits: false; initial-value: 0 }`, animated in a keyframe. The value is shown through `counter-reset: alt var(--alt)` and `::after { content: counter(alt) }`. This works in Chrome, Safari 16.4+ and Firefox 128+. Older browsers just show the final value through a static fallback `content`.

**New easing tokens:**
- `--ease-poster: cubic-bezier(0.19, 1, 0.22, 1)` (expo-out, sharper than drift)
- `--ease-aperture: cubic-bezier(0.83, 0, 0.17, 1)` (expo in-out)
- `--ease-settle: cubic-bezier(0.22, 1, 0.36, 1)` (quint-out, for numbers landing on a value)

| Time (ms) | Layer | What happens | Easing | Tech |
|---|---|---|---|---|
| 0–120 | page | Void. Static grain. Nothing moves. | — | HTML |
| 120–620 | horizon hairline | A 1 px `--color-terminator` line at 62% of the viewport height draws from the centre outward (`scaleX 0 → 1`). This is the first visible event: the instrument switches on. | `--ease-poster` | CSS |
| 150–1100 | h1 | Line masks, unchanged from the plan (line 1 from 150, line 2 from 230, line 3 from 310). | `--ease-drift` | CSS |
| 300–1500 | corner readouts | `ALT 000 → 408 KM` (top-left), `VEL 0.00 → 7.66 KM/S` (top-right, two integer counters), `ORBIT 92 MIN` (bottom-left, static), `T− 4Y 103D` (bottom-right, static text from the build date to 14 Mar 2031). Each fades in over 200 ms, then the counter runs. | `--ease-settle` | CSS `@property` |
| 400–1500 | aperture | The hairline opens into the limb: the limb group goes from `clip-path: inset(50% 0 50% 0)` to `inset(0)` and from `translateY(12vh)` to `0`, while the atmosphere rim brightens from 0.3 to 1. | `--ease-aperture` | CSS |
| 900–1900 | sunrise | The plan's sweep along the limb (stroke-dashoffset plus radial bloom). | `--ease-orbit` | CSS |
| 1100–2400 | flood (bold moment 1 of 4) | The shared `.flood` element rises: opacity 0 → 0.38 at 1500 ms, then settles to 0.10 by 2400 ms. Its gradient is anchored below the limb. | `--ease-drift`, then `--ease-exit` on decay | CSS |
| 1200–2000 | subline, CTAs, tag | Fade-up, unchanged from the plan. | `--ease-drift` | CSS |
| 2000–2600 | hand-off (JS, optional) | If the `fx` chunk is ready, the four corner readouts fly into their slots on the altitude ruler (§5, item 8) with a GSAP clip-and-translate, 600 ms. If JS is late, the readouts dim to 0.5 at 2600 ms through CSS, and the ruler appears without the hand-off. | `--ease-orbit` | GSAP |

**After the boot:**
- The limb breathes on an 8 s loop (plan).
- The starfield (canvas) fades in from 600 ms once JS mounts.

**Repeat visits:**
- An inline 200-byte head script sets `html[data-intro="short"]` when `sessionStorage.veyraIntro` exists.
- The short intro removes the counters' run (final values appear) and compresses the whole thing to 700 ms.
- Add the script's sha256 to the CSP `script-src` in `public/_headers`.

**Reduced motion** (CSS media query): the final frame only, with a 300 ms opacity fade. The counters show final values, and there is no flood and no hand-off.

**Calm:** the same timeline, but the flood peak is capped at 0.12 and there is no hand-off flight.

---

## 4. Custom cursor system

**Scope:**
- Desktop only, behind `(hover: hover) and (pointer: fine)`.
- Motion level `full` only. It is off in `calm` and `reduced`, and off on `/reserve` form fields.
- The native cursor is hidden with `html[data-cursor-on] { cursor: none }`. It is restored on `input, textarea, select, [contenteditable]` and inside `<dialog>` forms.

**DOM:**
- One fixed root `#cursor` (`aria-hidden`, `pointer-events: none`) holding two children:
  - `.dot`: 6 px, bone
  - `.ring`: 36 px, 1 px border `line-strong`, plus a mono label slot
- Positioning uses only `transform: translate3d()`.
- `mix-blend-mode: difference` is allowed on `.dot` only. Never on large elements, and never over WebGL.

**Loop:**
- One `pointermove` listener writes the target x/y.
- One subscriber on **`gsap.ticker`** (the same rAF that Lenis uses) moves the elements:
  - the dot snaps to the target with lerp 1;
  - the ring follows with lerp `1 - exp(-dt / 70ms)`.
- No per-element listeners. State comes from event delegation: `pointerover` finds `closest('[data-cursor]')` and sets `#cursor[data-state]`.
- The ticker callback no-ops when the pointer is idle for more than 2 s or the document is hidden.

| State | Trigger (`data-cursor`) | Look | Transition |
|---|---|---|---|
| `default` | none | 6 px dot + 36 px ring | — |
| `link` | `a, button` without an explicit state | The ring shrinks onto the element: it scales to 1.6 and fills with `bone/8%`. The dot hides. | 220 ms `--ease-ui` |
| `view` | cabin cards | A 96 px ring with the mono label `VIEW`; the dot hides | 300 ms `--ease-drift` |
| `drag` | cabin gallery track | A 72 px ring with `DRAG` and two hairline chevrons. On pointerdown it scales to 0.85. | 220 ms |
| `rotate` | Earth canvas | A 72 px ring with `ROTATE` and an orbital arc that spins with drag velocity | 220 ms |
| `disabled` | `[aria-disabled=true]`, sold-out cards | The ring turns `dust` with a hairline diagonal slash | 120 ms |
| `text` | inputs | The custom cursor hides and the native I-beam shows | 120 ms |

**Cost:** 2 composited layers and about 0.1 ms per frame. Implementation: `components/fx/Cursor.tsx` plus `lib/fx/cursor.ts`, in the `fx` chunk.

**Fallbacks:**
- Touch, reduced motion and calm get the native cursor.
- If the `fx` chunk fails, the native cursor stays, because `data-cursor-on` is set only after the chunk mounts.

---

## 5. Signature interactions (14)

Format for each item: trigger · behaviour · timing · implementation · perf cost · reduced motion · mobile. "Full only" means the item is off in `calm`.

1. **Instrument boot** (hero). Trigger: first paint.
   - Behaviour: §3.
   - Timing: 2.4 s, or 0.7 s on repeat visits.
   - Implementation: CSS in `index.html`, with a GSAP hand-off.
   - Cost: near zero. The CSS animates opacity, transform and clip-path, and the counters repaint about 20 small text nodes.
   - Reduced motion: final frame. Mobile: same, with the corner readouts reduced to ALT and T−.

2. **Custom cursor.** Trigger: pointer.
   - Behaviour: §4.
   - Implementation: `gsap.ticker`.
   - Cost: low.
   - Reduced motion: off. Mobile: none.

3. **Magnetic CTAs.** Trigger: pointer within the button's rect plus 24 px.
   - Behaviour: the pill translates toward the pointer by `0.25 × offset`, capped at 10 px. Its label moves an extra 0.5×, giving an inner parallax.
   - On leave, it returns over 600 ms on `--ease-drift`. Press: scale 0.97 for 120 ms.
   - Implementation: delegated listener plus a ticker lerp of 0.18, in `fx`.
   - Cost: low.
   - Reduced motion and calm: hover colour only. Mobile: press scale only.
   - Applies to `Reserve a seat` (nav, hero, final CTA) and the tier CTAs only.

4. **Nav glyph scramble.** Trigger: `pointerenter` or `focus-visible` on nav links, the wordmark and ruler labels.
   - Behaviour: the mono characters cycle through `0123456789ABCDEF·/` and resolve left to right with a 30 ms stagger, 320 ms total. It runs once per hover.
   - The visible text is an `aria-hidden` duplicate, and the link keeps its accessible name.
   - Implementation: a 40-line util, `lib/fx/scramble.ts`, that writes `textContent` on the ticker.
   - Cost: low.
   - Reduced motion and calm: none. Mobile: none.

5. **Poster word reveal.** Trigger: chapter or section enters 70% of the viewport.
   - Behaviour: per-character masks (§2.3, 1), then outline to fill scrubbed (§2.3, 3), then the weight scrub (full, desktop only), with velocity skew.
   - Implementation: GSAP `SplitText` plus ScrollTrigger.
   - Cost: medium with the weight scrub, low without it.
   - Reduced motion: a filled static word with a 200 ms fade. Calm: line mask plus fill, no weight and no skew.
   - Mobile: character reveal and fill, no weight scrub and no skew.

6. **Velocity marquee band.** Trigger: always on while in view.
   - The band sits between Manifesto and Journey and again above the footer.
   - Content: `SEVEN DAYS · SIXTEEN SUNRISES A DAY · 408 KM · TWELVE GUESTS ·` in Newsreader italic `display-band`, outlined. One filled word passes the centre column.
   - Speed: a base of 40 px/s, plus `|lenis.velocity| × 6` px/s, capped at 600 px/s. The direction follows the scroll direction, and the band eases back to base over 800 ms.
   - Implementation: two copies of the track. `translateX` modulo the track width on `gsap.ticker`. An IntersectionObserver pauses it offscreen.
   - Cost: low (one layer).
   - **It pauses on hover or focus and with the global Motion toggle (WCAG 2.2.2).**
   - Reduced motion: static, centred, filled. Calm: constant 24 px/s, no coupling.
   - Mobile: constant 30 px/s, no coupling.

7. **Pinned journey depth stack.** Trigger: scroll.
   - Behaviour: the 400 vh pin from the plan, now a 5-layer parallax driven by `journeyState(p)`:
     - L0: graded NASA photo plate at 0.35× parallax, with a `scale 1.08 → 1.0` push per chapter.
     - L1: code sky and limb gradients.
     - L2: a code silhouette (capsule, station) at 1.0×.
     - L3: poster word at 1.25×, with skew.
     - L4: mono HUD at 0×.
   - Chapter changes use a clip-path wipe of the plate (`inset(100% 0 0 0) → inset(0)`, 900 ms, `--ease-aperture`), triggered rather than scrubbed, so it never parks half-wiped.
   - Implementation: GSAP ScrollTrigger. Transforms only. `will-change` is set only while the section is pinned.
   - Cost: medium. Budget 4 composited layers plus one wipe at a time.
   - Reduced motion: the plan's four frozen panels, now with plates.
   - Mobile: 3 layers (L0, L2, L4), 280 vh, and the poster word is static per chapter.

8. **Altitude ruler (progress and nav).** Trigger: scroll and click.
   - A fixed right-edge vertical ruler (`nav aria-label="Sections"`) from 0 KM at the top of the page to 408 KM at Station and Earth, then back to 0 at Return and Footer. This reads as the journey's altitude profile, not as a page percentage.
   - Minor ticks every 2% of scroll. Labelled majors for each section, as real links (`HERO`, `JOURNEY`, `STATION`, `EARTH`, `MISSIONS`, `FAQ`).
   - A bone needle with a live `ALT` readout in `mono-xs`.
   - Clicking a label calls `lenis.scrollTo(target, { duration: 1.6, easing: easeInOutExpo })`, and the needle glides.
   - Implementation: ScrollTrigger progress, with the readout updated on the ticker.
   - Cost: low.
   - Reduced motion: native anchor jumps, with the needle updated on scroll end.
   - Mobile and below 1024 px: a 2 px top hairline progress bar in `bone/40`, without labels (the nav menu covers navigation).

9. **Sunrise flood** (bold moments 2 and 3 of 4; the intro is 1 and success is 4).
   - One shared fixed `.flood` element: `radial-gradient(ellipse 120% 80% at 50% 115%, terminator 0.9, terminator-deep 0.45 at 40%, transparent 72%)`.
   - It animates only `opacity` and `transform: translateY`.
   - Trigger points:
     - Journey ch. 02 at p = 0.32, forward only: rise 1400 ms on `--ease-drift`, hold 200 ms, recede 1600 ms on `--ease-exit`.
     - Final CTA entering 50% of the viewport: rise and settle at 0.14 (the documented exception, §6).
   - Cost: low (one layer, no blur filter).
   - Reduced motion: none. Calm: peak 0.12. Mobile: same as desktop.

10. **Cabins drag gallery.** Trigger: scroll, drag, keys.
    - A horizontal track of three 70vw-wide (desktop) cabin panels with interleaved mono spec strips.
    - Native `overflow-x: auto` with `scroll-snap-type: x proximity`, which gives keyboard, trackpad and touch for free.
    - Desktop pointer-drag adds momentum: release velocity decays with `v *= exp(-dt / 325ms)`, rubber-bands at the ends at 0.35×, and then snaps.
    - Implementation: `gestures` skill approach, transform-free (writes `scrollLeft` on the ticker).
    - Cost: low.
    - Reduced motion: no momentum, snap is instant. Mobile: native scroll-snap with 86vw peeking cards.
    - **No second pinned section.** Only the journey pins.

11. **Window view.** Trigger: click a cabin panel (cursor `view`).
    - The panel's window shape (code: rounded rect, porthole or dome) expands into a full-bleed native `<dialog>` (`showModal`, Esc closes, focus returns to the card).
    - Expansion: `clip-path: inset(<card rect> round 2px) → inset(0)`, 900 ms on `--ease-aperture`. GSAP core only, no Flip plugin.
    - Inside:
      - The graded NASA Earth plate drifts slowly under the window frame (pointer parallax of 12 px, full only).
      - The cabin spec appears in mono.
      - The poster name.
      - `Reserve Meridian` (magnetic).
    - Close plays the reverse in 600 ms on `--ease-exit`.
    - Cost: medium during the 900 ms, then idle.
    - Reduced motion: an instant open with a 200 ms fade. Mobile: a full-screen sheet rising from the card (`translateY`), with swipe-down to close (`gestures`).

12. **Earth: inertia, dawn under the cursor, viewpoint glides.**
    - Drag: 1:1 tracking, then inertia with `ω *= exp(-dt / 350ms)` and a clamped polar angle.
    - Dawn: when the pointer hovers the canvas without dragging (full only), the sun-direction uniform eases toward the pointer x within ±30° of the base. The terminator band visibly follows the cursor. It returns to base 2 s after the pointer leaves.
    - Viewpoint chips: a camera glide of 1400 ms on `--ease-orbit`, on a great-circle slerp plus a 6% dolly-out and back.
    - Implementation: R3F uniforms and the camera. `frameloop="demand"` with `invalidate()` while anything is moving.
    - Cost: high, but already budgeted in the plan. Dawn adds 0.
    - Reduced motion: the plan's static fallback. Mobile: drag and inertia, no dawn-follow, and the chips glide.

13. **Footer wordmark.** Trigger: pointer over the footer band.
    - `VEYRA ORBITAL` in Geist at `display-poster` (`--chars: 13`), bleeding at the bottom edge and cropped by 18% (an oversized crop).
    - Per-letter `wght` follows pointer proximity: 200 at a distance, up to 800 under the pointer, with a falloff radius of 22vw.
    - Implementation: SplitText chars plus a ticker. Updates are skipped when the pointer is still.
    - Cost: medium (layout of one line), only while the pointer moves.
    - Reduced motion, calm and mobile: static at weight 300.

14. **Route transition** (landing ↔ `/reserve`).
    - React Router `<Link viewTransition>` → `document.startViewTransition`.
    - Root animation: the new page is revealed by `clip-path: inset(100% 0 0 0) → inset(0)` from the bottom, 800 ms on `--ease-aperture`. A 1 px terminator hairline element (`view-transition-name: horizon-line`) rides the clip edge, and the old page dims to 0.4 and translates −4vh.
    - Shared element: the clicked CTA gets `view-transition-name: reserve-cta`, assigned on click only so names stay unique, and morphs into the `/reserve` step header pill. Tier CTAs morph into the summary's cabin block instead.
    - Fallback where View Transitions are unsupported: a GSAP overlay with the same horizon wipe, 700 ms.
    - Back navigation plays it top-down.
    - Cost: low.
    - Reduced motion and calm: a 200 ms crossfade. Mobile: same as desktop at 600 ms.

**Form micro-interactions** (on `/reserve`; they belong with item 14 and are described in §8 rather than counted as an extra item):
- Input focus glow: the border goes to `line-strong`, and a 1 px terminator underline draws from the left in 220 ms.
- No error shake. Errors get a `danger` underline and an icon fade in 160 ms.
- Departure pips light up on hover.
- The selected cabin's radio card draws its window shape (an SVG stroke, 500 ms).
- Success "launch": §8.

**No audio and no vibration.** "Haptic" feedback is visual: a 1-frame hairline flash at 60% bone on snap events (ruler snap, gallery snap, step change).

---

## 6. Colour and light

- **Tokens:** unchanged from the plan, with one addition: `--color-flare: #F6D9B0`. It is a highlight stop *inside light phenomena only* (flood core, sunrise bloom, re-entry plasma) and never a UI colour.
- **No secondary accent.** A second hue would compete with the one idea (sunrise on black). `--color-atmos` stays restricted to the Earth and the orbit track.
- **The 5% rule, defined so QA can measure it:** pixels whose colour is within the terminator family at ≥ 40% alpha cover ≤ 5% of the viewport **at any scroll position where nothing is animating**.
- **Exceptions:**
  - The four flood moments (intro peak, Journey ch. 02, window-view open, success) may reach 35–40% *while animating* and must settle within 2.5 s.
  - The final CTA may rest at up to 15%, documented as the closing image.
  - The flood is never scrubbed, so it can never park at the peak.
- **Confident accent use** (allowed and wanted):
  - the filled primary CTA (void text on terminator, ≥ 8:1);
  - the horizon hairline;
  - the ruler needle when it reaches 408 KM;
  - the active step in `/reserve`;
  - poster-word halation during the flood (`text-shadow: 0 0 48px rgb(232 166 94 / .22)`, static, never animated).
- **Grain:**
  - A static SVG noise tile at 3% on desktop and 2% on mobile, `position: fixed`, `pointer-events: none`, above content and below the cursor.
  - **Never animated.** It is not applied over the Earth canvas (`isolation` on the Earth section), to avoid shimmer.
- **Halation:**
  - Implemented only as pre-blurred radial gradients on their own elements.
  - `filter: blur()` and `backdrop-filter` are never animated.
  - The nav's `backdrop-filter` turns off while the Earth section is in view (it would composite every frame over WebGL).
- **NASA plates (Q6 = C) use the plan's single `grade.json`**, with these changes:
  - Saturation is −35% instead of −15%, so real photos sit in the brand's palette.
  - A 14% warm split-tone instead of 8%.
  - A vignette of 22%.
  - The plates are Earth and sky only (see §10), so no recognisable NASA hardware appears.

---

## 7. Layout: breaking the grid, with rules

- **Base:** the plan's 12-column grid stays. Breaking it is allowed only in these five ways:
  1. **Bleeds.** Poster words bleed right by up to 6vw. Photo plates are full-bleed. The footer wordmark is cropped at the bottom edge.
  2. **Overlaps.** A poster word may overlap a plate or a card by 1–2 columns. Text over a photo needs a 3:1 contrast check against the plate's lightest crop region. Large type uses `bone`, and a local scrim (a gradient from void at 60% to 0) is added if the check fails.
  3. **Oversized crops.**
     - Window views and plates are cropped so that the horizon sits on the lower or upper third, never centred.
     - The Earth sphere is 140% of the viewport width on mobile and 85vh tall on desktop, cut by the section edge.
  4. **Sticky labels.** Each section's mono label (`02 / THE STATION`) is `position: sticky; top: 96px` inside its section, in the left margin column on desktop and above the title on mobile.
  5. **Offset type.** Multi-line display headings are indented per line, on a 3-step ladder (columns 1, 4 and 2), never randomly.
- **Section transitions** (three kinds, used where listed in §8):
  - **Wipe.** The next section's background enters by `clip-path: inset(100% 0 0 0) → inset(0)`, scrubbed over the first 40 vh. Used for Journey → Station and Station → Earth.
  - **Sheet.** The previous section, `position: sticky`, scales 1 → 0.96 and dims to 0.5 while the next section scrolls over it like a sheet. Used for Experiences → Earth and Missions → FAQ. Desktop only; mobile does a plain scroll.
  - **Horizon line.** A 1 px hairline divider draws in from the centre (`scaleX`), and the mono label scrambles. This is the default between other sections.
- Reduced motion: all transitions become plain scroll with 200 ms fades.

---

## 8. Section-by-section upgrade

Developers invoke the listed skills before building and record them in the `Skills:` trailer. All named skills exist in `~/.claude/skills`, except `frontend-design`, which is a plugin. `motion-graphics` is a HyperFrames *video* skill. Do not use it to build the site; it may be used only for the demo video's title card.

| Section | What changes vs plan storyboard | Invoke before building |
|---|---|---|
| **Hero** | The HeroStage prerender (h1, limb SVG, hairline, readouts, flood) and the §3 boot timeline. The h1 moves to `display-hero` on three indented lines. The starfield gets pointer parallax (cut-first, plan item 3). Scroll-out: the three h1 lines leave at 0.6×, 0.8× and 1.0× scroll speed with a −3° to 3° velocity skew, the limb sinks 20 vh, and the corner readouts have already handed off to the ruler. The primary CTA is magnetic. | `choreograph`, `animate`, `apple-design`, `animation-performance`, `frontend-design` |
| **Manifesto** | The paragraph stays at `display-m` with its word-opacity scrub. Added: one poster word, `Look.`, after the last sentence, filling on scroll. Below it, the telemetry line counts up (JS, on enter, 1200 ms on `--ease-settle`). Then the first velocity marquee band. | `find-animation-opportunities`, `animate`, `emil-design-eng` |
| **Journey 01 Launch** | Plate L0: a graded NASA photo of dusk over the ocean from orbit, pushed in. The spaceport and capsule are **code** silhouettes (hairline-edged dark shapes with rim light from a gradient), with the exhaust bloom in code. The poster word `Launch.` gets the character reveal and fill. The HUD ALT counts 0 → 100 km, and a Kármán hairline crosses at p ≈ 0.22 with a hairline flash. | `choreograph`, `animate`, `animation-performance` |
| **Journey 02 Orbit** | Plate: an orbital sunrise over the limb. Flood moment 2 at p = 0.32. `Orbit.` fills while VEL climbs to 7.66. The stars layer moves at 0.15×. This is the boldest chapter. | `choreograph`, `animation-performance`, `review-animations` |
| **Journey 03 Station** | Plate: daylight ocean and clouds, nadir-oblique. The station is a code silhouette drifting at 1.0× over the plate at 0.35×, giving visible depth. The docking reticle (mono, hairline) closes with a 1-frame flash on dock. `Station.` fills. | `choreograph`, `animate`, `animation-performance` |
| **Journey 04 Return** | The plate wipes to night with city lights and aurora. Re-entry plasma (code, with `flare` in its core) is masked to the capsule. The capsule-with-chutes silhouette is code. `Return.` fills in reverse (right to left), signalling descent. The ALT needle on the ruler runs down to 0 alongside it. | `choreograph`, `animate`, `improve-animations` |
| **Station / cabins** | Replaces the plan's three-card grid with the §5-10 drag gallery: 70vw panels. Each panel is a **code room** (hairline plan outline, warm-to-cool code gradient light) with a window shape (porthole, wall or dome) that shows a crop of a graded NASA Earth plate (reused files, no new bytes). The poster cabin name, the specs in mono and the from-price follow. Click opens the §5-11 window view. Cursor `drag` on the track, `view` on the panels. Wipe transition in. | `apple-design`, `emil-design-eng`, `gestures`, `find-animation-opportunities` |
| **Experiences** | Six tiles become a typographic list of six rows: a serif title at `title`, a mono index (`01`–`06`) and a one-line description. On hover or focus, a row reveals a 4:3 graded NASA crop that follows the pointer (`translate3d`, lerp 0.15, max 1 image in the DOM). Night Pass uses the aurora crop and the others reuse plates. Touch: no image follow, with a static thumbnail on the right of each row. The plan's SVG glyphs (cut-first 6) are dropped in favour of this. Sheet transition out. | `emil-design-eng`, `find-animation-opportunities`, `animate` |
| **Earth centrepiece** | Title as a poster word, `Above.`, behind the sphere (the sphere overlaps the word). The sphere is oversized-cropped (§7). The §5-12 interactions: inertia, dawn following the cursor, viewpoint glides. Caption cards rise from below with a mono scramble on the place name. Cursor `rotate`. The nav blur is off in this section. Wipe transition in. | `animation-performance`, `gestures`, `animate`, `emil-design-eng` |
| **Mission tiers** | The three columns stay. The price is set large in mono and counts up on enter (`VC 0 → 3,800,000`, 900 ms on `--ease-settle`; reduced motion shows it static). Meridian's featured state: a terminator hairline top border that draws in, plus `MOST CHOSEN`. The CTAs are magnetic and route via View Transition, morphing into the summary (§5-14). On mobile, Meridian comes first. | `impeccable`, `emil-design-eng`, `animate` |
| **FAQ** | Questions in serif at `title` size, with a mono index. When an item opens, the plus rotates to a minus (transform only, 220 ms) and the answer gets a line mask. The open item gets a 1 px terminator left rule. The plan's Radix accordion and height animation stay. Sheet transition in. | `impeccable`, `emil-design-eng` |
| **Final CTA** | The limb returns from the top, mirrored. The poster word `Seen.` (the end of "The planet is waiting to be seen.", whose earlier words sit at `display-m` above it). Flood moment 3, settling at 14%. A magnetic primary CTA with the `NEXT WINDOW` mono tag from availability. Second marquee band below. | `choreograph`, `animate`, `impeccable` |
| **Footer** | The oversized cropped wordmark with proximity weight (§5-13). Columns as in the plan. The UTC clock and station lat/long stay (cut-first 2). Adds the global **Motion: Full / Calm** toggle (a real button, `aria-pressed`), which persists to localStorage. It is a control, not explanatory copy. | `impeccable`, `emil-design-eng` |
| **Reserve, shell** | Entered through the §5-14 horizon wipe. The stepper becomes a mini altitude ruler (`01 DEPARTURE 0 KM`, `02 CABIN 100 KM`, `03 GUESTS 250 KM`, `04 REVIEW 408 KM`), whose needle glides between steps (600 ms on `--ease-orbit`). Step transitions keep the plan's Motion x ±16 px with direction awareness. No cursor effects on the form. The left summary uses tabular mono numbers that roll when the total changes (each digit slides 1em on `--ease-settle`, 400 ms). | `emil-design-eng`, `animate`, `choreograph`, `impeccable` |
| **Reserve 1 Departure** | Cards as in the plan. The cabins-left pips light up in sequence on hover (40 ms stagger). The selected card gets a terminator left rule that draws in. The skeleton shimmer is replaced by a static `hull-2` block plus a 1.4 s opacity pulse, to avoid a moving gradient. | `emil-design-eng`, `animate` |
| **Reserve 2 Cabin** | The radio cards show the cabin's code window shape. On select, the window outline draws (SVG stroke, 500 ms) and a small plate crop fades in. The guests segmented control slides its pill (transform, 220 ms). Sold-out cards get the `disabled` look. | `emil-design-eng`, `animate` |
| **Reserve 3 Guests** | The focus glow underline (§5). The companion fields reveal with a height-auto Motion layout animation plus a line mask on the label. No shake. Focus moves to the first invalid field and scrolls with Lenis off, using native `scrollIntoView({ block: 'center' })`. | `emil-design-eng`, `impeccable` |
| **Reserve 4 Review** | The summary rows reveal with a line stagger. Submit: magnetic is off (it is a form), press scale 0.97, and in the loading state the pill contracts to a 44 px circle with an orbiting 1 px arc (transform rotate). It expands back on error. The 429 countdown uses the rolling digits. | `emil-design-eng`, `animate`, `review-animations` |
| **Success** | Flood moment 4: the sunrise sweeps up the panel (1600 ms). The plan's accent ring draws. The reference scrambles once on an `aria-hidden` copy (the real text is in `aria-live`). Below it, a **countdown to launch**: `T− 4Y 103D 07:12:44`, ticking every second in mono tabular figures, counting to `launchDate` 06:00 UTC. It is `aria-hidden`, with static screen-reader text "Launch on 14 March 2031". No confetti. | `choreograph`, `animate`, `emil-design-eng` |

---

## 9. Performance and safety rails

### 9.1 Motion level (new infrastructure, never cut)

`lib/motion-level.ts` resolves one value, `'full' | 'calm' | 'reduced'`, and writes it to `html[data-motion]`. Every effect reads that attribute (CSS) or `useMotionLevel()` (JS). Resolution order (first match wins):

1. `?motion=full|calm|reduced` query (testing; persisted for the session)
2. `prefers-reduced-motion: reduce` → `reduced`
3. `?calm=1` → `calm` (for the reviewer and for recording; persisted for the session)
4. A localStorage choice from the footer Motion toggle
5. `navigator.connection.saveData`, `deviceMemory < 4`, `hardwareConcurrency <= 4`, or the plan's `gpuTier < 1` → `calm`
6. Otherwise `full`

The inline head script (§3) applies steps 1–3 before first paint, so CSS never flashes the wrong level.

**Automatic kill switch (frame watchdog):**
- During the first 120 frames of journey scrub and of the Earth drag, it samples `gsap.ticker` deltas.
- If p95 exceeds 24 ms, it drops to `calm` for the session and logs `motion_downgrade` to the console in dev.
- It never upgrades.

**Emergency switch:** the build-time `VITE_FX=off` drops the `fx` chunk import entirely, through dead-code elimination. If something breaks the night before submission, one env var ships the calm site.

What each level keeps:

| Effect | full | calm | reduced |
|---|---|---|---|
| Boot sequence | full | flood peak 0.12, no hand-off | final frame, 300 ms fade |
| Cursor, magnetic, scramble, wordmark weight, Earth dawn-follow | on | off | off |
| Poster words | characters + fill + weight + skew | line mask + fill | static filled |
| Marquee | velocity-coupled | constant 24 px/s | static |
| Journey | 5-layer pin | 3-layer pin | the plan's frozen panels |
| Flood | 0.38 peak | 0.12 peak | none |
| Section transitions | wipe / sheet / line | line only | fade |
| Gallery momentum, window view, route VT | on | on, VT is a crossfade | instant / fade |
| Earth WebGL | on | on (unless Save-Data or gpuTier < 1) | static fallback |

### 9.2 Budgets per effect

| Item | Budget | Rule |
|---|---|---|
| `index.html` (HeroStage + boot CSS) | ≤ 12 KB gz (was 8) | CSS-only boot, no images |
| Landing initial JS | ≤ 130 KB gz, **unchanged** | Adds only `motion-level.ts` and the ticker hub, ≤ 2 KB |
| `fx` chunk (cursor, magnetic, scramble, marquee, ruler, SplitText, poster, wordmark, flood controller) | ≤ 22 KB gz, new line in the CI size check | `import()` on `requestIdleCallback` after the `load` event and after LCP. Never on `reduced`. On `calm`, a reduced entry (ruler + marquee only) |
| View-transition fallback | ≤ 2 KB, inside `fx` | — |
| Journey plates (NASA, graded) | ≤ 3 × 120 KB AVIF desktop, ≤ 3 × 45 KB mobile, plus 1 aurora plate (Return and Night Pass) | Fits the plan's 410 / 160 KB journey budget. Cabin windows and experiences **reuse these files**, so the cabin raster budget (420 KB) drops to 0 |
| Main-thread fx cost per frame | ≤ 2 ms on M1, ≤ 4 ms on a mid Android (Chrome performance panel, 6× CPU throttle) | All fx run on **one `gsap.ticker` callback** registered by `lib/fx/ticker.ts`. No other `requestAnimationFrame` in the app except R3F's own loop |
| Simultaneously promoted layers | ≤ 8 | `will-change` only while active |
| Layout-triggering animations | at most 2 per frame (weight scrub, wordmark) | Both are full and desktop only and are the first cut |
| Forbidden on any frame | Animated `filter`, `backdrop-filter`, `box-shadow`, `width`/`height`/`top`/`left`; `mix-blend-mode` on anything larger than 64 px | — |

**Lazy and idle loading:**
- `fx` chunk: idle after load.
- SplitText: inside `fx`.
- Plates: at 1.5 viewports with `fetchpriority="low"`.
- Earth: unchanged from the plan.
- The window-view dialog is part of the cabins code (small). Its plate is already loaded by the journey.

**Mobile target:** 60 fps on the journey (3 layers) on a mid Android. Nothing runs per frame on mobile while the user is not scrolling, except the marquee (one transform) and Earth inertia when active.

**Recording:** record the demo at `full`, then show `?calm=1` and reduced-motion emulation for 10 seconds each to prove the rails.

---

## 10. Impact on work units (plan §5) and cut-list

### 10.1 Changed commits (all stay small; splits are new commits)

| Plan commit | Change |
|---|---|
| 22 tokens + fonts | Adds the poster, hero and band scale, the new easings, `--color-flare` and the opsz builds. **Split:** 22a `build(web): generated font fallback metrics via capsize` (adds the dev dependency `@capsizecss/metrics` + `@capsizecss/core`). |
| 24 lenis + scrolltrigger | Adds `lib/fx/ticker.ts`, a single ticker hub that Lenis also uses. **Split:** 24a `feat(web): motion level (full/calm/reduced), ?calm=1, ?motion=, frame watchdog, VITE_FX switch` with unit tests for the resolution order. **24a joins the never-cut list.** |
| 26 prerender hero | Now prerenders HeroStage. **Split:** 26a `feat(web): css-only instrument boot (hairline, @property counters, aperture, flood)` and 26b `feat(web): inline intro/motion head script with csp hash`. |
| 27 hero takeover | Adds the scroll-out line parallax and the readout hand-off (hand-off is bold item B10). |
| 31 art pipeline | `PROMPTS.md` becomes `art-src/SOURCES.md`: the NASA image IDs, URLs, credit lines and licence note (public domain; no endorsement implied). `grade.json` gets the §6 changes. Asset list: 3 journey plates, 1 aurora plate, plus `-m` variants. |
| 32 journey raster layers | Becomes `feat(web): journey nasa plates on L0 with chapter wipes`. The capsule, station, chutes and spaceport stay code (`JourneyPlaceholders` becomes the permanent silhouette layer, renamed `JourneySilhouettes.tsx`). |
| 33 station + experiences | **Split:** 33a `feat(web): cabin code rooms with plate windows`, 33b `feat(web): experiences list with pointer-follow crops`. The gallery and window view are new commits (below). |
| 37 tiers, faq, cta | Adds the price count-up and the hairline draw. The final-CTA poster and flood are in B-commits. |
| 38 reserve layout | The stepper becomes the mini altitude ruler. |
| 42 review/submit | The submit morphs into the loading circle. |
| 45 perf | Adds the `fx` chunk ≤ 22 KB and `index.html` ≤ 12 KB checks to CI, and a frame trace on throttled CPU in the README. |

### 10.2 New commits (section H, "Horizon Scale"; each one concern, about 150 lines or fewer)

Owner in brackets. Each one is scheduled right after the commit it decorates, not before.

49. `feat(web): fx chunk loader and cursor with delegated states` [WEB-1, after 25]
50. `feat(web): magnetic cta and nav glyph scramble` [WEB-1, after 49]
51. `feat(web): poster word component (split masks, outline-to-fill, velocity skew)` [WEB-1, after 28]
52. `feat(web): velocity marquee band with pause control` [WEB-1, after 51]
53. `feat(web): altitude ruler nav with lenis glide and mobile hairline` [WEB-1, after 30]
54. `feat(web): shared sunrise flood controller (intro, orbit, final cta, success)` [WEB-1, after 30]
55. `feat(web): journey depth stack parallax and chapter weight scrub` [WEB-1, after 32]
56. `feat(web): section transitions (wipe, sheet, horizon line)` [WEB-1, after 37]
57. `feat(web): cabins drag gallery with momentum and snap` [WEB-2, after 33a]
58. `feat(web): window view dialog with clip-path expand` [WEB-2, after 57]
59. `feat(web): earth inertia and dawn-follow terminator` [WEB-2, after 35]
60. `feat(web): footer oversized wordmark with proximity weight and motion toggle` [WEB-2, after 37]
61. `feat(web): view transition between landing and reserve with gsap fallback` [WEB-3, after 38]
62. `feat(web): reserve micro-interactions (focus glow, rolling digits, window draw, submit morph)` [WEB-3, after 42]
63. `feat(web): success sunrise and launch countdown` [WEB-3, after 42]
64. `test(web): playwright smoke at ?motion=reduced and ?calm=1 (no fx chunk requested, hero final frame, journey panels)` [WEB-3, after 44]

That makes 64 commits plus the splits (22a, 24a, 26a, 26b, 33a, 33b), about 70 in total, which matches the plan's "expect 70+".

### 10.3 Cut-list additions (the plan's hour checkpoints are unchanged)

**Gate rule:** a bold commit (49–63) may start only when the never-cut item it decorates is merged and the latest checkpoint is green. Bold work never blocks or reorders A–G.

**Never cut (added):** 24a motion level with `?calm=1` and the reduced paths; 26a CSS boot (it is cheap and it *is* the "first 3 seconds"); the poster/hero type scale in 22.

**Bold cut order** (cut from the top; this runs **alongside** the plan's cut-first and cut-second lists):

| Rank | Item | Cut when behind at | Fallback that ships |
|---|---|---|---|
| B1 | Chapter weight scrub (55, part) | hour 24 | The fill and character reveal stay |
| B2 | Footer proximity weight (60, part) | hour 24 | A static oversized wordmark |
| B3 | Earth dawn-follow (59, part) | hour 24 | The plan's fixed sun; inertia stays |
| B4 | Nav glyph scramble (50, part) | hour 24 | Underline hover |
| B5 | Experiences pointer-follow crops (33b, part) | hour 36 | A static thumbnail per row |
| B6 | Section sheet and wipe transitions (56) | hour 36 | Horizon line only |
| B7 | Marquee velocity coupling (52, part) | hour 36 | A constant-speed band |
| B8 | Window-view dialog (58) | hour 48 | Card click goes to `/reserve?cabin=` |
| B9 | Cabins momentum drag (57, part) | hour 48 | Native scroll-snap |
| B10 | Hero readout hand-off flight (27, part) | hour 48 | The CSS dim at 2600 ms |
| B11 | View-transition shared element (61, part) | hour 48 | The horizon wipe without the CTA morph |
| B12 | Custom cursor (49) | hour 60 freeze, only if it is buggy | Native cursor |

**Protected longest** (the bold core, cut only at the freeze if broken): the boot, poster words with fill, the flood, the altitude ruler, the route horizon wipe and the success countdown. This is the minimum that still reads as "Horizon Scale".

**Time estimate for the bold layer:**
- About 14–16 developer hours across WEB-1, WEB-2 and WEB-3.
- B1–B4 are about 3 h, B5–B9 about 6 h, and the core about 6 h.
- At hour 60, any unmerged bold commit is dropped without exception.

---

## 11. Visual-QA rubric (yes/no; run at 375, 768, 1440 and 1920, at `full`, `?calm=1` and reduced motion)

1. Is the hero h1 in view-source, painted before any JS executes, and never covered, split or hidden by the boot? (LCP < 2.5 s on Lighthouse mobile)
2. Does the first 3 s read as one choreographed boot (hairline, then counters and aperture, then sunrise, then CTAs) with no element moving without a reason?
3. Does every poster word fit at 375 without horizontal page scroll, bleed only to the right, and rest in its **filled** state?
4. With nothing animating, is the terminator accent at ≤ 5% of the viewport everywhere except the final CTA (≤ 15%), and does every flood settle within 2.5 s?
5. Does the cursor never appear on touch, in calm or in reduced motion, and does it show the correct state (view, drag, rotate, disabled, text) on every target?
6. Does every effect in §5 have a working reduced-motion version, and does `?calm=1` visibly remove items 2, 3, 4, 13 and the Earth dawn-follow while keeping the site intact?
7. Does the journey hold 60 fps on M1 and at least 50 fps on a mid Android or with 6× CPU throttle (no long frames over 50 ms during scrub), with at most 8 promoted layers?
8. Does the route transition (landing → `/reserve` and back) play the horizon wipe with the CTA morph where View Transitions are supported, and the GSAP wipe elsewhere, with no flash of an unstyled page?
9. Is the marquee pausable (hover, focus, Motion toggle), and do the scrambled texts keep stable accessible names?
10. Is it clearly its own design: no neon or lime accent, no signature or scribble, no 3D character, no borrowed layout? Is every image a graded NASA plate or code, with credits in `art-src/SOURCES.md`?

---

## Open questions for the human (answer before commit 31 / 58)

1. **NASA plates inside cabin windows and experiences.** Q6 = C says "cabins stay code". This addendum keeps the rooms as code but fills the *windows* with crops of the same graded NASA Earth plates, at zero extra bytes. *Recommended: yes.* If no, the windows stay code gradients, as in the plan.
2. **Footer Motion toggle visible to all visitors.** *Recommended: yes.* It satisfies WCAG 2.2.2 for the marquee and is useful for the reviewer. The alternative is hiding it and relying on hover-pause plus `?calm=1`, which risks an a11y finding.
