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
| `--eduxp-fill`    | brand amber @ 12% | `#e9c65a` @ 9% | EduXP panel fill — see below |
| `--on-accent`     | `#fff`      | `#fff`      | text/icons on a solid brand fill     |

Light mode deliberately pushes both brands harder — the pale variants washed out
against white, so the purple gains chroma and the amber turns to gold. Do not
reuse the dark values in light mode.

The EduXP fill is the exception the table makes explicit: it is **not**
`rgba(var(--opri-rgb), a)`. `--opri-rgb` in light mode is a dark gold chosen to
be legible as *text*, and pouring that into a white panel at low alpha produces
olive-grey, not pale gold — the card goes beige and reads as dirty. The fill
therefore has its own lighter amber (`#e9c65a`, 65% HSL) and a lower alpha, so
the panel stays near-white. In dark mode the two coincide.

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
content — the sticky paper top sheet and notification toasts.

### Colour rules

Two brand colours, and a module picks **one** of them rather than mixing:

- **Purple** (`--accent`) is the app's primary: CTAs, active navigation, current
  questions, progress bars.
- **Amber** (`--opri`) is secondary: the paper's own chrome (header rule, timer,
  check/result strip), bookmarks, the focus timer.

The one-colour rule is **scoped to the dashboard**, not the whole site. On the
dashboard, a module is one colour end to end: `EduXpPanel` is amber — border,
fill, heading, chip, value and CTA all switch together — while the paper and
sections modules are purple. A module that mixes them reads as two modules
stapled together.

The EduXP module is amber end to end — border, fill, heading and values all
switch together. See [Surfaces](#surfaces).

Elsewhere amber is ordinary interface colour, so the rule does not force it out.
The paper view's `CheckPanel` is amber throughout, including its primary CTA,
because it sits inside the amber paper sheet. The only intentional mixed case is
the paper navigator, where bookmark flags stay amber while progress fills are
purple — a flag is a marker, not the module's accent.

**The trajectory (`/progress`) is amber-free by decision.** It is a reporting
surface about the student's own work, so it speaks one colour: purple carries
accuracy and task time, and focus is a second *treatment* of the same purple —
a diagonal hatch (`repeating-linear-gradient(-45deg, var(--accent) 0 2px,
transparent …)`) on the activity focus segment, its legend swatch and the focus
stat swatch. A hatch is flat pattern artwork, not a shaded surface, so it does
not violate the no-gradients rule. The practice series on the accuracy line is
drawn in neutral `--text-secondary` rather than a second brand colour; mock
attempts stay purple. The summary streak is plain `--text`. If you add a chart
to this screen, keep it off `--opri`.

Semantic colours (`--danger` red, `--success` green) are for verdicts and
nothing else. During a timed paper the navigator deliberately does **not** use
them — it shows progress only. They appear in the task rail exclusively *after*
a run is checked, when the keys are already on screen.

### Semantic

| Token          | Dark      | Light     |
| -------------- | --------- | --------- |
| `--danger`     | `#ff5959` | `#c0392b` |
| `--success`    | `#4ade80` | `#1a7f4b` |
| `--warn`       | = `--opri` | = `--opri` |

### Shadows

```
--shadow-float: 0 12px 32px rgba(0,0,0,.28);  /* dark */
--shadow-float: 0 14px 34px rgba(20,17,28,.12); /* light */
```

One shadow, for things that actually leave the page plane: the notification
stack and the pause card. No module floats and no module glows. `--glow-accent`,
`--glow-amber` and `--shadow-glow` were removed along with every consumer —
sidebar active pill, saved bookmark chip, paper header, top-tier name. Emphasis
is colour, weight and a 1px border; a white page carrying four amber halos is
not emphasis, it is noise.

### Other tokens

```
--radius-s: 10px; --radius-m: 14px; --radius-l: 18px; --radius-xl: 24px;
--fast: .18s;     --normal: .28s;    --slow: .45s;
--scrim: rgba(10, 9, 14, .55);                /* dark; below any full-page modal */
--scrim-blur: 18px;                           /* the pause overlay's frost, 20px in light */
--ribbon-h: 30px;                             /* beta ribbon, see below */
```

### Beta ribbon

A single fixed strip across the top of every page — including `/login` and the
paper view — reads `β open beta test | (Alfa 0.5)`. It is a status label, not
brand chrome, so it gets its own green palette rather than a brand token:

| Token              | Dark                  | Light                    |
| ------------------ | --------------------- | ------------------------ |
| `--ribbon-bg`      | `#163a26` @ 68%       | `#d8f5e2` @ 74%          |
| `--ribbon-fg`      | `#b8f2cd`             | `#0f5132`                |
| `--ribbon-line`    | mint @ 34%            | green @ 20%              |
| `--ribbon-mark-bg` | mint @ 14%            | green @ 9%               |

All five live in `tokens.css` alongside `--ribbon-h`, because shell padding and
every sticky surface read them; keeping them in the component stylesheet would
make layout depend on which CSS chunk happened to load.

The strip is **glass**: the fill is translucent and the component adds
`blur(14px) saturate(1.4)` plus a hairline white highlight along the top edge.
It is the one element that is always over content, so the blur keeps the page
feeling continuous behind the label instead of being sliced by a solid bar. The
alpha belongs in `tokens.css` with the two palettes; the blur does not.

The ribbon is `position: fixed; top: 0; z-index: 500` and the shell reserves its
height (`--ribbon-h`). **Nothing sticky may use `top: 0`** — offset it by
`var(--ribbon-h)` instead, or the surface slides under the ribbon. The paper
navigator and the sticky paper top sheet both follow this.
At ≤560px the token drops to 27px and the strip's type shrinks with it.

## Typography

`src/design/typography.css` maps three families to tokens; the `@font-face`
blocks themselves live in `src/design/fonts.css` and the woff2 files in
`src/assets/fonts/`:

| Token          | Family         | Use                                             |
| -------------- | -------------- | ----------------------------------------------- |
| `--font-ui`    | Montserrat     | body copy, prompts, answers, form fields        |
| `--font-display` | Space Grotesk → Montserrat | headings, nav, buttons, panel titles, UI chrome |
| `--font-mono`  | DM Mono        | timers and tabular counters **only**             |
| `--font-rank`  | Cormorant Garamond (italic 600) | the level number and the Latin rank name on the dashboard and in the level-up overlay **only** |

The DM Mono restriction is real: it is the "instrument" face, and using it for
anything but clocks and counters makes the interface read like a dashboard demo.
Numeric chrome uses `font-variant-numeric: tabular-nums` so digits do not jitter.
Words — labels, statuses, captions — belong to `--font-ui`; a status set in mono
is the specific tell of a generated dashboard. The one exception is the rank
word, which `--font-rank` carries.

`--font-rank` is the one serif in the product and it has exactly one job: the
EduXP rung — the level number and the Latin rank word (`Tiro`, `Peritus`, …)
beside it on the dashboard, and the same pair on the level-up overlay, which
announces the rung. The numeral is the one exception to `--font-display`
numbers: set in `--font-rank` italic 600 it shares the rank's inscribed voice
and the two read as one emblem (`2 Discipulus`) rather than a sans number with
a serif caption. A rank is a title rather than a reading, so it gets an
inscribed voice; setting anything else in Cormorant would dissolve the contrast
that makes the rank feel earned.
Only the italic 600 cut is downloaded (three subsets, ≈57 KB), added to
`scripts/fetch-fonts.mjs` with `italics: true` so the generator keeps producing
it. The token's fallback is a **system serif**, not the display face — a missing
webfont should lose the voice, not silently borrow the wrong one.
Sizes: `.eduxp-level` 92px (70px at ≤860px, 58px at ≤520px), `.eduxp-title` 30px
(25 / 21px); `.level-up-to` 88px (64px at ≤560px), `.level-up-title` 32px (23px).

Montserrat is the body face because the interface is Russian first: it was drawn
with Cyrillic as a first-class script rather than a later addition, so body text
and display text share one skeleton instead of splitting into "Latin letterforms
with borrowed Cyrillic". It is variable, and the only family here with native
Cyrillic, which is why nothing needs a system fallback.

### Base weight and smoothing

`--weight-body` (in `tokens.css`) is the body weight: **400 in dark, 500 in
light**. The dark theme's white ink on `#111114` optically gains weight, so a
400 there reads as a comfortable regular; the same 400 as dark ink on white or
`#f5f4f7` goes thin and washed out, which is what made light-mode prose hard to
read. The variable Montserrat covers 400–700 in one file, so the heavier light
base costs nothing extra. Components that declare their own `font-weight` keep
it.

`typography.css` also scopes font smoothing: the dark theme keeps
`-webkit-font-smoothing: antialiased` / `-moz-osx-font-smoothing: grayscale`
(that pairing is for **light ink on a dark ground**), while
`[data-theme="light"]` hands glyph rendering back to the platform
(`auto`). Antialiased smoothing on a light page removes stem width from every
weight and was half of the thinness complaint, so the two changes always travel
together. `body`, buttons, inputs, textareas and selects all inherit the token,
so form fields do not stay at 400 next to 500 prose.

Earlier revisions used Inter for body and Manrope as the Cyrillic display
fallback. Both are gone: they were neutral-but-anonymous. Cormorant Garamond was
dropped in the same font cleanup and has since been restored for the EduXP rung
(level number + rank word) only — it is a deliberate exception, not a leftover.

### Self-hosted fonts

The woff2 files are committed under `src/assets/fonts/` and regenerated with
`node scripts/fetch-fonts.mjs`. Two reasons they are not pulled from the CDN:

- the production CSP is `font-src 'self'`, so a Google Fonts `@import` is
  **silently blocked** in the built app — the whole type system falls back to
  system fonts, which is a bug that never appears in dev;
- the login screen should not call a third party just to render.

Only `latin`, `latin-ext` and `cyrillic` subsets ship (English content, Russian
UI, accented names in passages). Montserrat and Space Grotesk are variable
fonts, so each subset is one file with `font-weight: 400 700` rather than four
copies. DM Mono is static and keeps 400 and 500; Cormorant Garamond keeps only
its italic 600 cut. Browsers only fetch the subsets a page actually needs.

### Cyrillic display fallback

Space Grotesk ships **no Cyrillic subset at all**. `--font-display` therefore
names **Montserrat** second: same register, variable, real Cyrillic coverage.
Latin still resolves to Space Grotesk because its `unicode-range` claims those
glyphs first, so the fallback costs nothing on English text and Cyrillic
headings land in the body face's own family rather than an unrelated sans.

Two wrong answers came before this, both worth remembering:

- naming **Inter** second made every Cyrillic heading render in the body face,
  which erased the display/body contrast — a Russian `h1` just looked like
  heavier prose;
- falling back to **`system-ui`** made it platform-dependent (Segoe UI on
  Windows, SF on macOS), which is not a design decision, just whatever the OS
  happens to ship.

## Surfaces

The interface is flat on purpose. Rectangular modules — panels, cards, rows —
have a 1px hairline border and a solid or near-solid fill. No gradients, no
backdrop blur, no drop shadows on cards.

Two documented exceptions, where translucency earns its keep:

1. **Sticky paper top sheet** (`.paper-view .paper-top`) — the test header plus
   the checked-result strip, floating over long scrolling passages, so it uses
   `rgba(var(--elevated-rgb), …)` + `backdrop-filter: blur() saturate()`. It
   carries no halo: the blur is doing the separation, and an amber glow around a
   sticky bar reads as a highlighter rather than a sheet.
2. **Notifications** (`.notification`) — stack over arbitrary page content, so
   they use the same recipe plus a per-variant tinted border and halo.

A third case used to exist: **answer controls inside a task** (`.mcq-option`,
`.multi-option`, `.letter-tile`, `.tf-pill`, `.short-input`, `.long-input`,
`.eh-sentence`, `.transformation-row`, `.correction-row`, `.match-row`,
`.choice-gap-option`, `.task-context`, `.qp-bank`) were liquid glass —
`rgba(var(--elevated-rgb), var(--veil))` plus
`blur(var(--veil-blur)) saturate(1.15)`. The only reason was the watermark: a
solid control punched an opaque hole through the OPRI mark behind it, so the
controls let it read through, and the alpha was walked through seven values
chasing the point where the hairline border stopped looking like a hole.

The watermark is gone, so the glass went with it. Those controls now take
`var(--sunken)`, the same flat inset fill as every other input, and
`--veil` / `--veil-blur` no longer exist. Selected states add a tint; they never
had to do anything else once there was no artwork underneath.

A fourth example was the **EduXP panel**, the dashboard's one glass module:
`--eduxp-wash` fill, a hairline top highlight, a corner radial (`--eduxp-glow`)
and `blur(22px) saturate(1.35)`. It was the last gradient module in the product
and it is now flat like the rest — one fill token, `--eduxp-fill`, no blur, no
shadow, no pseudo-element. The claim that it "gave depth without introducing a
second colour" was not worth the inconsistency of one module glowing while
every neighbouring panel stayed solid.

The dashboard carried a second glass card, the focus timer (`.dash-focus`), until
it was removed: the countdown is already in the sidebar rail on every page and
full-size on `/focus`, so a third copy was duplication that pushed EduXP and the
recommendations below the fold. The focus colour rule still applies on `/focus`,
where the timer is the page.

### The pause frost

`Pause` on a timed paper freezes the clock, so the page must become unreadable at
the same moment. The overlay is `backdrop-filter: blur(var(--scrim-blur))
saturate(0.9)` over `--scrim`; the dim alone left passages legible through the
ink and the paper could still be read while the clock stood still. The blur is
the defence, not the dim, so it stays even under `prefers-reduced-motion` — only
the fade is dropped there. The pause card itself is opaque, or the smeared page
would show through its own text. The overlay sits at `z-index: 490`: above the
reader, the paper and the notification stack, but **below the release ribbon**
(500), which must stay readable everywhere.

### Shadows

There is one shadow token, and it is a shadow rather than a glow so light mode
can restate it:

| Token            | Dark                      | Light |
| ---------------- | ------------------------- | ----- |
| `--shadow-float` | `0 12px 32px` black @ 28% | `0 6px 20px` ink @ 12% |

It exists for things that genuinely leave the page plane — the notification
stack and the pause card — and nothing else. Rectangular modules do not float,
so they do not cast.

`--glow-accent`, `--glow-amber` and `--shadow-glow` were removed. Glows were
being used as emphasis on nav state, bookmark state, the paper header and the
top tier's name, which meant a white page carried several soft amber halos and
every one of them read as a mistake. Emphasis is colour, weight and a 1px border
now; if a state needs more than that, the state is wrong.

There used to be a `.glass` utility — a translucent fill, a hairline and a
`--glass-fill` variable that hover repointed. It is gone, and so are
`--glass`, `--glass-hover` and `--glass-border`. Once the watermark and the
answer controls moved to flat fills, the only remaining consumers were the paper
navigator, the paper card, the question card, the pause card and the 404 card,
and every one of them already declared its own opaque `background` to override
it. The utility was a trap with no users: a class that did nothing on the
surfaces that carried it, and would turn any new surface translucent by
accident. Give a component its fill directly.

The two genuine glass surfaces are inline, not utility classes, because each has
a reason the other does not:

- `.paper-top` (the sticky paper sheet) — content really does scroll underneath,
  so `blur(18px) saturate(1.5)` smears it;
- `.notification` (the toast stack) — floats over arbitrary page content, same
  reason, plus `--shadow-float`.

## The countdown rule

`src/design/stroke.css` provides `.stroke-count`, which draws a timer's progress
as a 2px rule along the bottom of its element. Two pseudo-elements: `::before` is
the track (ink at 8%), `::after` is the fill, whose width is
`(100% - inset × 2) × var(--p)`.

```html
<div class="stroke-count" style="--p: 0.62">…</div>
```

- `--p` — 1 is full, 0 is empty. The fill width transitions linearly, so the
  element drains smoothly as the clock ticks.
- `--stroke` — colour of the fill (defaults to `--opri`).
- `--rule-inset` / `--rule-bottom` — how far the rule is inset from the sides and
  how far it sits from the bottom edge. The focus page sets both to `0`, so the
  rule spans the panel and doubles as its section divider.
- `.is-idle` — dims the fill to 50% amber, used for a paused timer.
- `.is-fresh` — hides the fill entirely when the session has not started. A full
  amber rule on an untouched clock reads as "finished", not "ready".
- `.is-low` — last minute: the fill, digits and label swap to `--danger`.
- `.is-critical` — last 30 seconds: the digits pulse, disabled again under
  `prefers-reduced-motion`.

It is used by the focus page timer block. It replaced a `conic-gradient` masked
to the element's border ring, which drew progress as a second shape competing
with the clock's own rectangle and forced every timer surface to be a rounded box
of the right size. A line has no such requirement.

## Layout

- `src/styles/page.css` — `.app-page` (max width 1180px), `.app-page-head`,
  a 12-column `.panel-grid`, `.panel--4/5/6/7/8/12` spans, `.bar` progress bars,
  `.metric` blocks. Panels collapse to full width below 980px. At ≤560px the
  shared panels tighten: 12px grid gap, 16px panel padding, radius-m, wrapped
  panel heads, 11px page meta, and `.metric-row` drops to one column.
- `src/app/layout.css` — `.app-shell` / `.app-main` and the sidebar offsets.
  The shell is `flex-wrap: wrap` with `align-content: flex-start`, so on a
  phone `.mobile-bar` takes its own line above `main` instead of sitting beside
  it and pushing the page down. `.app-main` gets `18px 14px 40px` padding at
  ≤720px.
- `src/layout/Sidebar/Sidebar.css` — the rail, collapsed mode, active pill, and
  the phone navigation (see below).

### Phone navigation

Three width bands, one sidebar component:

| Viewport       | Navigation                                                        |
| -------------- | ----------------------------------------------------------------- |
| ≥1101px        | 260px rail, collapsible to 72px                                    |
| 721–1100px     | 76px icon rail (labels hidden)                                     |
| ≤720px         | top `.mobile-bar` (sticky, 54px: full logo + menu button) opening an off-canvas `.sidebar` drawer |

The drawer is `.sidebar` repositioned over `.sidebar-scrim` (z-index 44), itself
at z-index 45, and shows full labels plus the full `SidebarTimer` head row. It
is opened from `.mobile-bar`'s menu button; on open, focus moves to the close
button and body scroll is locked; backdrop click and Escape close it and return
focus to the menu button. The drawer is exactly `calc(100dvh − var(--ribbon-h))`
tall (`top: var(--ribbon-h)`, `bottom: 0`), so the nav scrolls inside it while
the timer, account row and logout stay reachable; on short landscape screens
(≤520px tall) the drawer itself scrolls instead of squeezing the nav. The
drawer's own logo uses the full wordmark variant (the compact one is the rail's).
Both the mobile bar wordmark and the drawer logo are links to `/dashboard` (they
close the drawer and play the select cue), so the logo is a shortcut home on a
phone as well as on the desktop rail. A phone also folds the paper navigator
into a summary row above the task (`PaperView`), since the mock's full navigator
ate ~265px before the first question; tapping a task closes the disclosure.

Z-index order is fixed: page content < sticky paper top sheet (12) < top paper
row / `.mobile-bar` (28) < sidebar rail (30) < drawer scrim (44) < drawer (45)
< PDF reader (200) < notifications (400) < confetti layer (450) < level-up
overlay (460) < pause overlay (490) < beta ribbon (500). No floating widget
lives above the page any more — the focus countdown sits in the sidebar rail,
see [frontend.md](frontend.md#focus-timer). On a phone `.paper-view .paper-top`
pins at `calc(var(--ribbon-h) + 54px)` so it parks below the mobile bar; the
checked state (`is-review`, with `CheckPanel`) drops to `position: static` at
≤720px so the result strip scrolls with the task instead of covering most of a
small screen.

## Theme switching

`src/lib/theme.ts` is the only writer of `<html data-theme>`.

- The saved value lives in `localStorage["praxis-theme"]` and is the **choice**,
  one of `"system"` | `"light"` | `"dark"`. With **nothing stored** a new visitor
  gets `"light"` — the product default, not the OS. The app is used in
  classrooms and on projectors, where a dark page is the odd one out.
- `"system"` is an explicit opt-in from Settings; it is resolved through
  `matchMedia("(prefers-color-scheme: light)")`;
  the resolved value is what reaches `data-theme`, and the stored choice is left
  alone. A change to the OS preference repaints live while the choice is
  `"system"` — the listener is bound once at module level, not per component.
- Choosing light or dark explicitly sets an **explicit** choice. The Settings
  toggle does this rather than flipping to the opposite of the resolved theme,
  which would silently pin the OS's current answer for someone who only meant to
  nudge it.
- `public/theme-boot.js` applies the same resolution before first paint, so there
  is no flash of the wrong theme. It is a file, not an inline script — the
  production CSP is `script-src 'self'`. **It must use the same default and the
  same query string as `theme.ts`**; a mismatch shows up as a one-frame flash on
  load. `index.html` is seeded `data-theme="light"`, and `#f5f4f7` theme-color for
  the same reason.
- `useTheme()` returns `{ theme, choice, setTheme, toggle }` backed by
  `useSyncExternalStore`. `theme` is the resolved value, `choice` the stored one.
- `apply()` also updates `<meta name="theme-color">` so mobile browser chrome
  matches. Note that the **tab icon** is not part of this: it follows the OS
  scheme instead (see Logos).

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
variant is what the collapsed 76px rail shows.

The tab icon is the one asset that is neither of those four: it is
`src/assets/praxis-favicon.svg`, which carries both fills and swaps the glyph
colour on `prefers-color-scheme: dark`. The tab strip belongs to the browser, so
the icon follows the **browser's** scheme, never the in-app theme — a tester on
a dark OS keeps a white tab icon while reading the app in light mode, which is
correct. It is deliberately a single file with an internal media query rather
than a `media` pair on two `link` elements: browsers do not reliably honour
`media` on `<link rel="icon">`, and a broken reference would leave no icon at
all. If you edit it, keep angle brackets out of the `<style>` comment — an SVG
style block is parsed as XML, and one stray `<` kills the whole icon.

The exports carry a lot of empty canvas. Full logos are trimmed with
`viewBox="52 158 1174 405"` and compact ones with
`viewBox="230 165 738 870"`. The full-logo crop must stay above `y=158` or the
dot of the "i" in praxis disappears — that exact regression happened once.

The OPRI partner mark (`src/assets/opri site.svg`, amber, works on both themes)
appears as a credit, not a brand. It has exactly two placements:

| Where                     | Class                 | Treatment |
| ------------------------- | --------------------- | --------- |
| Login screen              | `login-partner`       | full opacity, under «проект» |
| Paper header bar          | `paper-opri`          | 17px tall at 55% opacity, next to the clock |

On the login screen the mark itself is the link (`login-partner-link`) to the
project's Telegram channel: no separate text link sits beside it, so the credit
row stays two marks and two labels. The accessible name comes from
`aria-label="OPRI — Telegram-канал проекта"`, and the URL lives in
`content/links.ts`, never inline. Like the Letovo lockup, the mark is a credit
that happens to open a page, not a button with a trailing icon.

There used to be a third placement: a large masked watermark inside every
question card, pinned with a `ResizeObserver` and stacked in a four-band
z-order under the text. It was removed. On a page whose whole job is reading a
task, a brand mark under the words is decoration competing with the content, and
every downstream cost — the `isolation`, the `overflow: clip`, the sticky
measurement, the translucent answer controls that existed only to let the mark
read through — existed to serve it. Removing the mark deleted all of that at
once, and the card is now a plain sheet: one fill, one hairline, no layering.

## Motion

`src/design/motion.css` only contains a `prefers-reduced-motion` override:
`animation-duration` and `transition-duration` collapse to ~0, so every animation
must be non-essential. Interactions animate individually via `transition` on the
properties they actually change — a blanket `* { transition: all }` would also
animate layout and theme switches.

**Flat chart motion.** The trajectory screen (`views/Progress`) draws its charts
as plain SVG/CSS and animates them in: the accuracy line strokes on with
`stroke-dashoffset` and `pathLength=1`, its dots scale in staggered
(`animation-fill-mode: backwards`, so a base `transform` transition still works
afterwards), activity bars grow from `scaleY(0)` and section bars from
`scaleX(0)`. Nothing loops; every animation is a one-shot entrance, and the
global reduced-motion rule (plus a local `prefers-reduced-motion` block covering
`.traj-area`) collapses all of them to ~0.

The entrance is deliberately slow and eased rather than a quick snap: the line
and area draw over ~1.7s / 1.6s, dots 0.8s, activity bars 0.95s and section
bars 1.05s, all on `cubic-bezier(0.22, 0.8, 0.3, 1)` with the dots on
`cubic-bezier(0.16, 1, 0.3, 1)`. Staggered delays ramp across the series and
cap out (dots `index * 80ms` capped at 1200ms, activity bars `index * 45ms`,
focus segments `+160ms`, section bars `index * 110ms`) so the last element
still starts promptly on a long series. The chart geometry itself is responsive:
the SVG viewBox is 720×240 on desktop and switches to 360×220 below 620px (a
subscribed `matchMedia`, not a one-time sample), with at most three x-ticks, so
axis type stays at its 10px design size instead of scaling to ~4px on a phone.

Two celebratory layers sit above the page, both dismissed by pointer or Escape
and both purely additive:

- **Confetti** (`src/lib/confetti.ts`) — every positive XP award. Covers the
  whole viewport and falls slowly enough to read as celebration rather than a
  flash.
- **Level-up overlay** (`src/components/LevelUp/`) — fires only when an award
  crosses a threshold, never on a plain gain. It shows the old and new level,
  the Latin title and the XP to the next rank, and auto-dismisses after 3.4 s.
  The trigger is `levelUpIfCrossed(before, after)` inside `announceXp()`, which
  is the single award path, so no caller can forget it.

## Adding a component

1. Put it in `src/components/<Name>/<Name>.tsx` with an adjacent `.css` file that
   you import from the component.
2. Scope selectors under a root class rather than styling bare elements.
3. Take every colour from tokens or `rgba(var(--fg-rgb), α)`.
4. Add focus-visible styles; the codebase uses a 2px `--accent-hover` outline with
   an offset.
5. No gradients. If you think you need one, re-read the surfaces section.

The exam widgets are the exception to rule 1: they live in `src/types/` and their
styles sit together in
`src/components/QuestionRenderer/QuestionRenderer.css`, because they are one
family that has to stay visually consistent and are refined afterwards by
`PaperView.css`. That stylesheet is imported from `src/views/PaperView.tsx`;
importing it from a widget would leave it out of the bundle on the paper route
and every answer control would render unstyled.
