# Design system

Hand-written CSS over a small set of custom properties. No utility framework, no
CSS-in-JS, no Tailwind. The rule that keeps it manageable: **every colour is
either a token or an alpha of `--fg-rgb`**, so a theme is a variable swap rather
than a conditional stylesheet.

## Colour tokens

Defined twice in `src/design/tokens.css`: once on `:root` (dark) and once on
`[data-theme="light"]`. Anything that exists only in one theme is a bug.

### Brand

| Token             | Dark        | Light       | Use                                  |
| ----------------- | ----------- | ----------- | ------------------------------------ |
| `--accent`        | `#6842bd`   | `#5b2ec2`   | primary purple: CTAs, active nav, selection |
| `--accent-hover`  | `#7a55cc`   | `#4a219f`   | hover/pressed                        |
| `--accent-rgb`    | `104, 66, 189` | `91, 46, 194` | for `rgba()` compositions        |
| `--accent-soft`   | purple @ 16% | purple @ 12% | tinted fills                      |
| `--accent-border` | purple @ 45% | purple @ 38% | tinted hairlines                  |
| `--opri`          | `#c49a2b`   | `#b07d0a`   | OPRI amber: progress, bookmarks, warnings |
| `--opri-hover`    | `#d9ae43`   | `#8a6004`   | amber hover / on light backgrounds   |
| `--opri-rgb`      | `196, 154, 43` | `176, 125, 10` |                               |
| `--opri-soft`     | amber @ 14% | amber @ 14% | timer chips, in-progress states      |
| `--opri-border`   | amber @ 45% | amber @ 42% |                                      |
| `--on-accent`     | `#fff`      | `#fff`      | text/icons on a solid brand fill     |

Light mode deliberately pushes both brands harder — the pale variants washed out
against white, so the purple gains chroma and the amber turns to gold. Do not
reuse the dark values in light mode.

### Foreground and surfaces

| Token              | Dark                  | Light                 |
| ------------------ | --------------------- | --------------------- |
| `--fg-rgb`         | `255, 255, 255`       | `20, 17, 28`          |
| `--bg`             | `#111114`             | `#f5f4f7`             |
| `--bg-elevated`    | `#17171c`             | `#fff`                |
| `--elevated-rgb`   | `23, 23, 28`          | `255, 255, 255`       |
| `--panel-bg`       | fg @ 3.2%             | `#fff`                |
| `--panel-border`   | fg @ 8.5%             | fg @ 11%              |
| `--sunken`         | black @ 20%           | fg @ 4%               |
| `--text`           | `#fff`                | `#14111c`             |
| `--text-secondary` | fg @ 68%              | fg @ 72%              |
| `--text-muted`     | fg @ 46%              | fg @ 55%              |

Composition rule: instead of hard-coding a grey, write
`rgba(var(--fg-rgb), 0.08)` and let the theme supply the hue. Anything written
that way flips automatically. Hairlines, hover fills, inert borders and inert
text all follow this pattern.

`--elevated-rgb` exists specifically for surfaces that need translucency over
content — the sticky paper header and notification toasts.

### Semantic

| Token          | Dark      | Light     |
| -------------- | --------- | --------- |
| `--danger`     | `#ff5959` | `#c0392b` |
| `--success`    | `#4ade80` | `#1a7f4b` |
| `--warn`       | = `--opri` | = `--opri` |

### Glows

```
--glow-accent: 0 0 18px rgba(var(--accent-rgb), 0.3);   /* dark */
--glow-accent: 0 6px 18px rgba(var(--accent-rgb), 0.14); /* light */
--glow-amber:  0 0 18px rgba(var(--opri-rgb), 0.22);     /* dark */
--glow-amber:  0 6px 18px rgba(var(--opri-rgb), 0.12);   /* light */
```

Used sparingly: the sidebar active pill, the saved-bookmark chip, notification
variants. Light mode uses a downward shadow rather than a blurred halo, because
a blurred glow on white just smudges.

### Other tokens

```
--radius-s: 10px; --radius-m: 14px; --radius-l: 18px; --radius-xl: 24px;
--fast: .18s;     --normal: .28s;    --slow: .45s;
--shadow-soft: 0 10px 30px rgba(0,0,0,.25);   /* dark */
--scrim: rgba(10, 9, 14, .72);                /* dark; light uses a softer ink */
```

## Typography

`src/design/typography.css` maps three families to tokens; the `@font-face`
blocks themselves live in `src/design/fonts.css` and the woff2 files in
`src/assets/fonts/`:

| Token          | Family         | Use                                             |
| -------------- | -------------- | ----------------------------------------------- |
| `--font-ui`    | Inter          | body copy, prompts, answers, form fields        |
| `--font-display` | Space Grotesk → Manrope | headings, nav, buttons, panel titles, UI chrome |
| `--font-mono`  | DM Mono        | timers and tabular counters **only**             |

The DM Mono restriction is real: it is the "instrument" face, and using it for
anything but clocks and counters makes the interface read like a dashboard demo.
Numeric chrome uses `font-variant-numeric: tabular-nums` so digits do not jitter.

### Self-hosted fonts

The woff2 files are committed under `src/assets/fonts/` and regenerated with
`node scripts/fetch-fonts.mjs`. Two reasons they are not pulled from the CDN:

- the production CSP is `font-src 'self'`, so a Google Fonts `@import` is
  **silently blocked** in the built app — the whole type system falls back to
  system fonts, which is a bug that never appears in dev;
- the login screen should not call a third party just to render.

Only `latin`, `latin-ext` and `cyrillic` subsets ship (English content, Russian
UI, accented names in passages). Inter, Space Grotesk and Manrope are variable
fonts, so each subset is one file with `font-weight: 400 700` rather than four
copies. DM Mono is static and keeps 400 and 500. Browsers only fetch the subsets
a page actually needs, so Manrope's latin file is normally never requested.

### Cyrillic display fallback

Space Grotesk ships **no Cyrillic subset at all**. `--font-display` therefore
names **Manrope** second: a geometric sans in the same register, variable, with
real Cyrillic coverage (~14 KB). Latin still resolves to Space Grotesk because
its `unicode-range` claims those glyphs first, so the fallback costs nothing on
English text.

Two wrong answers came before this, both worth remembering:

- naming **Inter** second made every Cyrillic heading render in the body face,
  which erased the display/body contrast — a Russian `h1` just looked like
  heavier prose;
- falling back to **`system-ui`** made it platform-dependent (Segoe UI on
  Windows, SF on macOS), which is not a design decision, just whatever the OS
  happens to ship.

`--font-ui` still starts with Inter: that is the intended body face, not a
fallback.

## Surfaces

The interface is flat on purpose. Rectangular modules — panels, cards, rows —
have a 1px hairline border and a solid or near-solid fill. No gradients, no
backdrop blur, no drop shadows on cards.

Two documented exceptions, where translucency earns its keep:

1. **Sticky paper header** (`.paper-view .paper-header-bar`) — floats over long
   scrolling passages, so it uses `rgba(var(--elevated-rgb), …)` +
   `backdrop-filter: blur() saturate()` and a soft glow.
2. **Notifications** (`.notification`) — stack over arbitrary page content, so
   they use the same recipe plus a per-variant tinted border and halo.

### Glows

There are exactly two glow tokens, and they are tokens rather than literal
`box-shadow`s so light mode can restate them:

| Token            | Dark                                   | Light |
| ---------------- | -------------------------------------- | ----- |
| `--glow-accent`  | `0 0 18px` accent @ 30%                | hairline ring + `0 0 20px` accent @ 24% |
| `--glow-amber`   | `0 0 18px` amber @ 22%                 | hairline ring + `0 0 20px` amber @ 26% |
| `--shadow-float` | `0 12px 32px` black @ 28%              | `0 6px 20px` ink @ 12% |

Light mode originally reused the dark glow with a downward offset and half the
alpha. Nothing about that reads as light on a white page — it looks like a
smudge — which is why the light values were re-tuned to a zero-offset halo plus
a 1px tinted ring. **Any new glow must be added to both theme blocks**; a
literal `box-shadow` with a dark-theme alpha will be invisible in light mode.

`.glass` exists as a utility but is only applied where translucency is intended.
Do not reach for it as a general card style.

## The countdown stroke

`src/design/stroke.css` provides `.stroke-count`, which turns an element's own
outline into a countdown: a `conic-gradient` painted on an `::after`
pseudo-element and masked down to the border ring with
`mask-composite: exclude`. The element drains clockwise from the top.

```html
<div class="stroke-count" style="--p: 0.62">…</div>
```

- `--p` — 1 is full, 0 is empty.
- `--stroke` — colour of the draining segment (defaults to `--opri`).
- `.is-idle` — dims the stroke to 50% amber, used for a paused timer.
- `.is-fresh` — hides the stroke entirely when the session has not started.
- `.is-low` — last minute: the stroke, digits and label swap to `--danger`.
- `.is-critical` — last 30 seconds: adds a slow red pulse on the block, disabled
  again under `prefers-reduced-motion`.

It is used by the focus page timer block. The older
circular SVG ring and conic circle were removed in favour of this utility, so the
shape of the container *is* the progress bar.

## Layout

- `src/styles/page.css` — `.app-page` (max width 1180px), `.app-page-head`,
  a 12-column `.panel-grid`, `.panel--4/5/6/7/8/12` spans, `.bar` progress bars,
  `.metric` blocks. Panels collapse to full width below 980px.
- `src/app/layout.css` — `.app-shell` / `.app-main` and the fixed sidebar
  offsets.
- `src/layout/Sidebar/Sidebar.css` — the rail, collapsed mode, active pill.

Z-index order is fixed: page content < notifications (400). No floating widget
lives above the page any more — the focus countdown moved into the browser tab
title, see [frontend.md](frontend.md#focus-timer).

## Theme switching

`src/lib/theme.ts` is the only writer of `<html data-theme>`.

- The saved value lives in `localStorage["praxis-theme"]` (`"dark"` | `"light"`).
- `public/theme-boot.js` applies it before first paint, so there is no flash of
  the wrong theme. It is a file, not an inline script — the production CSP is
  `script-src 'self'`.
- `useTheme()` returns `{ theme, setTheme, toggle }` backed by
  `useSyncExternalStore`.
- `apply()` also updates `<meta name="theme-color">` so mobile browser chrome
  matches.

`src/lib/prefs.ts` follows the same pattern for the reading size and the sound
toggles, and is the only writer of `<html data-reading>`.

```css
[data-reading="large"] .paper-view .question-prompt { font-size: 16px; }
```

Scaling lives in CSS, not in a React prop, so an exam prompt re-renders at the
new size without the component knowing the preference exists.

Setting `document.documentElement.dataset.theme` by hand looks like it works but
does not re-render React — the theme-dependent logo swap will not happen. Go
through `setTheme`.

## Logos

`src/assets/` holds four Praxis marks:

| File                                   | Theme | Variant   |
| -------------------------------------- | ----- | --------- |
| `praxis-logo-dark-theme.svg`           | dark  | full      |
| `praxis-logo-dark-theme-compact.svg`   | dark  | icon only |
| `praxis-logo-light-theme.svg`          | light | full      |
| `praxis-logo-light-theme-compact.svg`  | light | icon only |

Mapping is by artwork colour, not by filename intuition: the **dark theme** uses
the **white** artwork, the **light theme** uses the **dark** artwork. The compact
variant is what the collapsed 76px rail shows, and it is also the favicon.

The exports carry a lot of empty canvas. Full logos are trimmed with
`viewBox="52 158 1174 405"` and compact ones with
`viewBox="230 165 738 870"`. The full-logo crop must stay above `y=158` or the
dot of the "i" in praxis disappears — that exact regression happened once.

The OPRI partner mark (`src/assets/opri site.svg`, amber, works on both themes)
appears as a credit, not a brand. It has exactly three placements:

| Where                     | Class                 | Treatment |
| ------------------------- | --------------------- | --------- |
| Login screen              | `login-partner`       | full opacity, under «проект» |
| Paper header bar          | `paper-opri`          | 17px tall at 55% opacity, next to the clock |
| Over the question card    | `question-watermark`  | 17% opacity (16% light), greyscale, `pointer-events: none` |

The card watermark is **sticky, not absolute**. An absolutely positioned mark is
pinned to one spot inside the card, so on a long reading passage it leaves the
viewport the moment you scroll and appears in none of the later screenshots —
which defeats the point. `position: sticky; top: 50vh` plus
`transform: translateY(-50%)` parks its centre in the middle of the viewport for
as long as any part of the card is visible; `align-self: center` does the same
horizontally. Its `margin-bottom` is negative by exactly its own rendered height
(`width / 4.94`, the artwork's aspect ratio) plus the card's 18px flex gap, so
it occupies no layout space.

Size is driven by one variable on the card, `--mark-w: clamp(300px, 40vw,
620px)`, because the mark and the negative margin must agree. A fixed pixel
width was the earlier bug: it was legible on a laptop and a postage stamp on a
wide display.

It is **greyscale, and brightened before it is faded**. The source artwork is
amber, which sits at roughly mid-luminance; a plain `grayscale(1)` therefore
produced a mid-grey that disappeared into both the dark card and the white one.
The dark theme applies `grayscale(1) brightness(2.4)` at 17% opacity to lift the
mark above the surface; the light theme inverts the direction with
`grayscale(1) brightness(0.45)` at 16%, so it reads as ink rather than haze.

It is decorative (`alt=""`, `aria-hidden`) and sits at `z-index: 0` under a
`.question-card > :not(.question-watermark)` rule that lifts content back to
`z-index: 1`.

The mark's canvas was trimmed to `viewBox="44 238 1196 242"` so it fills its
box.

## Motion

`src/design/motion.css` only contains a `prefers-reduced-motion` override:
`animation-duration` and `transition-duration` collapse to ~0, so every animation
must be non-essential. Interactions animate individually via `transition` on the
properties they actually change — a blanket `* { transition: all }` would also
animate layout and theme switches.

## Adding a component

1. Put it in `src/components/<Name>/<Name>.tsx` with an adjacent `.css` file that
   you import from the component.
2. Scope selectors under a root class rather than styling bare elements.
3. Take every colour from tokens or `rgba(var(--fg-rgb), α)`.
4. Add focus-visible styles; the codebase uses a 2px `--accent-hover` outline with
   an offset.
5. No gradients. If you think you need one, re-read the surfaces section.
