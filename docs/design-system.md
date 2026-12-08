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
| `--eduxp-wash`    | brand amber @ 11% | `#e9c65a` @ 7% | EduXP panel fill — see below |
| `--on-accent`     | `#fff`      | `#fff`      | text/icons on a solid brand fill     |

Light mode deliberately pushes both brands harder — the pale variants washed out
against white, so the purple gains chroma and the amber turns to gold. Do not
reuse the dark values in light mode.

The EduXP wash is the exception the table makes explicit: it is **not**
`rgba(var(--opri-rgb), a)`. `--opri-rgb` in light mode is a dark gold chosen to
be legible as *text*, and pouring that into a white panel at low alpha produces
olive-grey, not pale gold — the card goes beige and reads as dirty. The wash
therefore has its own lighter amber (`#e9c65a`, 65% HSL) and a lower alpha, so
the panel stays near-white and the corner glow is what carries the colour. In
dark mode the two coincide, and the wash is the brand amber as before.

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
content — the sticky paper top sheet, notification toasts and the glass answer
controls.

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

The EduXP module is amber *and* glass. That is not a mix of colours — the glass
is a fill treatment, and its corner glow is the same amber at low alpha. See
[Surfaces](#surfaces).

Elsewhere amber is ordinary interface colour, so the rule does not force it out.
The paper view's `CheckPanel` is amber throughout, including its primary CTA,
because it sits inside the amber paper sheet. The only intentional mixed case is
the paper navigator, where bookmark flags stay amber while progress fills are
purple — a flag is a marker, not the module's accent.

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

### Glows

```
--glow-accent: 0 0 18px rgba(var(--accent-rgb), 0.3);   /* dark */
--glow-accent: 0 6px 18px rgba(var(--accent-rgb), 0.14); /* light */
--glow-amber:  0 0 18px rgba(var(--opri-rgb), 0.22);     /* dark */
--glow-amber:  0 6px 18px rgba(var(--opri-rgb), 0.12);   /* light */
```

Used sparingly: the sidebar active pill, the saved-bookmark chip, notification
variants, the sticky paper top sheet, and the navigator dot glows. Light mode
uses a downward shadow rather than a blurred halo, because a blurred glow on
white just smudges.

### Other tokens

```
--radius-s: 10px; --radius-m: 14px; --radius-l: 18px; --radius-xl: 24px;
--fast: .18s;     --normal: .28s;    --slow: .45s;
--shadow-soft: 0 10px 30px rgba(0,0,0,.25);   /* dark */
--scrim: rgba(10, 9, 14, .55);                /* dark; below any full-page modal */
--scrim-blur: 18px;                           /* the pause overlay's frost, 20px in light */
--ribbon-h: 30px;                             /* beta ribbon, see below */
```

### Beta ribbon

A single fixed strip across the top of every page — including `/login` and the
paper view — reads `β closed beta test | (Alfa 0.5)`. It is a status label, not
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
navigator, the sticky paper top sheet and the pinned watermark all follow this.
At ≤560px the token drops to 27px and the strip's type shrinks with it.

## Typography

`src/design/typography.css` maps three families to tokens; the `@font-face`
blocks themselves live in `src/design/fonts.css` and the woff2 files in
`src/assets/fonts/`:

| Token          | Family         | Use                                             |
| -------------- | -------------- | ----------------------------------------------- |
| `--font-ui`    | Inter          | body copy, prompts, answers, form fields        |
| `--font-display` | Space Grotesk → Manrope | headings, nav, buttons, panel titles, UI chrome |
| `--font-mono`  | DM Mono        | timers and tabular counters **only**             |
| `--font-rank`  | Cormorant Garamond (italic 600) | the Latin rank name in the EduXP panel **only** |

The DM Mono restriction is real: it is the "instrument" face, and using it for
anything but clocks and counters makes the interface read like a dashboard demo.
Numeric chrome uses `font-variant-numeric: tabular-nums` so digits do not jitter.

`--font-rank` is the one serif in the product and it has exactly one job: the
rank word (`Tiro`, `Peritus`, …) under the level number on the dashboard. A rank
is a title rather than a reading, so it gets an inscribed voice; setting anything
else in Cormorant would dissolve the contrast that makes the rank feel earned.
Only the italic 600 cut is downloaded (three subsets, ≈57 KB), added to
`scripts/fetch-fonts.mjs` with `italics: true` so the generator keeps producing
it. The token's fallback is a **system serif**, not the display face — a missing
webfont should lose the voice, not silently borrow the wrong one.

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

1. **Sticky paper top sheet** (`.paper-view .paper-top`) — the test header plus
   the checked-result strip, floating over long scrolling passages, so it uses
   `rgba(var(--elevated-rgb), …)` + `backdrop-filter: blur() saturate()` and a
   soft amber glow.
2. **Notifications** (`.notification`) — stack over arbitrary page content, so
   they use the same recipe plus a per-variant tinted border and halo.

A third, narrower case: **answer controls inside a task** (`.mcq-option`,
`.multi-option`, `.letter-tile`, `.tf-pill`, `.short-input`, `.long-input`,
`.eh-sentence`, `.transformation-row`, `.correction-row`, `.match-row`,
`.choice-gap-option`, `.task-context`, `.qp-bank`) are liquid glass —
`rgba(var(--elevated-rgb), var(--veil))` plus
`blur(var(--veil-blur)) saturate(1.15)`. The reason is the watermark: a solid
control punches an opaque hole through the OPRI mark behind it, so the controls
let it read through. The fill has been walked on purpose — `0.55`, `0.34`, `0.26`,
`0.2`, back up to `0.24`, `0.21`, and now `var(--veil)`, because at `0.2` the
hairline border around an otherwise transparent row read as a hole in the card,
`0.24` was a touch too opaque over the mark, and `0.21` still read as a box on
the lighter themes. Legibility is held by the blur, not the fill. This applies
only inside `.paper-view`; it is not a general "make inputs glassy" rule.

The glass has **two** themed knobs, `--veil` (fill) and `--veil-blur` (backdrop
blur):

|                    | dark    | light  |
| ------------------ | ------- | ------ |
| `--veil`           | `0.165` | `0.12` |
| `--veil-blur`      | `10px`  | `3px`  |

The alpha is themed because it is two different optical things. Over a dark card
the veil is dark and the mark is white, so it separates the mark from the card;
over a white card the veil is white *and the mark is near-black*, so the same
alpha drags the already-faint artwork toward the paper.

But the fill is the **lesser** half. Measured against the real artwork on a white
card — contrast between the darkest mark pixel and the card, in 0–255 levels:

| treatment                        | contrast |
| -------------------------------- | -------- |
| mark alone, no glass             | 34.6     |
| + fill `0.12`, no blur           | 30.6     |
| + fill `0.12` + `blur(10px)`     | **21.9** |
| fill removed, `blur(10px)`       | 24.9     |

A backdrop blur is applied to the backdrop *before* the fill is composited, so it
smears the mark directly and does most of the erasing. Dropping the fill to zero
buys back only 3 levels; dropping the blur to `3px` buys back all 9. That is why
thinning the fill alone never made the mark read in light mode — the blur was the
thing hiding it. Dark keeps `10px` because a white mark on a dark card survives
it.

Both tokens are the knobs for "the mark is hard to see under a control". The
mark's own opacity is fixed per theme in `PaperView.css` and deliberately not
touched by that request: making the glass more transparent thins the glass, it
does not strengthen the watermark.

The grouped task contexts (`.task-context`) and the matching/cloze rows are on
the same list: a reading passage sits directly over the mark, and a solid box
under it would cut the artwork in half. Selected states stay on the list too —
`is-selected` adds a tint, never an opaque fill, or checking an option would
punch the hole back open.

A fourth exception: the **EduXP panel** (`.panel.eduxp-panel`), the dashboard's
one glass module. It uses the `--eduxp-wash` fill (above), a hairline top
highlight, one soft radial in a corner behind the content (also a token,
`--eduxp-glow`, because its colours differ per theme), and
`blur(22px) saturate(1.35)`. The glass gives it depth without introducing a
second colour. It is the only glass *module*; every other rectangular module
stays solid, and the paper and section cards on the same page stay purple.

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

Two rules keep it from leaking into surfaces that are meant to be opaque:

- The base rule is written as `:where(.glass)`, which contributes no
  specificity, so any component that declares its own `background` wins. The
  question card, `.paper-card` and the pause overlay carry `.glass` but must
  stay opaque, and that is what makes them win.
- Hover repoints a `--glass-fill` variable instead of restating `background`.
  A `.glass:hover { background: … }` rule both outranks those component fills
  *and* fires for an ancestor while the pointer is over a child — which turned
  the whole question card translucent whenever the cursor crossed an answer row.

Light-mode `--glass` is a translucent **white** veil, never a dark `--fg-rgb`
tint: the page is `#f5f4f7`, so mixing ink into it dulls it instead of frosting
it, and the result reads as "greyed out". Hover *lifts* (more white) rather than
darkening.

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
  `.metric` blocks. Panels collapse to full width below 980px.
- `src/app/layout.css` — `.app-shell` / `.app-main` and the fixed sidebar
  offsets.
- `src/layout/Sidebar/Sidebar.css` — the rail, collapsed mode, active pill.

Z-index order is fixed: page content < sticky paper top sheet (12) <
notifications (400) < confetti layer (450) < level-up overlay (460) < beta
ribbon (500). No floating widget lives above the page any more — the focus
countdown sits in the sidebar rail, see
[frontend.md](frontend.md#focus-timer).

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
appears as a credit, not a brand. It has exactly three placements:

| Where                     | Class                 | Treatment |
| ------------------------- | --------------------- | --------- |
| Login screen              | `login-partner`       | full opacity, under «проект» |
| Paper header bar          | `paper-opri`          | 17px tall at 55% opacity, next to the clock |
| Inside the question card  | `.question-mark`      | mask of the mark: 12% of `--text` on dark, 14.5% on light |

On the login screen the credit line also carries the project's Telegram channel
(`login-partner-channel`, muted, pushed to the right edge with an external-link
glyph). The mark stays a credit; the channel is the only outbound link on the
signed-out screen and the URL lives in `content/links.ts`, never inline.

The card watermark is a **mask inside its own overlay layer**, not an `<img>`
and not a background on the card. `.question-mark` is an absolutely positioned
`inset: 0` layer, so it takes no space in the card's flex column, and the
artwork is a `mask` on its `::before`. `width: var(--mark-w)` with
`aspect-ratio: 1196 / 242` keeps the mark proportional, and
`--mark-w: min(clamp(300px, 40vw, 620px), 84vw)` keeps it legible on a wide
display (a fixed pixel width made it a postage stamp) without letting it touch
the card's padding on a phone.

**Pinning is a measured decision, not a CSS trick.** Sticky can only push an
element *down* and is clamped by its containing block: on a card taller than the
viewport that parks the mark mid-screen and walks it down the task, which is what
a watermark should do; on a shorter card the clamp shoves it into the bottom edge
and half-clips it. CSS cannot ask an element its own height without first
collapsing it to a definite one, so `PaperView` measures the card with a
`ResizeObserver` and writes `data-mark="pin" | "center"`:

```css
.question-card[data-mark="pin"] .question-mark::before {
  position: sticky;
  /* --mark-h = --mark-w / 4.942. The visible viewport starts under the beta
     ribbon, so the centre line moves down by half its height. */
  top: calc(50vh + var(--ribbon-h) / 2 - var(--mark-h) / 2);
}

.question-card[data-mark="center"] .question-mark {
  align-items: center;
}
```

`overflow: clip` on the card trims the mark at the rounded edge — `clip` and not
`hidden`, because `hidden` would create a scrollport and break sticky.

Layering is the other subtle part, and it is deliberately *three* bands rather
than "behind everything":

```
card fill  <  rectangles  <  OPRI mark  <  text  <  controls
```

The overlay is `z-index: 0` as a positioned layer, which already puts it above
every unpositioned block's background (card fills, banners, banks). Everything
that must stay legible gets `position: relative` with **no** `z-index`, so tree
order still decides and the overlay — being the card's first child — stays
underneath. The card keeps `isolation: isolate` so the mark belongs to its
stacking context rather than the page's.

Colour comes from `background-color: var(--text)`, so the theme supplies the ink:
white on the dark card, near-black on the white one. Opacity is lightly themed —
`0.12` on dark, `0.145` on light — because a near-black mark under white veils
loses a little more contrast than a white mark under dark ones. The artwork is
the same either way.

That number is **not** the knob for "the watermark is hard to see under a
control". If a surface hides the mark, the surface's fill is what moves — that is
`--veil`, the glass above it. Raising the mark's opacity instead makes the
watermark itself heavier everywhere, which is a different change and not what
was asked for. The source artwork is amber and its canvas was trimmed to
`viewBox="44 238 1196 242"` so it fills the mask box.

Answer controls over the mark are liquid glass (see
[Surfaces](#surfaces)): that is how the mark reads *through* a control's
rectangle without the control needing to be split into a fill and a label.

## Motion

`src/design/motion.css` only contains a `prefers-reduced-motion` override:
`animation-duration` and `transition-duration` collapse to ~0, so every animation
must be non-essential. Interactions animate individually via `transition` on the
properties they actually change — a blanket `* { transition: all }` would also
animate layout and theme switches.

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
