---
name: engineering-rules
description: "Engineering rules for any stack: decision tiers, honest records and rule documents, robustness, environments and releases, testing and debugging, outside services, Windows and Git, a day-one checklist. Use when starting a project, planning, or touching CI, tests, deploys or data."
---

# Engineering rules

Learnt building and running a client's production web app, admin panel and Expo mobile app (Sep
to Nov 2026): Next.js 16 on Cloudflare Workers, Postgres on Neon, the Claude API, live for paying
customers. Every rule is here because skipping it cost something; the reason follows the rule.
Every section applies to any project; the stack notes live in the stack packs, and section 8 is
the day-one checklist.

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
  - `docs/design/DESIGN.md`: the design system (the `ui-design` skill).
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
- **Check the dev server you are testing is the one you just started** (section 7): a test that
  hit an old, crashed server read its 500s as a bug in the change.

## 6. Third-party services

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

## 7. Dev machine (Windows) and Git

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

## 8. Day-one checklist for a new project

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
