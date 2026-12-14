---
name: app-build-playbook
description: Ajlal's engineering playbook, learnt shipping a production web app, its admin panel and a companion mobile app (with an LLM assistant) to real customers. How to plan (runbooks, decision tiers, reviewable increments), keep docs honest, design for robustness (fail closed, structural invariants, append-only audit data), release safely (CI-only deploys, staging/production separation, migrations, destructive SQL), test and debug (unit, DB, e2e, live LLM eval, assertions that can fail, slow versus broken), design and check UI (a design system from day one, screenshot width matrix, every state, measure don't guess, CSS gotchas), build LLM features with guardrails, integrate third-party services, set up the dev machine and Git accounts, build an Expo app, and work with clients. Use when starting a new project, writing a plan or runbook, setting up CI, tests or deploys, designing, building or reviewing UI, adding an LLM feature, integrating an outside service, building a mobile app, or doing anything destructive to data.
---

# App build playbook

Learnt building and running a client's production web app, admin panel and Expo mobile app (Sep
to Nov 2026): Next.js 16 on Cloudflare Workers, Postgres on Neon, the Claude API, live for paying
customers. Every rule is here because skipping it cost something; the reason follows the rule.
Sections 1 to 10 apply to any project; section 11 is stack-specific; section 12 is the day-one
checklist.

---

## 1. How to work

- **Ship in reviewable increments.** One task, then stop with something diffable. One turn that
  landed 152 files could not be reviewed, and what cannot be reviewed cannot be debugged later.
- **A question is not a go.** "Does that make sense?", "is this achievable?", "fine?" ask for an
  assessment. Answer, then wait for an explicit go.
- **Tier every decision.**

  | Tier | Examples | Do |
  |---|---|---|
  | Sticky | dependencies, version pins, schema, data shapes, auth, wire contracts, rule-document wording (labels, policy, rubric), anything destructive | Stop. Options with a recommendation. Wait |
  | Shaped | a component's internals, a new util, file placement | Do it, flag it on its own line |
  | Trivial | naming, CSS classes, comments | Just do it |

- **Plan in a runbook, written just before the work** (not weeks ahead, it goes stale):
  preconditions (verified) · environment facts (with the command that checked them) · decisions
  table (choice, alternatives, why) · numbered steps, **each with a verification** ("run X and
  confirm Y", never just "run X") · known pitfalls · rollback · execution log filled in as you go.
  Get the decisions and steps reviewed, take the pushback, then execute. When it ships, move its
  gotchas to LESSONS and its finished items out of OPEN-WORK.
- **Surprises interrupt.** When reality contradicts the plan, stop and say so before continuing.
- **Checkpoints carry evidence:** diff, test results, screenshots. One commit per reviewed batch.
- **Show the diff, get approval, then commit.** Read `git diff --cached --stat` before every
  commit, and chain `git add … && git commit` with nothing between: a `git add` naming a moved or
  removed path fails whole, and after a `;` the commit still runs with only what was already
  staged (it shipped half a change, twice).
- **Check a path is free before creating a file.** A new module was written over an existing one
  with the same name; 108 tests failed in files nobody had touched, and the write said "updated",
  not "created".
- **Run each full suite once per batch.** Rerun a failure once; if it then passes, report it as
  flaky and move on.

## 2. Keep the records honest

- A small set of living docs, each with one job:
  - `CLAUDE.md`: what it is, the one defining requirement, non-negotiables, environments,
    commands, working agreement. Short; points elsewhere.
  - `ARCHITECTURE.md`: **as built**, not as designed. Archive the original design and label it.
  - `OPERATIONS.md`: environments, releasing, secrets, backups, and a "when something breaks"
    table with **Symptom / Do / Do NOT** columns. It supersedes commands in old plans.
  - `LESSONS.md`: one line of what bit us, one of why or what to do, and the source. Add the
    moment something bites, not only in a runbook's log.
  - `OPEN-WORK.md`: everything still to do; remove items as they ship.
  - `docs/design/DESIGN.md`: the design system (section 6).
  - Client asks: what we asked or promised, with **sent / not sent**. Drafts get written and
    never sent.
- **Shipped runbooks are history.** Their commands go stale; check one against OPERATIONS before
  running anything from it.
- **If reality disagrees with a doc, fix the doc in the same change.** Stamp "current as of".
- **Comments say why, with the incident:** "on 2026-09-16 the default 60 s cache stranded two
  customers on the consent screen". Cite decision ids ("runbook P14, D9") so the reasoning is one
  click away.
- **Every judgment call on domain data gets a written entry with its reasoning**, so the client
  can audit every number.

### Writing interlocking rule documents
Documents that decide outcomes together (a policy, a labelling guide, a grading rubric, the
definitions in a spec) need the discipline code gets. Written one after another with no tests, an
eval project's policy, guide, rubric and scenario list held about 100 contradictions (Nov 2026).
The first ("only billing approves refunds", against the guide's refunds team) was caught by eye;
the rest took about 1M tokens of audits once everything was written.
- **One named home for each definition, and as few copies as possible:** allowed values in the
  schema or contract code, meanings in the guide, rules and numbers in the policy, grading in the
  rubric. Everything else links to the home instead of rewording it; a decision table records an
  approval and is not a copy kept in sync. Only a copy that cannot be a link (a spec listing the
  allowed values, an example quoting a number) gets a test against its home. The same definitions
  had been reworded in about six places, and drifted. The first fix tested copies instead of
  removing them (the policy and guide both kept the urgency table, and tests read the plan's
  tables, making the plan a third copy): cut copies first, then test what is left.
- **Cases before rules.** Write about 30 boundary cases with the label each should get, and get
  the labels approved: those are the real decisions. Then write rules that produce them, and test
  that the document's worked examples match the cases. A later change to a rule updates the cases
  it affects first.
- **One narrow, fresh reviewer per document, as it is drafted.** The brief: check this draft
  against these named files and list the conflicts. It replaces broad audits of every document
  once all are written (the whole-branch review before merging stays).
- **A fresh session per phase,** reloading the process skills at the start (superpowers'
  executing-plans and test-driven-development). Drafts written last, on a compacted context,
  picked up stale text ("only billing" came from an earlier probe prompt).
- **No silent decisions.** Label definitions, policy wording and rubric wording are sticky: a rule
  choice not in an approved table gets asked. "Keep going" process rules (superpowers' "rulings,
  not stalls") are built for code, and they removed the pauses where those choices would have
  been raised.

## 3. Design for robustness

### Make the important rules structural, not remembered
- Enforce an invariant where it cannot be skipped: "only approved content is readable" lives in
  the WHERE clause of every accessor, and the mappers throw on an unapproved row.
- **Registry test:** list every exported accessor and fail on any new export until someone
  classifies it. It caught a missing gate the day it was written.
- **Data validation as a blocking CI gate from day one.** Validation added "once the data
  settles" never gets added.
- Port critical math into code and check it row by row against the source of truth; block
  anything that disagrees with itself from going live.
- **Keep code that scripts and background jobs need free of framework imports**, and hand it its
  dependencies (the database) as arguments. A module that imports the router cannot run in a
  script ("createContext is not a function") and drags the framework into a worker entry.

### Fail closed
- **A security switch must never fail open when unset.** An "unset means off" flag for the
  sign-in code turned a missing secret into "type an email, become that person". There is no
  bypass switch; the email alone is never a credential.
- Missing config turns the feature **off with a visible message**. Never fall back to another
  environment's value.
- Only a cached **yes** is trusted; absence means deny. Rate limits fail closed. A webhook with
  no secret configured refuses every call.
- **"Could not check" is neither "fine" nor "broken".** Block on a confirmed fault, warn loudly
  when unverified, add a strict mode once the check can really run. (A guard that failed on
  "cannot read" blocked three deploys carrying fixes customers were waiting on.)
- A check with nothing to check must fail, not pass (no build output → exit 1).
- An outage must not look like a logout: "session store unavailable" answers 503 and never
  redirects to sign-in.

### Data
- **Append-only for anything audited** (approvals, consents, deletions), read through a "current"
  view. Keying approvals on `(kind, ref)` overwrote history.
- An approval is attributed: who, when, and the hash of the exact text. Sort keys before hashing
  (`jsonb` reorders them); keep review metadata out of the hash or approving invalidates itself.
- Deletes keep a full copy; ids are never reused (suffix `-2` instead).
- **Derive on read** rather than schedule (what is due today is computed when asked).
  **Re-resolve stored references on read**, so a corrected value is never re-shown from a snapshot.
- **Reference a value; don't copy it onto another record.** A copied name went stale the day its
  source changed. Text that belongs to one variant lives on that variant; a row two variants
  share holds only what is truly shared.
- Deterministic lookups over fuzzy ones: exact → alias → split. The index throws on a key
  collision; an ambiguous input resolves to the group, never to a guessed item.
- Database `now()` is the transaction's timestamp; never mix DB time with server time (broken
  ordering, negative durations).
- Every background job writes a run row, **including on failure**. Otherwise a job failing every
  week looks exactly like a job nobody looked at.
- Know every cache between you and the database. A pooler's default 60 s read cache served stale
  sessions, and would have served a corrected value's old version.

### Auth
- Passwordless: email plus a 6-digit code, not a magic link (mail scanners spend single-use links).
- Hash the code, expire it in minutes, cap attempts, rate limit per address and per IP.
- Opaque session id in a `__Host-` cookie; the DB row is authoritative; idle timeout plus an
  absolute cap. Set `Secure` from the request, not `NODE_ENV`; sign-out clears the cookie with the
  same attributes sign-in set.
- Admin access never depends on an outside system's state (a CRM tag, a subscription) that can be
  removed.

## 4. Environments, releases, secrets

- **Separate data per environment from day one.** Local and staging wrote to the live database for
  weeks. `.env.local` points at staging, always.
- **Prove a separation by behaviour, not config:** write a marker row in one, ask each
  environment about it.
- **Deploy only from CI.** The build baked `.env.local` (database password included) into the
  bundle, and unset production secrets silently fell back to the dev values. A CI step fails the
  deploy if the bundle carries any `.env` key (prints names, never values).
- Staging deploys on push to main; **production is a manual "Run workflow" on main only**; never
  deploy a pull request; deploy concurrency queues, never cancels mid-upload.
- **"Re-run jobs" on an old run deploys that run's commit.** Start a fresh run.
- Check required secrets first and fail legibly. A deploy that silently skips leaves a green tick
  on something that did not ship.
- **State infrastructure settings explicitly.** An absent key can keep the previously deployed
  value; environment blocks may not inherit bindings; name the account id per environment.
- **Tools that default to production** (the Neon MCP tools did): always pass the branch.
- Secrets per environment, never in the repo or chat; scripts read them from env files. Note any
  token tied to a person's account membership: it dies at hand-over.
- **Migrations:** generate → read the SQL (generators emit `ADD COLUMN NOT NULL` with no default)
  → commit → apply to staging → test → apply to production **before** the deploy that needs it.
  Additive first, drop later. Never push a schema straight into a database.
- **Destructive SQL:** fresh backup, one transaction, each DELETE followed by a row-count
  assertion that raises and rolls everything back. Order deletes when one finds its rows through
  another table.
- Put compute next to the database (region hint). When the DB is far away, raise test timeouts
  once, globally, not per test.
- Know the free-tier ceilings and the exact signal to upgrade (a CPU-limit error code). Tell the
  client before anything costs money. List what your account role cannot buy.

## 5. Testing and debugging code

- **Layers:** pure logic in its own folder with unit tests (node environment; no jsdom unless
  testing the DOM) · DB integration tests that skip without `DATABASE_URL` (CI runs without; local
  runs against staging) · browser e2e, locally · an opt-in live LLM eval.
- **Passing at every layer can still be wrong on screen.** A user's screenshots found four defects
  no test could, because each was correct at the layer the tests observed (card order in the
  stream was right; in the rendered message it was not). Drive the real thing and look at it.
- **An assertion must be able to fail.** "Spare width ≥ 0" never could; assert the real minimum.
  Break the code once to see a new test go red.
- **Write the check from the contract, independently of the implementation.** Two eval failures
  were bad assertions; "fixing" the app to pass them would have shipped regressions.
- Pin a bug that one layer cannot distinguish from correct behaviour with a deterministic test at
  the layer where it is visible.
- **Fixtures:** an obvious prefix (`zzz-`), fresh names every run (ids are not reused; append-only
  rows stay), removed in `finally`, never real records. **Never submit a real external form.**
- A mocked `fetch` returns a fresh `Response` per call: a body reads once.
- A test asserting a cache write fails on a warm cache. Whole-database operations cannot share a
  database with tests.
- Opt-in live tests rot silently: run them whenever the prompt, tools or model change.
- **`build` before every push:** typecheck does not bundle (a client import once pulled `pg` into
  the browser).
- Rate-limited sign-in: log in once in global setup and reuse the stored auth state. Save it per
  site: a cookie saved for `localhost` is never sent to staging.
- Test runners hide `console.log` from passing tests.

### Debugging
- **Slow is not broken.** When a remote database is slow, DB tests time out in a different set of
  files each run. Time one round trip, then rerun the failures serially with long timeouts
  (`--no-file-parallelism --testTimeout=90000`). Different failures each run means slowness; the
  same failure twice means a bug.
- **Read the server's logs before changing server code.** "That did not save" with nothing in the
  logs was the browser: a `fetch` that threw on a flaky connection. Every save that arrived had
  succeeded; the fix was one retry of the idempotent requests, not a server change.
- **Check the dev server you are testing is the one you just started** (section 10): a test that
  hit an old, crashed server read its 500s as a bug in the change.

## 6. Design, browser and UI testing

### Design system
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

### Before building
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

### Checking it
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

### CSS and HTML gotchas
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

### Playwright gotchas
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

## 7. LLM features

- **Separate tone from the safety floor.** "No hedging" removes boilerplate disclaimers, never the
  domain's own warnings. Carry the disclaimer in the interface (consent checkbox, footer, intro)
  so answers can drop it.
- **The model never generates critical facts** (doses, prices, URLs). Tools return flags or
  structured data, the app renders them from the database, the model narrates around them.
- **Guardrail the output per sentence:** hold each sentence and drop any with a forbidden shape
  (number with a unit, URL, hedge); allowlist what is legitimately on screen (product sizes trip a
  dose pattern). Streaming then retracting is worse than never sending. Keep a safety line and a
  hedge in different sentences, or the guardrail drops both.
- Emergencies get a fixed line from code, exempt from tone rules.
- Out of scope → decline and hand off to a human. No silent web fallback.
- Small corpus: inject whole approved documents, never chunks (a chunked dosing table is how you
  ship a 4× overdose). Deterministic resolver, no vector search.
- **Let the model see what it already showed** (a one-line replay note in history), or it repeats
  itself.
- Quote the bad answer in the prompt as the counter-example ("do not narrate the card on screen").
- Handle refusals; check the stop reason before reading the content.
- Prompt caching: keep the prefix byte-stable; verify with the cache-read token count.
- A live eval battery through the real engine (including the must-refuse cases), opt-in, rerun on
  every prompt or tool change.
- PDF text layers lie: render pages to images and let the model read them.
- Read generated summaries before they ship: six described the document ("this guide covers…")
  instead of its subject.
- Rate limit every model-backed endpoint per user.

## 8. Third-party services

- **Probe before designing.** A throwaway script against the real service, results recorded with
  the date. Measured that way: upload links cut off a transfer still running at expiry;
  thumbnails 404 for 20 to 40 s after "ready"; a resume re-sends the piece in flight; a CRM's
  search lags 16 to 27 s after a change.
- Read from the authoritative record, not a lagging search index.
- **Verify success by content, not status:** one service answered 200 with an empty body on
  failure; require `{"ok":true}`.
- Webhooks: if the sender cannot set headers, the secret goes in the body; keep a periodic
  re-check behind the webhook in case one is missed.
- **A webhook reaches only the environment it points at.** To test another, send it the sender's
  payload yourself (the secret read from the env file) rather than waiting for a cache to run out.
- Environments sharing one outside account: tag every resource with its environment and delete
  only your own tag.
- Click a link before calling it a placeholder. Check the live site before telling a client
  "you don't sell X".
- Large uploads go browser → provider directly (resumable), never through your server.

## 9. Clients

- **Ask for everything the client must do in one message**, including purchases your role cannot
  make (missing a domain purchase cost a day).
- Never ask an outside client for big changes to their systems (moving their DNS: no; one CNAME:
  fine).
- Reply to **every** open point, and always include the link.
- Options as **Pros / Pricing / Estimated cost / Caveats**, with a recommendation. Numbered
  questions so they can reply "1, 2, 3"; three questions, not twelve. Domain questions to the
  domain owner, account questions to the ops contact.
- State assumptions and invite correction. Keep architecture high-level.
- Plain, warm, phone-length. No em or en dashes.

## 10. Dev machine (Windows) and Git

- Quote paths with spaces. `git config --global core.longpaths true` (a clone silently missed
  333 files).
- PowerShell 5.1 has no `&&`; Git Bash rewrites `/paths` (`MSYS_NO_PATHCONV=1`), including
  `cmd /c` (into `cmd C:/`) and URL paths passed as arguments (`/chat` became
  `C:/Program Files/Git/chat`). One shell per command.
- Heredocs and shell quoting have corrupted files: write edits with an editor tool or a script file.
- **A replace that changes nothing says nothing** (`node -e`, a Python heredoc): count the
  matches, or diff afterwards.
- Some working-copy files are CRLF although git stores LF (`git ls-files --eol` shows
  `i/lf w/crlf`): an exact-text replace then finds nothing. Normalise line endings before matching.
- Python `write_text` writes CRLF on Windows: check `git ls-files --eol`. Set
  `PYTHONIOENCODING=utf-8`; CSVs from Excel need `utf-8-sig`.
- `dotenv/config` reads `.env` only, not `.env.local`.
- Formatted times put a narrow no-break space (U+202F) before AM/PM; match it in tests (Android's
  uiautomator reads it too: `8:00.PM`).
- **A stopped background dev server can keep its port.** Its node process stays listening; a new
  one starts on the next port, then exits, and a build run under the old one leaves it serving
  stale output. Check the port before every start and after every stop
  (`Get-NetTCPConnection -LocalPort 3000`); never build while a dev server runs.
- Connectivity drops intermittently: re-test a blocker before planning around it.

### Git and GitHub accounts
- **The push account and the commit author are separate settings.** The author comes from
  `user.name` / `user.email`; the push account from the credential helper.
- Git Credential Manager can hold several GitHub accounts
  (`git credential-manager github login --username <user> --device`). Bind a repo to one with
  `git config credential.https://github.com.username <user>` (no `--global`). "Repository not
  found" on a push usually means the wrong account; check with `git ls-remote origin HEAD`.
- Set the author per repo (`git config user.email …`, no `--global`), or per folder of repos in
  the global config:
  ```ini
  [includeIf "gitdir/i:C:/dev/work/"]
  	path = ~/.gitconfig-work
  ```
  GitHub's no-reply address (`<id>+<user>@users.noreply.github.com`) links commits to an account
  without exposing an email.
- With several accounts, don't run `gh auth setup-git`: it hands git only gh's active account and
  overrides the per-repo binding. Use `gh auth switch` for `gh` itself.

## 11. Stack notes

### Next.js 16 and React 19
- Read `node_modules/next/dist/docs/` first, the APIs differ from training data.
- A `"use client"` module exports components only. Data exported from one reads as nothing from
  server code, silently (a search never matched for weeks): shared data goes in a plain module.
- Elements a server page hands a client component need keys: arrays of elements, and an element
  passed as a prop once the props grow.
- React 19 resets a form after its action: echo values back on a refusal. `error.tsx` does not
  catch its sibling layout; `global-error` gets no global styles; Next 16 passes `retry`, not
  `reset`; `notFound()` returns 200 under streaming.
- Stale `.next/types` breaks typecheck (delete it); CI needs `next typegen` before `tsc`. Typed
  routes reject links to folders that do not exist yet.
- React's purity lint rejects `Date.now()` in a component body: compute it in a plain function.
- A module importing `next/navigation` cannot run in a script or a custom worker entry (section 3).
  Scripts importing `server-only`: `tsx --conditions=react-server`; if the module also imports
  `next/navigation`, alias `server-only` to its `empty.js` through a `node:module` `registerHooks`
  file instead, as the test config does.
- ESLint flat config ignores `.gitignore`: put build output (`.open-next/**`) in `globalIgnores`.

### Tailwind v4 and the Vercel AI SDK
- Tailwind: a bare `border` is `currentColor`; give it a colour.
- AI SDK: a part opens at `text-start`, so open text blocks lazily; keep data parts in history or
  cards duplicate.

### Cloudflare Workers and OpenNext
- The build bakes `.env*` into the bundle. Wrangler keeps a deployed setting when its key is
  absent (`crons: []` to remove one); `env.*` blocks do not inherit bindings or triggers.
- Explicit `account_id` per environment: with two accounts visible wrangler will not guess, and
  the file beats `CLOUDFLARE_ACCOUNT_ID`. Route by `zone_id`, not `zone_name`.
- `wrangler secret` without `--env production` changes the default environment. `wrangler secret
  bulk` takes JSON on stdin; `--env ""` names the top-level one. From a Node script on Windows run
  `node node_modules/wrangler/bin/wrangler.js`, not `npx` with `shell: true`.
- `wrangler deployments list | head -1` is the oldest, not the newest.
- Smart placement sent API calls from regions that got 403s: use a region hint.
- **A large response body through a Next route costs CPU per byte** (about 15 ms per MB; OpenNext
  feeds it through JavaScript in chunks). Return pass-through bodies from the worker entry ahead
  of OpenNext: the same 605 MB took 19 ms.
- Workers Free: error 1102 means time for Paid. Measured Nov 2026, requests of 150 to 840 ms of
  CPU finished and the cut-off came at about 2 s; design for the documented 10 ms, but tens of ms
  is not an outage.
- A custom hostname can keep a stale error after its cause is fixed: PATCH it with the same SSL
  settings to re-trigger.

### Cloudflare Stream
- `thumbnail.jpg?time=1s` answers at once; the default thumbnail 404s for 20 to 40 s.
- `allowedOrigins` only binds browsers; signed tokens are what keep a video private. Set
  `allowedorigins` with `POST /stream/{uid}` (works while `pendingupload`).
- An upload link's expiry covers the whole upload (6 h is accepted). A resumed upload re-sends
  the 50 MB piece in flight: test resume with a file larger than two pieces.
- Copy from a link asks `HEAD`, then ranges, and resumes a cut-off request, so a flaky source
  slows a copy rather than failing it.

### Neon, Hyperdrive, Drizzle
- Neon's free plan keeps 6 hours of point-in-time history: take a `pg_dump -Fc` and a branch
  before anything destructive. Use branches for staging; cap staging's compute.
- Hyperdrive caching is set on the config, not the binding, and is on by default (60 s).
  `wrangler hyperdrive update --origin-host` also needs `--origin-port`.
- drizzle-kit: read every generated SQL file (`ADD COLUMN NOT NULL` with no default); renames need
  an interactive terminal; never `push`.

### Node scripts (tsx)
- A scratch script outside the repo that imports repo code: name it `.mts` (top-level `await`),
  import repo files by relative path, and load packages with `createRequire("<repo>/package.json")`,
  since bare names resolve from the script's own folder.

### Expo and React Native
- **Reaching the dev server:** one Wi-Fi name can be several networks; compare the laptop's and
  phone's IP addresses first. Fix with the laptop's hotspot and `REACT_NATIVE_PACKAGER_HOSTNAME`,
  or USB with `adb reverse tcp:8081 tcp:8081`. `expo start --localhost` listens on `[::1]` only
  and `adb reverse` uses IPv4: set `REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1` instead. `CI=1`
  stops Metro watching files; another Metro may hold 8081.
- **Native packages:** every device needs a new development build once one is added; record which
  devices have which build. An Expo module throws as it is imported when the build lacks its
  native half, taking down every older build at start: import new native modules where they are
  used (`await import(…)`).
- **SDK upgrades with npm:** delete `node_modules` and the lockfile, `npm install`, then
  `npx expo install --fix`, and pin.
- **Emulator:** a snapshot boot can come up broken (`adb emu kill`, restart with
  `-no-snapshot-load`). With the laptop's keyboard attached there is no on-screen keyboard, which
  hides keyboard bugs: `adb shell settings put secure show_ime_with_hard_keyboard 1` before
  testing any text field. Google Play images have no `adb root`; set the time zone in Settings.
  Two launch links in a row crash the dev client: force-stop it, send one.
- **Keyboard:** edge to edge, Android no longer resizes the window. `KeyboardAvoidingView` with
  `behavior="padding"` on both platforms, and below a native header `keyboardVerticalOffset` =
  the view's top on screen (`measureInWindow`). A `Modal` is its own window and needs its own.
- Local Android builds on Windows fail on path length in the C++ step (`subst` does not help):
  build on EAS, or clone to a short path.
- React Compiler lint rejects `useRef(new Animated.Value(0)).current`: use
  `useState(() => new Animated.Value(0))`, and gestures from `onTouchStart` / `onTouchEnd` rather
  than a `PanResponder` made in render.
- `<Link asChild>` around a `Pressable` with a style function drew unstyled (SDK 58): a
  `Pressable` calling `router.push` keeps its style.
- `borderRadius: size / 2` inline came out square on Android (RN 0.88); a StyleSheet
  `borderRadius: 9999` with `overflow: "hidden"` drew the circle.
- React Query pauses queries, not only mutations, while `onlineManager` says offline: every load
  made offline sat pending with no error. Queries: `networkMode: "always"` with
  `refetchOnReconnect: true`; mutations keep the default.

## 12. Day-one checklist for a new project

- [ ] `CLAUDE.md`: the defining requirement, non-negotiables, environments, commands, working agreement
- [ ] `docs/`: ARCHITECTURE, OPERATIONS, LESSONS, OPEN-WORK, client asks, `runbooks/`
- [ ] Git author and push account set for the repo (or its folder) before the first commit
- [ ] Separate staging and production data; `.env.local` → staging
- [ ] CI: typecheck, lint, unit tests, build, data validation; staging on push; production manual, main only
- [ ] Bundle-secrets check and required-secrets check in CI; no local deploys
- [ ] Config fails closed; no "unset means off" switches
- [ ] Test layers wired: unit, DB (skips without a DB), e2e with stored auth, `zzz-` fixtures
- [ ] `DESIGN.md` with the type scale, radii, shadows, spacing and components before the second screen
- [ ] A screenshot script for the width matrix, with the edge-overflow check
- [ ] Backups, and a restore path you know, before the first destructive operation
- [ ] Every outside service probed before it is designed around
- [ ] Mobile: how development builds reach each device, and a record of which device has which
