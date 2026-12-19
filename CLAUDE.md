# CLAUDE.md — Christopher Wang Portfolio

Editorial portfolio for Christopher Wang (Senior Sustainability Advisor),
built as a React + Vite multi-page app and deployed to GitHub Pages.

## Stack

- React 18 + Vite 5, `framer-motion` for motion, `chart.js` for the scenario
  model, `ogl` for the hero aurora (WebGL), plus a hand-written canvas renderer
  (contour field).
- Two typefaces. IBM Plex Sans, self-hosted from `@fontsource` and imported once
  in `src/styles/fonts.css` with a metric-matched Arial fallback, is everything:
  running text, labels, controls, sub-headings, source lines and every figure
  (with tabular numerals where figures must line up), and every page and
  section title, in bold. CW Chisel, my own lettering, set through `--hand`, sets
  the Chris Wang wordmark and nothing else (since December 2026): the hero name,
  the nav and footer wordmarks, the 404 logo and the name on the profile share
  card. The shipped file, `src/assets/fonts/CWChisel-Wordmark.woff2`, holds only
  the letters of the name and is fitted to it by `scripts/wordmark/fit.py`
  (letters sat on shared lines, every gap built into the letters' advances, so
  no kerning and no tracking on top). Re-run the script if the font changes. Space
  Grotesk and the monospace face were removed in December 2026, because they
  read as inconsistency rather than contrast beside Plex. No page requests
  Google Fonts except the out-of-build `404.html`. Import only the weights
  already listed in `fonts.css`: CSS asks for weights that resolve to the
  nearest loaded face, and adding one changes how that text renders. The font's
  sources (the lettering sheets, the OTF and TTF files and the build script)
  stay out of this public repository.
  The one exception is the Year in Carbon reveal (`src/footprint/story/`), which
  parodies Spotify Wrapped and has its own type: Special Gothic Expanded One for
  statements and figures, Special Gothic Condensed One for the trading cards
  (both `@fontsource`, imported in `story.css` only, so no other page loads
  them), and IBM Plex Sans for anything read (the monospace and Space Grotesk tokens are gone here too). Its buttons are fully rounded
  white pills, like the original's. Neither rule leaves the story, with one
  exception: the home page's Year in Carbon tool card sets its total in
  Special Gothic Expanded One (imported in `ToolSpecimen.jsx`), because that
  card is drawn as a still from the reveal.
- Public pages: the main profile (`index.html` → `src/main.jsx` → `App.jsx`), a
  standalone work-samples page (`work/index.html` → `src/work/main.jsx`) at
  `/work/`, Year in Carbon (`year-in-carbon/index.html` →
  `src/footprint/main.jsx`) at `/year-in-carbon/`, and its basis of preparation
  (`year-in-carbon/method/index.html` → `src/footprint/method/main.jsx`) at
  `/year-in-carbon/method/`. The old `/footprint/` and `/footprint/method/`
  addresses are forwarding pages in `public/footprint/` (outside the build,
  like `404.html`), so links shared before December 2026 still land.
- Drafts, not deployed (see **The drafts** below): Target
  Tracker at `/targets/`, Cost Per Wear at `/fashion/`, Super Fund Holdings at
  `/super/` (methodology at `/super/method/`), Grid Intensity at `/grid/`,
  Australia's Climate Progress at `/progress/` and Sustainability Daily at
  `/daily/`, indexed only by `/lab/`. They run under `npm run dev` and are left
  out of the production build.
- Every page has its entry html at the repo root and its source under
  `src/<page>/`.

## Layout

| Path | What lives here |
|---|---|
| `src/components/` | Main-page sections (Hero, Bio, Scenario, Tools + its `ToolSpecimen` charts, Experience, Contact) plus the shared SiteFooter (big lime card with signup + link columns, used by the home and work pages), shared Chrome (nav, skip link), the shared hand-drawn `Icons` set (round line art, one matcha accent shape per glyph, used beside sec-tags on every page), `TreeRings` (a seeded, generated vector cross-section drawn under the home hero's year tiles and cropped into the band's bottom-right corner, lime line-work on the dark hero ground, decoration only; the hero opens the home page on the `--night` ground in `:root`, the one dark the site uses, shared with the tools band and the work page's intro), and the hero backdrops: `ContourField` (canvas) on the home, work, footprint and fashion intros, `Aurora` (WebGL) on the footprint and fashion intros only. `ToolNav.jsx` carries the shared nav + compact footer for the standalone tool pages, all of them drafts now (`/grid/`, `/super/`, `/targets/`, `/fashion/`, `/progress/`, `/daily/`). `ToolCard.jsx` is the one tool tile, used by the home page's Tools band and by the drafts index. `Gate.jsx` is the passphrase screen in front of the drafts. Two shared controls sit alongside them: `Range.jsx` (every slider on the site, see the convention below) and `CopyButton.jsx` (every copy-to-clipboard action). |
| `src/work/` | Work-samples page: `WorkApp`, `Baseline`, `CaseStudy`, data in `workData.js`, styles in `work.css`. Its intro is the same dark `--night` opening as the home hero (contour field only; the tree rings stay on the home page). |
| `src/footprint/` | Year in Carbon page (called Life Footprint until December 2026; still `footprint` in code, but its address is `/year-in-carbon/`, with `/footprint/` forwarding). Never call the page or the tool a footprint in copy the visitor reads ("carbon footprint" as the thing being measured is fine): calculation engine and factor data in `lib/` and `data/` (keep rigorous; every factor cites its source), the reveal in `story/`, a deliberate, tongue-in-cheek parody of Spotify Wrapped ("2026 Carbon Wrapped", trading cards, a "carbon status"): every moment is one dark `--night` screen with its own colour wash, the page snaps screen to screen while the story is in view, a segmented progress bar runs across the top, and a round Next and a "Share this story" pill run along the bottom. Keep it short: one statement and one number per screen, supporting detail in the dashboard and on the method page, no tease-then-reveal screen pairs. It has its own type and button rules, set out under Stack (WebGL carbon field, carbon characters, share cards). The characters stay made of carbon dots: each emblem is a bold filled silhouette (bolt, doughnut, aeroplane, trophy) traced onto a 26-cell stencil in `data/characters.js`, filled densely by the particle field, blended between the character's colour and its partner (`emblemPartner()` in `lib/emblem.js`) with a foil sweep in the field. The category shapes the total screen gathers into (`data/shapes.js`) are filled outlines, laid out as an even halftone of dots by `lib/halftone.js`; a category with too few dots to fill its shape traces its outline instead. The outro also builds a landscape post (`SpreadSheet.jsx`, `drawSpread()` in `lib/shareCard.js`): up to three of the visitor's cards, each shown full screen on a drawn phone, dealt beside a headline, the total phone first and on top, the last running off the edge, 1200 × 900 (4:3, so the feed shows it large on a phone), with a headline the visitor picks from the ones true for their year (`lib/spreadCopy.js`, options in `SHARE_ST.spread.headlines`, tested in `tests/spread-copy.test.js`), with one line under it saying what the tool is and the address. A visitor with no audit of their own lands on a front door (the cover with `gated`): it starts their own audit, and my worked example plays only if they press "Or see mine first"; the dashboard below stays hidden until one or the other. Guided audit in `Onboarding.jsx`, which wears the reveal's look through `survey.css` (the dark ground, a colour wash per step, the wide face for questions, white pills) by re-pointing the site tokens inside the dialog rather than restyling each control, dashboard sections alongside. Copy lives in `data/copy.js` and `data/storyCopy.js`. |
| `src/footprint/method/` | The basis of preparation page (`/year-in-carbon/method/`): the written method plus the live factor tables, rendered from the same factor set the engine prices from. |
| `src/fashion/` | Cost Per Wear (`/fashion/`): fashion brand transparency lookup. `FashionApp.jsx` holds the page spine: lookup, compare, the personal lens ("what you can't know": user-picked concerns read against a brand's disclosure statuses, never a brand ranking), directory, the ownership-map treemap in the dark spotlight band, the tabbed field guide (materials, certifications, regulation, claim check), the signals explainer, and the backlog with its dated change log. Between the directory and the field guide sits the Garment Studio (`Studio.jsx`: carbon footprint estimator with live CO2e particle streams, fabric comparator, supply chain mapper over the dot-matrix world map, circularity scorecard; all studio factors are indicative published-LCA estimates and the UI says so once, plainly). All brand data, studio factors, lens concerns, changelog and editorial copy in `data.js`, styles in `fashion.css` (layered on `global.css` tokens like the footprint pages), intent in `design-notes.md`. Every company shows its real logo via `BrandLogo` (walked through the keyless `LOGO_SOURCES` provider chain by `BRAND_DOMAIN` in `data.js`), with a generated woven-label monogram (`deriveMonogram`/`SEGMENT_STYLE`) as the automatic fallback. |
| `src/grid/` | Grid Intensity (`/grid/`): live NEM emissions-intensity view ("run it now or wait") plus the Scope 2 explorer (location-based vs market-based factors with GreenPower/PPA and LGC toggles). Copy and factors in `data.js`, styles in `grid.css` (`gi-` prefix). |
| `src/daily/` | Sustainability Daily (`/daily/`): two independent daily games, Guess the Footprint and Greenwash or Not, each with its own streak and share card. Puzzles rotate deterministically by date; results and streaks live in localStorage only. Item and claim pools with sources in `data.js`; the claim reasoning stays consistent with the Cost Per Wear claim checker. Styles in `daily.css` (`dy-` prefix). |
| `src/super/` | Super Fund Holdings (`/super/`): default (MySuper) option holdings and sector exposure next to each fund's own sustainability marketing, with flagged holdings named under stated criteria and a per-fund "last verified" date. Methodology on its own route (`/super/method/`, from the same data). All fund data and copy in `data.js`, styles in `super.css` (`sf-` prefix). |
| `src/progress/` | Australia's Climate Progress (`/progress/`): scroll-driven reveal of national numbers (grid mix, EV sales, capacity additions, emissions vs target), each with a reference point, ending on a progress-and-shortfall summary. Reviewed quarterly; the last-updated date renders from one field in `data.js`. Styles in `progress.css` (`pr-` prefix). |
| `src/targets/` | Target Tracker (`/targets/`): ASX50 net zero commitments plotted against reported Scope 1 and 2 emissions. Each company card draws the claimed path (baseline through absolute interim targets to the net zero year) as an SVG chart with the reported series overlaid, and carries a verification status (`sourced`/`partial`/`unverified`), flags (offsets, intensity, weakened, alliance exits) and per-company sources. Trajectory maths in `lib.js`; all company data and copy in `data.js`; in-page basis of preparation; last-updated date from one field in `data.js`. Styles in `targets.css` (`tt-` prefix). |
| `src/lab/` | The drafts index (`/lab/`): the six unpublished tools as the same `ToolCard` tiles the home page uses, behind `Gate`. Copy in `data.js`, page frame in `lab.css`; the tools themselves are `PRIVATE_TOOLS` in `src/data/content.js`. Unlisted, and nothing public links to it. |
| `src/lib/` | `opennem.js` — the one shared OpenNEM/AEMO client both `/grid/` and `/progress/` read (live NEM data with honest `{ live: false }` failure; callers must label fallbacks as estimates). `gate.js` — the passphrase check behind `/lab/` and the drafts, and the written record of what that gate is and is not. |
| `src/data/` | Content and model inputs: `content.js` (all editorial copy, including footer links, the public `TOOLS` index, the unlisted `PRIVATE_TOOLS` index and the gate's copy), `scenario.js` (decarbonisation model), `specimens.js` (the small slices of each tool's real data that the tool-card charts are drawn from). |
| `src/hooks/` | `useMagnetic` — cursor-follow interaction. |
| `src/utils/` | `media.js` — `prefersReducedMotion()` / `canHover()` guards. `clipboard.js` — the one `copyText()` helper, with the hidden-textarea fallback. |
| `src/styles/global.css` | Design tokens + all main-page styles. Imports `fonts.css` (the self-hosted faces and their fallbacks) first. |
| `public/` | Shared static assets (logos, favicon, `robots.txt`, `sitemap.xml`, and the Open Graph share cards: the profile card `og-image.png` plus one generated per-page card, `og-<page>.png`), plus `404.html` — hand-written, self-contained and outside the build, because GitHub Pages serves it for any unresolved path at any depth so it cannot use the relative asset paths the built pages rely on. Its tokens are a deliberate copy of the `:root` block in `global.css`, and its font fallbacks a copy of those in `fonts.css`. The fitted CW Chisel wordmark file is embedded in it as a data URI for the logo (it cannot use file paths), so re-embed the font there if it changes. |
| `scripts/wordmark/` | `fit.py` subsets CW Chisel to "Chris Wang" and fits it: vertical sit, optical spacing, word space, trimmed outer edges. Idempotent. Not part of the site build. |
| `scripts/og/` | Share-thumbnail generator. `cards.mjs` (per-page copy and motifs), `draw.js` (the shared canvas renderer), `generate.mjs` (headless-Chromium harness). `npm run og:cards` writes the `og-*.png` cards into `public/`. Not part of the site build. |
| `tests/` | The engine's test suite, on Node's built-in runner with no test dependency added. `support/resolve-hook.mjs` lets Node read the app's extensionless imports as they are, so nothing in `src/` is shaped to suit the runner. Covers the pure layer only (`src/footprint/lib/` and `data/`), because Node cannot parse JSX. See `tests/README.md`. Not built or deployed. |
| `docs/` | Non-app material: `skill-reference/` and research source data. Not built or deployed. No personal or career material; see Personal material below. |

## Conventions

- **Design tokens** (colours, fonts, easing, z-index) live in `:root` in
  `global.css`. Neutrals are intentionally tinted toward the matcha brand hue at
  low chroma — do not "restore" cool-blue slate values; the green lean is
  deliberate and contrast is held to the original lightness, except `--mid`, darkened to oklch 0.50 in September 2026 so small text clears 4.5:1 on the tinted bands.
  The greens themselves share one hue axis (OKLCH 115-120): forest, the inks,
  matcha and lime differ in lightness and chroma, never in hue, so the dark and
  bright greens read as one family. Forest and the sages were moved onto it in
  November 2026 (hue only, so contrast held). Put any new green on that axis.
  The companions are picked against the lime on a colour scheme, not by eye:
  indigo on the lime's split-complement (hue 280), berry as a raspberry on its
  triad (355), amber as a gold one step from it (82), and the communication
  purple near its complement (315), all at chroma close to the lime's so none
  outshouts it. Each has an `-ink` twin for text, 4.6:1 or better on white and
  both lime washes. Change a companion by moving it on that scheme, and keep
  the hand-written copies (Aurora stops, chart rgba fills, Life Footprint's
  category hexes in `footprint.css` and `factors.js`) in step.
- **All editorial copy is data**, not JSX. Add or edit words in `src/data/`,
  never inline in components.
- **The basis of preparation stays in sync.** The footprint's method page
  (`/year-in-carbon/method/`, rendered from `METHOD` in `src/footprint/data/copy.js`
  by `src/footprint/Method.jsx`) is the written record of the model. Any change
  to the footprint engine, factors, abatement options, pathway or forecasting
  logic, boundary or exclusions must update the basis of preparation page in
  the same change. Titles across the site never end in a full stop.
- **Every fashion brand carries a logo.** In Cost Per Wear each company shows its
  real logo through the `BrandLogo` component (`src/fashion/FashionApp.jsx`),
  loaded at runtime by walking the ordered keyless provider chain
  `LOGO_SOURCES` in `src/fashion/data.js` (Google s2 favicons; the earlier
  DuckDuckGo provider was dropped because corporate web filters commonly block
  `icons.duckduckgo.com` as a proxy/anonymiser, which flagged the whole page),
  keyed by the brand's `BRAND_DOMAIN` entry. A load error moves to the next
  provider, and a tiny placeholder response (Google's generic globe) is
  detected by rendered size and treated as a miss. When a domain is missing
  or every provider misses, it falls back to a generated "woven-label" monogram
  (`deriveMonogram()` + `SEGMENT_STYLE`), so every brand always has a mark.
  When adding a brand: add its domain to `BRAND_DOMAIN` (and, for a new
  corporate parent, `GROUP_DOMAIN`) so the real logo resolves, and set its
  `segment` so the monogram fallback reads correctly; add a `MONO_OVERRIDES`
  entry only for a house whose established lettermark differs from the plain
  initials (e.g. Gucci `GG`, Saint Laurent `YSL`). `LOGO_SOURCES` is the single
  swap-point for the logo providers.
- **Every tool states its basis.** Each tool page, public or draft, carries its own
  methodology section (Super Fund Holdings has a whole route,
  `/super/method/`) in the footprint-method pattern: sources with URLs and
  access dates, calculation logic, exclusions named, update cadence, and
  estimate-vs-sourced flags wherever the two mix. A change to a tool's data
  or logic updates its methodology in the same change. On `/super/` every
  fund shows its "last verified" date; on `/progress/` the last-updated date
  renders from a single field in `data.js`.
- **Every subpage is indexed, publicly or privately.** `TOOLS` in
  `src/data/content.js` (rendered by `src/components/Tools.jsx` into the `#tools`
  band) carries one card per public page; `PRIVATE_TOOLS`, right beside it,
  carries one per draft and is rendered by `src/lab/LabApp.jsx` at `/lab/`. Both
  use `ToolCard.jsx`, and an entry in either carries what the tool does, the
  capability it demonstrates, a `scope` line, a `spec` (its chart) and a `span`
  (its width in the bento grid). Those scope figures are hand-typed counts of the
  real data (50 ASX50 companies, 258 fashion brands, 10 super funds, and so on),
  so adding a subpage means adding a card, and growing a tool's data set means
  updating its count in the same change. Each list's spans are written to fill
  its rows across the six-column grid (3-3 for the public pair; 4-2, 2-4, 3-3
  for the drafts), so moving a tool between the lists means renumbering `n` and
  repicking `span` in both. The footer's link columns follow the same rule from
  the other side: `FOOTER.columns.length` drives the grid through
  `--footer-col-n`, so a column emptied by a page moving behind the gate closes
  up rather than leaving a hole. The accent
  colours are chosen to clear contrast on the dark `--night` band, which is why
  `--indigo` is absent there.
- **The drafts are not deployed.** Target Tracker, Cost Per Wear, Super Fund
  Holdings, Grid Intensity, Australia's Climate Progress and Sustainability Daily
  are not finished enough to show, and several make unverified claims about
  named companies and funds, so they are left out of the production build:
  `vite.config.js` builds only `PUBLIC_PAGES` unless `BUILD_DRAFTS=1`, and its
  `dropDraftStatic` step removes the drafts' share cards and Cost Per Wear's
  `public/data/` CSV from `dist/`. `npm run dev` still serves every draft. They
  also stay out of `public/sitemap.xml` and `public/404.html`, carry
  `<meta name="robots" content="noindex, nofollow">`, are absent from `NAV_LINKS`
  and `FOOTER`, and wrap their app in `Gate` in `src/<tool>/main.jsx` (which now
  only matters for a `BUILD_DRAFTS=1` build). The repository is public, so their
  source is readable on GitHub whatever the build does: never put anything
  genuinely confidential in a draft. The home page's tools band carries one
  line of work in progress (`TOOLS_INTRO.bench`), by role, not by result.
  Publishing a draft is the reverse of the list above, plus moving its page from
  `DRAFT_PAGES` to `PUBLIC_PAGES` (and its static files out of `DRAFT_STATIC`)
  in `vite.config.js`, and its entry from `PRIVATE_TOOLS` to `TOOLS`.
- **Two motifs, one meaning each.** Tree rings mean time: decoration in the
  hero's corner only. The experience timeline's ring figure (`CareerRings.jsx`, with
  its geometry and tests) was removed in December 2026, so the timeline stands
  on its own. Dots mean carbon:
  the Life Footprint carbon field, and nowhere else (the ambient dot field
  behind the decarbonisation model was removed in December 2026). The one
  other place is the Year in Carbon intro, which carries the same field as a
  pulsing disc of the worked example's year (one dot to 10 kg, or the next round weight up, 20, 25, 50, when a heavy year would pass the dot ceiling). Do not scatter
  either motif onto pages where it would not carry its meaning.
- **Dispersion is a transition, in two places.** Light through a prism: four
  bands of the palette, in spectrum order (berry, amber, a pale violet, indigo),
  fan out from a figure with a soft bloom behind them and fold back under it
  (asked for in December 2026, from a photographed light leak). It always ends
  clean, so it never reads as data, and it is never a resting state. It lives
  in two places only: the footer wordmark, when a cursor enters the footer or
  keyboard focus lands in it (never on scroll, because the profile and work
  pages are still at rest), and the Year in Carbon total as it lands, once,
  while it counts. The keyframes (`disperse`) and the footer rule sit under
  DISPERSION in `global.css`; the total's rule is `.st-total-num.st-mr` in
  `story.css`. The bands are palette colours, never a stock rainbow, drawn as
  `text-shadow` under the full-ink glyph, so contrast holds and the footer
  notch's measured text range is untouched. Skipped under reduced motion. Do
  not spread it to headings, other figures, charts or share cards, and do not
  make it encode uncertainty until the survey tags its entries by quality tier
  (today every survey-built year carries the same ±30% band).
- **Every tool card draws a chart from that tool's real data.** The specimens
  (`src/components/ToolSpecimen.jsx`, data in `src/data/specimens.js`) are small
  SVG charts: a claimed-versus-reported trajectory, a disclosure histogram, a
  factor comparison, and so on. The numbers are **copied** into `specimens.js`
  rather than imported, because each tool's data module is 130 kB or more and
  none of it tree-shakes, so importing one would land the whole file in the home
  page bundle. That copy is the price, and the rule that pays for it: every slice
  names the file and export it came from, no figure is ever rounded or invented
  to suit the drawing, and **a change to a tool's data updates its slice in the
  same change**. Each specimen also carries a `caption` and a `basis` line
  (sourced, derived, or illustrative), rendered under the chart, because an
  unattributed chart is the thing this section argues against. Charts are
  measured, not scaled: the plate reports its pixel size and the svg takes a 1:1
  viewBox from it, so every chart takes `(w, h)` and computes its geometry.
  Animation is skipped outright under `prefersReducedMotion()`, not sped up.
  The specimens share one strict palette (the card's accent, ink, rule), except
  Year in Carbon's (`kind: 'wrapped'`), which wears the reveal's look: the lime
  "2026 Carbon Wrapped" badge, the total in the wide face, pills in the story's
  headline inks (copied into `WRAP_INK`; keep them in step with `--st-*` in
  `story.css`) and a still colour wash on its plate.
- **Share thumbnails are generated, and kept current.** Every page's Open
  Graph card (`public/og-<page>.png`) is rendered by `scripts/og`
  (`npm run og:cards`) as one dark card in a shared visual family, carrying
  three things and nothing else: a headline in IBM Plex Sans bold whose lime
  second line names the page, a colour-chip row of what the tool covers, and the dotted carbon mesh on the right. No eyebrow, support line, monogram or
  footer (removed in December 2026: they repeated the chips and read as
  generated). The one exception is Year in Carbon's card (`kind: 'wrapped'`,
  `drawWrapped()` in `draw.js`), which wears the reveal's look because the page
  is a Wrapped parody: the `--night` ground with the story's colour wash, the
  lime "2026 Carbon Wrapped" badge, the headline in Special Gothic Expanded
  One, one line under it saying what the page is (the only card with a support line), and pill chips, with the same carbon mesh on the right.
  **Whenever a page
  gets a major function or UI pass, regenerate its card in the same change** so
  the link preview reflects the page, then commit the updated PNG and keep the
  page's `og:image:alt` in sync. Card copy and motifs live in
  `scripts/og/cards.mjs`; the shared renderer is `scripts/og/draw.js`. The
  headline must say what the page is (the card markets the page), all copy
  follows the writing rules below, and a card never shows personal numbers.
  Home (`/`) and Work (`/work/`) intentionally keep the profile card
  `og-image.png`, generated by the same script as a `kind: 'profile'` card:
  my name in CW Chisel, my role under it, and a chip row of what I work on
  (it replaced the lime business-card version in December 2026); method pages
  reuse their parent page's card. Only the profile card's name is in CW
  Chisel, read from the fitted wordmark file in `src/assets/fonts/`. The drafts' cards are kept in the same family, so
  publishing one needs no new artwork; `/lab/`
  has no card, because nothing should be previewing it.
- **One slider, one copy button.** Every `<input type="range">` on the site
  goes through `src/components/Range.jsx`, and every copy-to-clipboard action
  through `src/components/CopyButton.jsx`. Both stay native controls underneath
  (full keyboard and assistive-tech behaviour); the shared part is a track that
  fills to the value with optional step notches, and a confirmation that lands
  on the control that was pressed. Pages tune the slider through
  `--rng-thumb` / `--rng-track` / `--rng-fill` on the wrapper and pass their own
  button class to `CopyButton`, so a control looks like its neighbours rather
  than like an import. Do not hand-roll a fifth range or a fifth copy state.
- **A calculation that matters lives in a plain module, not a component.**
  Node cannot parse JSX, so anything inside a `.jsx` file is beyond the reach of
  the tests. `src/footprint/lib/swaps.js` exists for that reason: the reveal's
  two counterfactuals (the American grid swap and the bus-versus-rail line) are
  derived there and rendered in `story/moments.jsx`, so their numbers are
  checked against the factor tables rather than against a screenshot. When a
  component grows arithmetic, move the arithmetic out and test it.
- **A figure quoted in prose is pinned to the table it came from.**
  `tests/published-figures.test.js` reads the copy and the factor set together:
  the 38x American grid spread, the 4.9 t swing between the lightest and
  heaviest state grids, and the four-times bus-to-rail ratio all have to keep
  matching the data. A refresh that moves one of them fails the suite, and the
  sentence quoting it has to move in the same change. Where a number can be
  derived rather than typed, derive it: `US_GRID_SPREAD` and `PT_MODE_RATIO` in
  `factors.js` are exported for exactly this, and the reveal's copy carries
  `{name}` placeholders instead of hard-coded state names.
- **Motion respects preferences.** Gate every animation/loop on
  `prefersReducedMotion()` and cursor-only interactions on `canHover()` (both
  from `src/utils/media.js`). Canvas/WebGL loops must pause off-screen via
  `IntersectionObserver` and clean up on unmount.
- **One place for the sticky nav's headroom.** `.nav` is sticky at `top:0` on
  every page, so anything scrolled to the top of the viewport lands under it.
  That clearance is expressed once, as `scroll-margin-top:calc(var(--nav-h) +
  0.75rem)` in `global.css`, and `--nav-h` is measured from the live bar by
  `useStickyNavHeight()` (`Chrome.jsx`) rather than hardcoded, because the bar
  is not one height everywhere: the six nav links hold one 53px row from 681px
  up (the tightening band in the NAV block of `global.css` is tuned to that),
  but a longer label or another link reopens a two-row band, as the old eight
  did between about 680px and 750px. Anything else pinned at the top of a page is measured the
  same way, by `useStickyBarHeight()` in the same file: it takes the bars that
  share `top:0`, publishes the tallest as a custom property, and treats a bar the
  stylesheet has left static at that breakpoint as no headroom at all. That is
  how the footprint planner's readout knows where to pin under the mode bar and
  the nav (`--fp-chrome-h`). Every route that lands on a section goes through it: a nav click calls
  `scrollIntoView` instead of doing its own offset maths, and `useHashLanding()`
  covers a hash that arrives before React has rendered the target (a shared
  link, or the cross-page `../#scenario` anchors in every sub-page's nav and
  footer) while leaving Back/Forward scroll restoration alone. Do not
  reintroduce a per-call offset calculation.
- **Native form controls reach 16px on touch.** iOS Safari zooms the page in,
  irreversibly, when a focused text control is under 16px, and the site's
  controls are typed small on purpose. Each page's stylesheet carries a
  `@media (pointer: coarse), (max-width: 680px)` block raising its own inputs
  and selects to 16px, filed under the heading `MOBILE FORM CONTROLS` (the
  rationale lives once, in `global.css`). Add a control under 16px, add it
  there. Never fix this with `maximum-scale=1`: pinch zoom stays available.
- **Accessibility:** keep the skip link first, `aria-current` on the active nav
  link, decorative canvases `aria-hidden`, and purely visual motion (e.g. the
  cycling role text) hidden from assistive tech with a static `.sr-only` label.
  A tab strip is the full WAI-ARIA contract or it is not a tab strip: roving
  `tabIndex`, arrow keys, `aria-controls` and a matching `role="tabpanel"` (see
  `FieldGuide` in `src/fashion/FashionApp.jsx` for the reference shape). Roles
  without the keyboard behaviour behind them are worse than plain buttons.
  Prefer explicit transition property lists over `transition:all`, which
  animates layout properties by accident.
- **Plain labels, no scaffolding.** A reader took the site for generated on
  sight (December 2026), and the audit traced it to the shell, not the words.
  So: no numbered section labels (`00 / Profile`), no small capital-letter
  tracked labels, and no eyebrow above a section that already has a title.
  Labels are sentence case in the sans face, and so are figures and source
  lines. Numbers stay only where the order is real (the five pipeline
  stages, the model's three steps). No film grain, scroll progress bar or
  ambient background effects (one exception, asked for in December 2026: on a
  phone the home hero lays the Year in Carbon aurora's four stops as still CSS
  gradients on its band, under PHONE HERO GRADIENT in `global.css`; no canvas,
  no motion), no big-number outcome tiles, and no rotating
  headline. Corners are small (the radius tokens top out at 14px, and
  `--r-pill` is 8px, so buttons and chips are rounded rectangles, not pills).
  My name as a wordmark is the only logo: the ring mark is gone from the nav,
  footer, favicon (now my initials), share cards and link-preview cards. No
  mottos or statements of principle, and no "How I work" section. The
  footer's notch stays. The profile, work and method pages are still: their
  entry points call `holdStill()` (`src/utils/media.js`) and set framer's
  `MotionGlobalConfig.skipAnimations`, so no reveals, counters, magnetic pulls
  or drifting canvases; headings no longer split into letters. The one moving
  thing they keep answers input, not scroll: the footer wordmark's
  dispersion (see above). The footprint
  page keeps motion only in its reveal story, the survey and the pulsing dots
  in its intro (the one ambient element, kept on purpose: it pauses off-screen
  and is a still disc under reduced motion). No decorative
  icons beside labels or headings (the `Icons` set is kept for controls such
  as copy), no drop shadows (the shadow tokens are `none` and a final rule
  removes any other), and the five stages are plain rows between hairlines.
  The body face is IBM Plex Sans (`--sans`) for running text, labels, controls,
  sub-headings, figures and titles (h1 to h3 marked `.display` are Plex Sans
  bold). The Chris Wang wordmark is the only text in CW Chisel, my own
  lettering; do not set a title, headline or figure in it. The five stage numbers sit on full-strength chips
  of their stage colour with dark figures, the one bright moment in that list.
  The work experience rail holds each employer's colour from its node and
  blends (in OKLCH) into the next by the next node, and each entry's top rule
  fades from its employer colour into the hairline. On a phone the model's
  profiles wrap in a two-column grid, and its FY30 readout pins under the nav,
  never to the foot of the screen, where iOS Safari's toolbar covers it. Do not
  reintroduce any of these.
- **Unslop runs in polish mode here.** `.claude/skills/unslop` (CC BY 4.0,
  Damir Sokolovsky; keep the credit) is for auditing a page against its slop
  signs, one page per change. The direction is already set by `PRODUCT.md` and
  this file, so the skill never writes a new one: the matcha ramp, the
  self-hosted faces and the hand-drawn `Icons` set are the brand, not slop. Where the skill and this file disagree, this file wins. Its
  copy pass edits `src/data/` only and never moves a figure. Its visuals pass
  generates nothing: the moments on this site are charts drawn from real data.

## Develop

```bash
npm install
npm run dev      # local dev server
npm test         # engine + factor tests (node:test, no test dependency)
npm run build    # production build to dist/
npm run preview  # preview the production build
```

Run `npm test && npm run build` before committing. Both gate CI: `ci.yml` runs
them on every branch and pull request, and `deploy.yml` runs them again before
publishing from `main`.

## Deployment

GitHub Actions (`.github/workflows/deploy.yml`) tests, builds and publishes
`dist/` to GitHub Pages on push to `main`; `.github/workflows/ci.yml` runs the
same two steps on every pull request, so the gate fires before a merge rather
than after it. `base: './'` in `vite.config.js` keeps asset
paths relative so the site works at the domain root or under a repository sub-path.

The site moved here from the `itschriswang/Portfolio` repository in December 2026,
starting from one commit, so the old history (CVs, letters and drafts reachable
through its `refs/pull/*`) does not come with it. The custom domain is set in
Settings, Pages, not by a file, because the deploy runs through Actions;
`public/CNAME` is kept as the record of it. Never upload trial fonts, sample
images or anything personal to the root: every commit here is public for good.

## Content rules

- Every figure and claim on the site must trace to Chris's own record, and must match his current CV. When a claim changes in one, check the other: the stage examples (`PIPELINE`) and the bio in `src/data/content.js`.
- The experience section, headed Work experience (`EXPERIENCE`, `EDUCATION`), lists employer, team, titles and dates only, plus a credential held in a role as its `note` (Green Star AP while at WSP; not current, so never shown as held now). Per-job outcomes are left off on purpose, so each CV can be tailored without the site contradicting it. Do not add bullets back.
- Describe work in progress by role, not by result. Do not write "lodged", "launched" or "resolved" before it is true.
- Past consulting clients stay anonymised.
- No side-stripe borders: no coloured `border-left` accents on cards, callouts or lead paragraphs (see `.claude/skills/impeccable`). Use a full hairline border, a tint, or nothing.
- Traps in the tooling and deploy are in `GOTCHAS.md`.

## Writing rules (for any site copy)

Australian English. No em dashes. No en dash clause separators in prose. Active
voice. Written in Chris's voice.

## Personal material

This repository is public. Personal career material, application drafts and
anything naming colleagues or internal employer data does not belong in it, in
`docs/` or anywhere else.

## Models (every repository)

Sessions run on Sonnet as the main model (`/model sonnet`), with Opus as the advisor (`/advisor opus`) and subagents on Haiku. `.claude/settings.json` sets all three (`model`, `advisorModel`, and `CLAUDE_CODE_SUBAGENT_MODEL` under `env`), so a new session starts that way.

| Model | Use it for |
|---|---|
| Opus, as advisor | Planning a piece of work, a recurring error, and checking the work before it is handed over |
| Sonnet, the main model | Writing and editing files, building documents and workbooks, running the builders and checks |
| Haiku, in subagents | Searching files, reading web pages and documents, gathering material |

- Consult the advisor before starting anything with more than a few steps, when the same error comes back, and before handing work over.
- Give a subagent a narrow job (find, read, list) and keep the judgement and the writing in the main session.
- A `/model` choice in a session overrides the setting for that session only. The advisor needs a recent Claude Code version and isn't available on every provider; if `/status` shows it off, carry on with Sonnet and ask Opus by switching with `/model opus` for the planning or review step, then back.
