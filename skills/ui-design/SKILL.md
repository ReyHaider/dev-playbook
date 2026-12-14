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

## Tokens are the one source
- **Every scale is a token:** colours, type sizes with line heights, radii, shadows, extra
  spacing, z-index, motion durations. Tailwind's default namespaces for them are reset
  (`--text-*: initial` and so on), so an off-scale class does not exist. Start from
  `templates/theme.css`. Tailwind has no namespace for z-index or durations: they are plain custom
  properties, used as `z-(--z-dialog)` and `duration-(--duration-fast)`.
- **Web only:** Tailwind's `@theme` is the source. **Web plus Expo:** DTCG token files are the
  source, and Style Dictionary generates both the `@theme` CSS and the Expo theme module. CI
  regenerates the outputs and fails on any difference.
- DESIGN.md starts from `templates/DESIGN.md`. Its prose is written by hand; its token front
  matter is generated from the source, never typed, so the linter can check contrast and
  references.
- Each front-end project's CLAUDE.md has a four-line UI section:
  ```
  - Design system: docs/design/DESIGN.md. A screen is done when its definition of done passes.
  - Build from components/ui.
  - No arbitrary values (text-[, rounded-[, shadow-[, hex colours): add a token instead.
  - No raw <button>, clickable <div> or Pressable outside components/ui.
  ```

## House style
- Inputs are 16 px text on phones.
- A placeholder shows an example ("e.g. 3 days…"), never the instruction. A hint under a field
  only when it says more than the label and the placeholder.
- Nothing said twice: no line under a list's title repeating it, no count beside a title the list
  already shows (a filtered "3 of 12" only while filtering), no pill repeating the section heading
  on every row, no column that is the same on every row.
- A yes or no is a tick or a cross, with words for a screen reader. A status with more than two
  values is a badge.
- At most two levels of nesting: a card holds groups, never a bordered box inside a bordered box.
- Numbers in the interface font with tabular figures. The one exception is a title in a display
  font, whose figures are lining.
- A question that must stop the person is the app's own dialog: the question as its title, the
  safe answer focused, Escape and the backdrop as the safe answer, red only when something is
  lost.
- Save is disabled until something changes, with "No changes to save" beside it. A new record's
  Add is always enabled, and the save says what is missing.
- After a save, return to where the editor was opened, with a closable notice naming what changed.
- One strength per colour job: fixed opacity steps for tints, borders and focus rings. Any other
  step is a new colour.
- Uppercase tracked text only as an eyebrow above a title, never a field label.
- An empty list is the empty state alone, with no tabs or filters over nothing.
- Destructive actions are not on every row: they go on the record, or behind a "…" menu whose
  deleting item is red and asks in a dialog.
- An outside service a page depends on shows its state on that page, read as the page opens.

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
- `:target` never matches after an in-app link (a client router moves with `pushState`): to
  highlight a row named in the address, read it from a query parameter instead.

## Checks that fail the build
- **The design audit:** copy `templates/design-audit.mjs` and `templates/design-audit.json` to the
  project root and set `roots`, `uiDirs` and `tokenFiles`. Run `node design-audit.mjs --write`
  once to record today's counts, commit the budget, and run `node design-audit.mjs` in CI. It
  counts arbitrary values (`text-[`, `rounded-[`, `shadow-[`, hex colours in classes or styles),
  `transition-all`, numeric `fontSize`, and raw
  `<button>`, clickable `<div>` and `Pressable` outside `uiDirs`. A rise fails the build: counts
  only fall. After a fall, `--write` locks it in; it refuses while any count is over budget.
- ESLint with `jsx-a11y` and the typed promise rules `no-floating-promises` and
  `no-misused-promises`.
- The DESIGN.md linter, pinned:
  `npx -y -p @google/design.md@0.4.0 designmd lint docs/design/DESIGN.md`, 0 errors and 0 warnings.
- With DTCG tokens, the regenerate-and-diff check.

## Browser checks
A Playwright suite, pinned with the project, visits every route in every state at 320, 360, 390,
768, 1024 and 1280 px, and prints numbers. It asserts:
- no horizontal overflow, measured with every `<details>` open and `aria-hidden` decoration
  skipped;
- no serious or critical axe violations (WCAG 2 A and AA);
- targets of at least 44 px on customer screens;
- no console errors;
- a width and height on every image.

How it runs:
- **Data:** seeded or mocked, so CI needs no database. Each route's states come from fixtures.
- **In a build session:** run it for the routes you touched and read the text output: its numbers
  cover the screenshot matrix in Checking it. Look at two or three viewport screenshots only after
  a change to layout or visuals (each costs about 250 to 1,300 tokens). The full matrix is for the
  person's review at a checkpoint.
- **CI also runs** `toHaveScreenshot` on a few stable pages at 2 or 3 widths, with Linux baselines
  refreshed by a manual workflow, and Lighthouse CI budgets on the key pages.
- **Tooling:** `npx playwright` from the project's pinned version. No browser MCP server and no
  Claude in Chrome by default. The official `playwright` plugin is not used: it runs an unpinned
  version in a visible browser. The suite and CI use Playwright's own browser; `channel: "chrome"`
  (Playwright gotchas) is for local ad-hoc runs.

## Definition of done for a screen
1. Built from tokens and `components/ui`.
2. The design audit budget is not exceeded.
3. The browser checks pass at all six widths, in every state.
4. `web-interface-guidelines` is clean on the changed files.
5. The `design-reviewer` agent's High and Blocker findings are resolved.
6. The person walks the flow once in a real browser, and on a phone for the keyboard and safe
   areas.

## A design pass on an existing app
- **Count first:** an audit with a table of measured inconsistency (type sizes, radii, shadows,
  button styles, badges), from the counting above or the audit script.
- **Then DESIGN.md,** with each open decision put to the person as options with a recommendation,
  and their rulings in its Decisions table.
- **Then two or three variants of the hardest screen,** behind a URL switch, for the person to
  choose from.
- **Then rebuild in batches,** shared components first, then a section of screens at a time. Each
  batch passes the definition of done.

## Skills
- `web-interface-guidelines` (Vercel, vendored and pinned): reviewing or finishing web UI code.
  Its house overrides win where they disagree.
- `react-composition` (Vercel, vendored): designing reusable React components.
- `react-native-guidelines` (Vercel, vendored): React Native and Expo screens.
- `frontend-design` (Anthropic, official marketplace): enabled only in front-end projects, for new
  surfaces and brand-led pages. Never for restyling an existing system: DESIGN.md rules there.
- `expo` (Expo, official marketplace): in Expo projects, its UI skills only, not its EAS ones.
- `shadcn`: only in projects that use shadcn.
- The `design-reviewer` agent: in the review session of any branch that changes UI.
- Not used: ui-ux-pro-max, Impeccable, web-artifacts-builder, theme-factory, and the Figma and
  Storybook MCP servers unless a project uses those tools. Vercel's `react-best-practices` waits
  for the first React project, to be trimmed for the React Compiler and Workers.
- Vendored skills are pinned to a commit, with their source, licence and date in their `SKILL.md`
  and in `THIRD_PARTY_NOTICES.md`, and refreshed on purpose, never automatically.

## Expo
- Tokens are generated from the shared DTCG source into the Expo theme module. Type sizes, colours
  and spacing come only from it.
- The audit's React Native rules: numeric `fontSize`, and raw `Pressable` outside `uiDirs`. A
  `Pressable` that `stack-expo` calls for (one calling `router.push` in place of `Link asChild`)
  lives in `components/ui` like any other.
- Text scales with the system's font size: never turn font scaling off.
- On a native screen, the definition of done's item 3 is the screen's Maestro flows passing on a
  phone, and item 4 is `react-native-guidelines` clean on the changed files.
- Maestro flows run locally. EAS Workflows only after confirming they stay within the free plan.
- Accessibility props are checked in review.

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
