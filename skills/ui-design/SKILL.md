---
name: ui-design
description: "Interface rules for web and mobile screens: a design system, every state, the width matrix, measured overflow, CSS and Playwright gotchas. Use when designing, building or reviewing UI."
---

# UI design

## Design system
- **Write a design system before the second screen, not just colour tokens.** Without one, every
  page decides type, spacing and buttons again: an audit of a grown app counted 22 font sizes, 9
  corner radii, 23 shadows, 4 primary-button styles, 3 badges and 3 empty states. A system has 6
  or 7 type sizes, 3 radii, 2 or 3 shadows, a spacing scale, and one component per job (a button
  set, a badge, an empty state, an "Add" pattern).
- Keep it in `docs/design/DESIGN.md`: tokens, page templates, components, do's and don'ts,
  decisions, a definition of done. **Nothing ships with a size, radius, shadow or colour that is
  not in it.** Google's `design.md` format has a linter (pin its version; on Windows call it as
  `designmd`, the `design.md` command exits 1 silently).
- **Audit by counting:** grep the distinct values (`text-[..px]`, radii, shadows, button classes)
  to measure inconsistency rather than describe it.
- **Two kinds of screen, two sets of rules.** Customer screens (a phone, now and then): one task
  per screen, calm, one focal point, 44 px targets, the answer first. Admin screens (a computer,
  an hour at a time): dense and scannable, every page built from the same template, each record's
  state visible at a glance, actions always in the same place, tables or compact rows past about
  ten items.
- **Editors:** the record's status at the top, a sticky save bar, Delete set apart (never under
  Save, never a red button on every row), hints printed under fields (never a hover-only "?"), no
  browser `confirm` or `alert`.
- **Copy:** sentence case, verbs on buttons, help that says the consequence ("members see it once
  it is live"), not the mechanics. Numbers in tabular figures; dates through one formatter.
- **Motion:** colour, opacity and transform only, 150 to 200 ms, never `transition-all`; reduced
  motion handled once, globally.
- **Definition of done for a screen:** built from the system's components (any deviation written
  into DESIGN.md first) · an interface-guidelines review of the changed files · screenshots of
  every state across the width matrix · the edge check with every panel open · a real browser pass
  of the flow.

## Before building
- **Wireframe phone and desktop in ASCII in the plan**, and write the UI rules (what "well
  designed" means here) up front, so the screenshots are judged against something:
  1. Looks like the rest of the app: same tokens, radius, hover, focus ring. Nothing new to learn.
  2. Targets at least 44 px; never a button inside a link (stretched link plus a separate button).
  3. A grid rule per width (1 across under 360, 2 from 360, 3 from `md`), equal-height cards.
  4. No dead ends: designed empty, no-match and broken-image states. Never a broken image icon.
  5. Fast on a phone: smaller image sizes, `loading="lazy"`, fixed width and height so nothing jumps.
  6. Accessible: alt text, `aria-live` on results, `aria-pressed` on toggle chips, visible focus,
     logical tab order, new-tab links announced.
  7. Honest: show no data that will drift (prices, stock) unless you own it.
  8. Immediate: a control shows its new state at once and reads the real value back after. A
     switch whose value waited on async work jumped back, then forward again.
- **List every state and design each one:** empty, partial, result, each error, each edge case,
  pre-filled.

## Checking it
- **Screenshot matrix: 320, 360, 390, 768, 1024, 1280 px**, every state, light and dark if there is
  a theme. Check edges align, no inner scrollbars, nothing truncated.
  Script it (Playwright, a widths array) so it is one command per checkpoint.
- **Measure overflow; don't ask whether the page scrolls.** Once overflow is hidden, "does it
  scroll sideways" passes over a real overflow. Measure what sticks out past the screen edge, with
  every `<details>` panel open (closed content reports a size but is not visible), skipping
  `aria-hidden` decoration. That check found two overflows the first one had passed.
- **Measure, don't guess.** Decide a fallback by measurement: a tab bar's cells at 360 px with 6
  and 7 tabs; under ~48 px a cell moves to a menu on phones. Measure first-screen fit at short
  heights too (360 × 640).
- Review the screenshots at a checkpoint **before** writing polish or tests around the layout.
- **Look closely at anything round, and read the dev overlay's issue count** in every screenshot:
  a circle came out square on Android, a gradient ring was jagged, and a React key warning showed
  only with some data, months after the code was written.
- Keyboard-only pass: tab order, arrow keys in radio groups, visible focus. Check screen-reader
  labels.
- Input UX: show an error after a pause, not mid-typing ("2," on the way to "2,5" must not flash red).
- Check the deployed staging site too, and a real phone for keyboard-open and safe-area behaviour.
- Test origin, CORS and framing rules in a real browser: services often enforce them only for
  browsers, so curl tells you nothing.
- Screenshot runs on a real account write real data (read receipts): clean up after.

## CSS and HTML gotchas
- `overflow-y-auto` alone scrolls on both axes, so one element a little too wide lets a phone drag
  the page sideways: scrollers are `overflow-x-hidden overflow-y-auto`.
- A bare `grid` sizes its column to its content, so an item cannot shrink below its min-content (a
  long name pushed buttons off a 360 px screen): `grid-cols-1` (`minmax(0,1fr)`), or `min-w-0` on
  the items.
- An `<input>` keeps a built-in width of about 20 characters in a flex row, even with
  `min-w-0 flex-1`; `w-0 flex-1` lets it shrink.
- `sr-only` is `position: absolute`: with no positioned ancestor inside a scrolling area it is
  placed against the page and can make the whole page taller than the screen. Put `relative` on
  its container.
- N cells each 1/N of a measured width wrap the last one (the fractions add up past the edge):
  floor the cell to a whole unit and set the row to N of them.
- A modal `<dialog>` focuses its first field when it opens, and React's `autoFocus` cannot steer
  it: a field that opens a list on focus opens it over the dialog. Open such lists on click or key.
- A field outside its form joins it with the `form` attribute (forms cannot nest).
  `new FormData(form)` includes it, but its `input` events do not bubble through the form: listen
  on a wrapper around both.
- Draw rings and arcs as an SVG circle with `stroke-dasharray` and `pathLength="100"`; a CSS conic
  gradient under a hard radial mask is jagged at both edges.

## Playwright gotchas
- Wait for hydration before acting: open the page, then interact.
- Locate by role (`getByRole("heading", { level: 1 })`), not structure (`main h1` finds nothing on
  a page without `<main>`). Scope to the form: `[name="description"]` also matches
  `<meta name="description">`.
- `getByRole("button", { pressed: false })` also matches buttons with no `aria-pressed` at all:
  for toggles, select `button[aria-pressed]`. `getByRole("alert")` also finds Next.js's empty
  route announcer: scope it (`main [role=alert]`).
- One worker when specs share a database. `trace: "retain-on-failure"`.
- `channel: "chrome"` drives the installed Chrome, no browser download; ad-hoc scripts need the
  same channel.
- Chrome page loads failing (`ERR_CONNECTION_RESET`, `ERR_QUIC_PROTOCOL_ERROR`) while Node's
  requests to the same pages succeed is the network, not the app: launch with `--disable-quic
  --disable-features=PostQuantumKyber,UseMLKEM,EncryptedClientHello`.
- `page.route` does not intercept a redirect's target: stub the first URL as well.
- An `<img>` can fail before React attaches `onError`, and React does not replay it: check
  `complete && naturalWidth === 0` when the ref attaches.
- Under `tsx`, `page.evaluate(fn)` can fail with `__name is not defined`: run
  `page.evaluate("globalThis.__name = (fn) => fn")` first.
