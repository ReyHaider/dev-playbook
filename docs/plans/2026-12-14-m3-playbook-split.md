# M3: The playbook split

> **For agentic workers:** execute with superpowers:executing-plans, inline ("Native"), per design
> D11. Build session 1 on Sonnet 5.5 at medium effort: Tasks 1 to 4. Build session 2 on Opus 5.5
> at medium: Tasks 5 to 7 (Task 5 generalises lessons, which needs judgment). Then a fresh review
> session (Opus 5.5, high) on the whole branch. Steps use checkbox (`- [ ]`) syntax.

**Goal:** move every rule of `~/.claude/skills/app-build-playbook` into the plugin's own skills
(engineering rules, UI, LLM features, clients, and stack packs), prove by test that nothing was
lost, add `stack-python`, and retire the old skill.

**Architecture:** each new skill is one `skills/<name>/SKILL.md` whose description says when it
loads. A frozen copy of the old playbook lives in `docs/archive/`, its hash pinned by a test. The
test maps each section of the old playbook to the skill that must hold it, and requires every
line to be found there verbatim or accounted for (cut or reworded, with the reason) in
`docs/archive/playbook-split.json`. Content moves verbatim; rewording is a separate commit
(design §5.2).

**Tech stack:** Markdown skills; Node 24 `node:test` for the checks, standard library only.

**Spec:** [design §5.2](../specs/2026-11-24-dev-process-design.md#52-layers-1-and-2-splitting-the-playbook),
with §5.1 (layout), §5.6 step 5 and §5.7 ("every line of the old playbook is accounted for").

**Scope:** the split, `stack-python`, the split check, pointing `dev-process` at the new skills,
and retiring the old skill. Not in scope: the rest of the front-end layer (M4 adds DESIGN.md and
theme templates to `ui-design`, the vendored skills and the design reviewer), and a CI recipe or
R1/R2 script for `stack-python` (decision 2).

## Global constraints

- Node 24 or later, standard library only; no npm dependencies.
- Each `SKILL.md` at most 300 lines; description plus `when_to_use` at most 1,536 characters
  (`tests/skills.test.mjs`).
- The plugin's always-on context stays under about 1,000 tokens (`claude plugin details`).
- Content moves verbatim; any rewording is a separate commit, and every reworded or cut line gets
  an entry with its reason.
- Each task is a `test(<scope>): ...` commit holding only test files, then `feat`, `fix` or
  `docs` commits, in the same turn: this repo's stop check blocks a turn that ends on a fresh test
  commit (CLAUDE.md).
- Stage files by explicit path, chain `git add … && git commit`, LF line endings, no AI
  attribution, and never push or open a pull request without asking Ajlal.

## Review focus

1. **A split check that checks nothing:** a parser that misreads headings would pass every
   section vacuously. Pinned by Task 1 (the parser finds exactly the preamble and 12 sections;
   each mapped section has lines) and Task 6 (every section mapped, and the checked lines total
   502).
2. **Line endings:** a CRLF checkout on Windows must not change the archive's hash or the line
   match. Pinned in Task 1 (the hash of a CRLF string equals that of its LF form).
3. **A note in the wrong skill:** Expo notes in the web pack would load in every web project.
   The check matches each section against its own target skill, not any skill (Tasks 1 and 4).
4. **Raw invisible characters:** an editing tool wrote `\u2028` and `\ufeff` into files as the
   raw characters in Ticket Router Evals; `stack-python` quotes exactly those escapes. Pinned in
   Task 5.
5. **Always-on creep:** seven new descriptions on every request. Pinned by a character budget in
   Task 2 and checked with `claude plugin details` in Task 7.

## Preconditions (verified)

| Precondition | Command | Result (2026-12-14) |
|---|---|---|
| On a fresh branch from an up-to-date, clean `main` | `git status -sb` | `## main...origin/main`, clean; then `feat/m3-playbook-split` created |
| Tests pass | `npm test` | 308 pass, 0 fail |
| Usage report tests pass | `python -m unittest discover -s tests/tools` | 10 tests, OK |
| The playbook to retire exists | `wc -l ~/.claude/skills/app-build-playbook/SKILL.md` | 550 lines, LF, no raw invisible characters |
| Its hash, line endings normalised to LF | `tr -d '\r' < ~/.claude/skills/app-build-playbook/SKILL.md \| sha256sum` | `a2cb1fb55b505cc6521f9815fdeb947852b7987c0914683fec20aa9c97234602` |
| Its sections | `grep -n '^##' ~/.claude/skills/app-build-playbook/SKILL.md` | 12 `##` sections, 19 `###` subsections |
| Its lines to account for | a scratch Node script: non-blank lines other than `---` | 502, all distinct |
| Cross-references that the split breaks | `grep -n 'section [0-9]' …/SKILL.md` | lines 11, 59, 223, 451 |
| Publishing the playbook in this public repo is acceptable | design D12 | confirmed 2026-11-24 |
| Ticket Router Evals' lessons are readable | `wc -l C:/dev/work/Ticket-Router-Evals/docs/engineering/LESSONS.md` | 26 lines, 20 entries, 2026-11-17 to 2026-11-19 |
| Other references to the old skill | `grep -rl app-build-playbook C:/dev --include=*.md` | only Ticket Router Evals (CLAUDE.md line 49, and its M2 plan) |

## Environment facts

| Fact | Command | Result |
|---|---|---|
| Node, Python | `node --version`, `python --version` | v24.14.0, 3.14.3 |
| Claude Code | `claude --version` | 2.1.332 |
| Commit identity here | `git config user.name` | ReyHaider (the personal identity) |
| Always-on cost today | `claude plugin details dev-playbook` | about 222 tokens: dev-process about 140, conflict-reviewer about 90 |
| Description characters today | scratch Node script over the front matter | dev-process 404 (231 + 173 `when_to_use`), conflict-reviewer 247: 651 characters for 222 tokens, about 2.9 a token |
| The plugin loads in place | README, "Install" | edits apply at the next session or `/reload-plugins`, with no version bump |

## Decisions

| # | Decision | Choice | Alternatives | Why | Sticky |
|---|---|---|---|---|---|
| 1 | Order | M3 now, before any pilot | wait for a pilot (D10) | Ajlal, 2026-12-14 ("start M3"); the pilot project was dropped | yes |
| 2 | `stack-python` | the Python lessons of Ticket Router Evals plus research §8's Python versions, dated; the CI recipe and R1/R2 script wait for the next Python project that builds them | leave it out; a CI recipe drafted but never run | Ajlal, 2026-12-14 | yes |
| 3 | Ticket Router Evals' reference to the old skill | left as is; an OPEN-WORK line says to point it at `engineering-rules` if that project resumes | a commit in that repo | Ajlal, 2026-12-14: the project is dormant | yes |
| 4 | The split check | stays in `npm test` after M3; a later edit to an original line adds an entry with its reason | M3 only | Ajlal, 2026-12-14: new rules cost nothing, and edits to the original rules leave a record | yes |
| 5 | Retiring the old skill | delete `~/.claude/skills/app-build-playbook` after the pull request merges, with Ajlal's go at that time | before merging; keep it | destructive and outside the repo; the archive holds the exact text | yes |
| 6 | The frozen copy | `docs/archive/app-build-playbook.md`, the old file as is (LF), its hash pinned in the test | read the live file | CI cannot see the live file, and it is gone once retired; the pin makes an edit to the archive a visible test change | no |
| 7 | Where the map and the record live | the section-to-skill map in the test; cut and reworded lines in `docs/archive/playbook-split.json` | both in the JSON | a test commit touches only test files (R1), so the expectation grows in test commits and the record in code commits | no |
| 8 | Matching | whole lines, trimmed, against every `.md` file under the section's target skill; a heading matches ignoring its level and a leading `N. ` | substring search; any skill | substrings match fragments; any skill would let a note land in the wrong pack | no |
| 9 | `ui-design` now | holds §6 verbatim; M4 adds the rest of §5.8 | wait for M4 | the old skill cannot retire while §6 has no home | no |
| 10 | Research §8 versions | Python table to `stack-python`; the TypeScript, web and Workers rows plus the npm paragraph to `stack-web-cloudflare`; the Maestro row to `stack-expo`; each under "Versions checked on 2026-11-24" | leave them in research | design §5.2: "with the date they were checked" | no |
| 11 | Ticket Router Evals' wrangler lessons | the three general ones (wrangler reads `.env`, `npx` hangs and buffered pipes, `compatibility_date` in UTC) go to `stack-web-cloudflare` | leave them in that repo | otherwise they stay only in a dormant repo | no |
| 12 | Skill shape | one `SKILL.md` each; `engineering-rules` is about 285 lines | an index plus reference files | every section applies to any project; split it when it nears 300 | no |
| 13 | Always-on budget | a test: descriptions plus `when_to_use` of all skills and agents total at most 2,800 characters (about 1,000 tokens at 2.9 a token); planned total 1,861 | none | the design's budget, checked on every change rather than once | no |
| 14 | Commit types | `feat(skills)` for moves and new content, `fix(skills)` for cross-references the move broke, `docs` for `docs/` | one type | the log shows which commits only move text | no |

## File structure

```
docs/archive/README.md                 what the archive holds and why it must not change
docs/archive/app-build-playbook.md     the retired skill, as it was
docs/archive/playbook-split.json       cut and reworded lines, each with its reason
skills/engineering-rules/SKILL.md      playbook preamble, §1 (without the plan format), §2, §3, §4, §5, §8, §10, §12
skills/ui-design/SKILL.md              §6
skills/stack-web-cloudflare/SKILL.md   §11 except Expo, plus versions and wrangler lessons
skills/stack-expo/SKILL.md             §11 "Expo and React Native", plus the Maestro row
skills/stack-python/SKILL.md           new: Ticket Router Evals' Python lessons and research §8 versions
skills/llm-features/SKILL.md           §7
skills/client-work/SKILL.md            §9
skills/dev-process/references/plan-template.md   gains §1's review and hand-off steps
tests/playbook-split.test.mjs          the split check
tests/skills.test.mjs                  new skills, budget, wording, invisible characters
```

### Descriptions (exact copy)

| Skill | `description` |
|---|---|
| engineering-rules | Engineering rules for any stack: decision tiers, honest records and rule documents, robustness, environments and releases, testing and debugging, outside services, Windows and Git, a day-one checklist. Use when starting a project, planning, or touching CI, tests, deploys or data. |
| ui-design | Interface rules for web and mobile screens: a design system, every state, the width matrix, measured overflow, CSS and Playwright gotchas. Use when designing, building or reviewing UI. |
| stack-web-cloudflare | Notes for Next.js, React, Tailwind, the AI SDK, Cloudflare Workers and Stream, Neon, Drizzle and tsx, with checked tool versions. Use only in projects on that stack. |
| stack-expo | Notes for Expo and React Native: the dev server, development builds, SDK upgrades, the emulator, the keyboard. Use only in Expo projects. |
| stack-python | Notes for Python with uv, Ruff, mypy and pytest on Windows and Linux CI, with checked tool versions. Use only in Python projects. |
| llm-features | Rules for features built on a language model: the safety floor, facts from code, output guardrails, prompts, caching, live evals. Use when adding or changing an LLM feature. |
| client-work | How to work with clients: every ask in one message, options with a recommendation, a reply to every point, tone. Use when writing to a client. |

## Tasks

How to move text: copy line ranges out of the archive with a script (`sed -n '16,47p'`), never
by retyping, then change only heading levels and numbers. Build accounting entries with
`JSON.stringify` from the archive's own lines, so quotes and backslashes survive.

### Task 1: Archive the playbook and add the split check

**Files:** create `docs/archive/README.md`, `docs/archive/app-build-playbook.md`,
`docs/archive/playbook-split.json`; test `tests/playbook-split.test.mjs`.

**Interfaces (produces, inside the test file):**
- `const SECTIONS = {}`: section key → skill folder name. Later tasks add keys.
- `normalise(text: string): string`: CRLF to LF.
- `sections(text: string): Array<{ key: string, parent: string, lines: string[] }>`: lines before
  the first `## ` heading have key and parent `(preamble)`; a `## 3. Design for robustness`
  heading starts key `3. Design for robustness`; a `### Data` inside it starts key
  `3. Design for robustness > Data` with that parent. A heading line belongs to the section it
  starts.
- `targetOf(section) = SECTIONS[section.key] ?? SECTIONS[section.parent]`.
- `checked(lines)`: drops lines that are blank or `---` after trimming.
- A line is found in a skill when its trimmed text equals a trimmed line of any `.md` file under
  `skills/<target>/`, or, for a heading, when its text without `#`s and a leading `\d+\.\s` equals
  such a heading's.
- Accounting entry: `{ "line": string, "fate": "cut" | "reworded", "reason": string, "where"?: string }`;
  `where`, required for `reworded`, is a repo path.

- [x] **Step 1: Write the tests** in `tests/playbook-split.test.mjs`:
  - `the archive is the retired app-build-playbook`: the SHA-256 of `normalise(archive)` is
    `a2cb1fb55b505cc6521f9815fdeb947852b7987c0914683fec20aa9c97234602`.
  - `normalise makes CRLF and LF hash the same`: hashes of `"a\r\nb\r\n"` and `"a\nb\n"` are equal.
  - `the archive parses into the preamble and 12 sections`: the distinct parents are, in order,
    `(preamble)`, `1. How to work`, `2. Keep the records honest`, `3. Design for robustness`,
    `4. Environments, releases, secrets`, `5. Testing and debugging code`,
    `6. Design, browser and UI testing`, `7. LLM features`, `8. Third-party services`,
    `9. Clients`, `10. Dev machine (Windows) and Git`, `11. Stack notes`,
    `12. Day-one checklist for a new project`.
  - `every accounting entry is a line of the archive with a fate and a reason`: each entry's
    `line` equals a trimmed archive line; `fate` is `cut` or `reworded`; `reason` is non-empty; a
    `reworded` entry's `where` exists.
  - `each mapped skill exists`: `skills/<target>/SKILL.md` exists for every value of `SECTIONS`.
  - `every line of a mapped section is in its skill or accounted for`: for each section with a
    target, `checked(lines)` is non-empty, and the list of its lines neither found nor in the
    accounting deep-equals `[]` (the message lists them).
  - `no accounting entry is stale`: no entry whose line is found in its section's target skill
    (the archive's 502 lines are all distinct, so each belongs to one section).

  Run `npm test`. Expect FAIL (the archive is missing). Commit:
  `test(skills): pin the archived playbook and the split check`.
- [x] **Step 2: Add the archive.** Copy `~/.claude/skills/app-build-playbook/SKILL.md` to
  `docs/archive/app-build-playbook.md` unchanged. Write `docs/archive/playbook-split.json` as
  `[]`. Write `docs/archive/README.md` (a few lines): the file is the retired
  `app-build-playbook` skill as of 2026-11-20, kept so `tests/playbook-split.test.mjs` can prove
  the split lost nothing; it is never edited (its hash is pinned); `playbook-split.json` records
  each line that was cut or reworded, and why.
- [x] **Step 3: Run `npm test`.** Expect PASS. Commit:
  `docs(archive): keep the retired playbook for the split check`.

### Task 2: engineering-rules

**Files:** create `skills/engineering-rules/SKILL.md`; modify
`skills/dev-process/references/plan-template.md`, `docs/archive/playbook-split.json`; test
`tests/playbook-split.test.mjs`, `tests/skills.test.mjs`.

- [x] **Step 1: Write the tests.**
  - In `SECTIONS`, map to `engineering-rules`: `(preamble)`, `1. How to work`,
    `2. Keep the records honest`, `3. Design for robustness`,
    `4. Environments, releases, secrets`, `5. Testing and debugging code`,
    `8. Third-party services`, `10. Dev machine (Windows) and Git`,
    `12. Day-one checklist for a new project`.
  - In `tests/skills.test.mjs`: `the engineering-rules skill exists`;
    `every skill's description says when it loads`: each description matches
    `/\bUse (only )?(when|in)\b/`; `descriptions fit the always-on budget`: the descriptions plus
    `when_to_use` of every skill and agent total at most 2,800 characters (the message gives the
    total).

  Run `npm test`. Expect FAIL. Commit: `test(skills): pin the engineering-rules split`.
- [x] **Step 2: Move the text.** Create `skills/engineering-rules/SKILL.md`: front matter
  `name: engineering-rules` and the description above; title `# Engineering rules`; archive
  lines 8 to 12 as the intro and line 14's `---`; then §1 (without lines 30 to 35), §2, §3, §4,
  §5, §8, §10 and §12 in that order, renumbered 1 to 8. Add accounting entries (`cut`,
  with the reason) for the front matter lines and `# App build playbook` (each skill has its own
  front matter and title), and `reworded` entries for lines 30 to 35 with `where`
  `skills/dev-process/references/plan-template.md` (the plan format's home is dev-process,
  design §5.2). Run `npm test`. Expect PASS. Commit:
  `feat(skills): move the playbook's general rules into engineering-rules`.
- [x] **Step 3: Give the plan template what it lacked.** Lines 30 to 35 hold two steps the
  template does not: get the decisions and steps reviewed and take the pushback before executing;
  when the work ships, move its gotchas to LESSONS and its finished items out of OPEN-WORK. Add
  both to `plan-template.md`, and "never just run X" to its rule that every step ends in a
  verification. Run `npm test`. Expect PASS. Commit:
  `feat(skills): add the playbook's review and hand-off steps to the plan template`.
- [x] **Step 4: Fix the cross-references the move broke.** Intro lines 11 and 12 (the old section
  ranges), line 59 (`(section 6)` → the `ui-design` skill) and line 223 (`(section 10)` →
  section 7). Add a `reworded` entry for each, `where` this skill. Run `npm test` and
  `wc -l skills/engineering-rules/SKILL.md`. Expect PASS and at most 300. Commit:
  `fix(skills): point engineering-rules' cross-references at their new homes`.

### Task 3: ui-design

**Files:** create `skills/ui-design/SKILL.md`; test `tests/playbook-split.test.mjs`,
`tests/skills.test.mjs`.

- [x] **Step 1: Write the tests.** Map `6. Design, browser and UI testing` to `ui-design`; add
  `the ui-design skill exists`. Run `npm test`. Expect FAIL. Commit:
  `test(skills): pin the ui-design split`.
- [x] **Step 2: Move §6** (archive lines 226 to 335) under front matter with the description
  above and the title `# UI design`, its `###` headings becoming `##`. Account for the `## 6.`
  heading if it is not kept as a heading. Run `npm test`. Expect PASS. Commit:
  `feat(skills): move the playbook's UI rules into ui-design`.

### Task 4: stack-web-cloudflare and stack-expo

**Files:** create `skills/stack-web-cloudflare/SKILL.md`, `skills/stack-expo/SKILL.md`; modify
`docs/archive/playbook-split.json`; test `tests/playbook-split.test.mjs`, `tests/skills.test.mjs`.

- [x] **Step 1: Write the tests.** Map `11. Stack notes` to `stack-web-cloudflare` and
  `11. Stack notes > Expo and React Native` to `stack-expo`. Add `the stack-web-cloudflare and
  stack-expo skills exist`, and `stack packs say when their versions were checked`: each listed
  pack (`stack-web-cloudflare`, `stack-expo`) matches `/Versions checked on \d{4}-\d{2}-\d{2}/`.
  Run `npm test`. Expect FAIL. Commit: `test(skills): pin the web and Expo stack packs`.
- [x] **Step 2: Move §11:** lines 439 to 502 to `stack-web-cloudflare` (title
  `# Web stack: Next.js on Cloudflare`), lines 503 to 534 to `stack-expo` (title
  `# Expo stack`), `###` headings becoming `##`; account for the `## 11. Stack notes` heading
  (`cut`: each pack is its own skill). Run `npm test`. Expect FAIL only on the versions test.
  Commit: `feat(skills): move the playbook's stack notes into two stack packs`.
- [x] **Step 3: Add the versions** (decision 10) from
  [research §8](../research/2026-11-24-process-research.md#8-toolchains-versions-as-of-2026-11-24)
  under `## Versions checked on 2026-11-24`, with a link back to the research record. Run
  `npm test`. Expect PASS. Commit: `feat(skills): add checked tool versions to the web and Expo packs`.
- [x] **Step 4: Fix line 451's `(section 3)`** → `(engineering-rules, section 3)`, with a
  `reworded` entry. Run `npm test`. Expect PASS. Commit:
  `fix(skills): point the web pack's cross-reference at engineering-rules`.

### Task 5: stack-python, and the rest of Ticket Router Evals' lessons

**Files:** create `skills/stack-python/SKILL.md`; modify `skills/stack-web-cloudflare/SKILL.md`;
test `tests/skills.test.mjs`.

- [x] **Step 1: Write the tests.** Add `the stack-python skill exists`; add `stack-python` to the
  versions test's list; add `no skill holds a raw invisible character`: no `.md` file under
  `skills/` contains U+2028, U+2029, U+FEFF or U+200B. Write the test's pattern with `\u`
  escapes. Run `npm test`. Expect FAIL. Commit: `test(skills): pin the Python stack pack`.
- [x] **Step 2: Write `stack-python`:** front matter with the description above; title
  `# Python stack`; one line on where it comes from (Ticket Router Evals, 2026-11, and the research
  record); `## Versions checked on 2026-11-24` with research §8's Python table; then the lessons,
  rule first, then the reason with its incident, as in `engineering-rules`. Take these rows of
  that repo's `docs/engineering/LESSONS.md`: `splitlines` and JSONL; Pydantic's exported schema
  and `\S`; invisible characters written raw; imports inside a Python Worker's handler; Google's
  SDK with no timeout; printing Urdu on the Windows console; Ruff formatting Markdown; pytest
  putting the repo root first on `sys.path`; uv's PowerShell installer hanging; GitHub's Python
  `.gitignore` ignoring `/site`. Do not repeat the Python lines already in `engineering-rules`
  section 7; link to it. Run `npm test`. Expect PASS. Commit:
  `feat(skills): add the Python stack pack`.
- [x] **Step 3: Add the three wrangler lessons** (decision 11) to `stack-web-cloudflare`'s
  Workers section, each naming its source. Run `npm test`. Expect PASS. Commit:
  `feat(skills): add Ticket Router Evals' wrangler lessons to the web pack`.

### Task 6: llm-features and client-work

**Files:** create `skills/llm-features/SKILL.md`, `skills/client-work/SKILL.md`; test
`tests/playbook-split.test.mjs`, `tests/skills.test.mjs`.

- [x] **Step 1: Write the tests.** Map `7. LLM features` to `llm-features` and `9. Clients` to
  `client-work`; add `the llm-features and client-work skills exist`. With the map now complete,
  add to `tests/playbook-split.test.mjs`:
  - `every section of the archive is mapped`: every section's `targetOf` is defined.
  - `the split checks all 502 lines`: the checked lines over all sections total 502.

  Run `npm test`. Expect FAIL. Commit: `test(skills): pin the LLM and client skills`.
- [x] **Step 2: Move §7** (lines 337 to 362; title `# LLM features`) **and §9** (lines 383 to
  394; title `# Client work`), accounting for the two `##` headings if not kept. Run `npm test`.
  Expect PASS. Commit: `feat(skills): move the playbook's LLM and client rules into their skills`.

### Task 7: Point dev-process at the new skills, and close the split

**Files:** modify `skills/dev-process/SKILL.md`, `.claude-plugin/plugin.json`,
`.claude-plugin/marketplace.json`, `README.md`, `CLAUDE.md`, `docs/OPEN-WORK.md`,
`docs/specs/2026-11-24-dev-process-design.md`; test `tests/skills.test.mjs`.

- [x] **Step 1: Write the tests** in `tests/skills.test.mjs`:
  - `no skill or agent names app-build-playbook`.
  - `dev-process names each playbook skill`: `engineering-rules`, `ui-design`, `llm-features`,
    `client-work`, `stack-python`, `stack-web-cloudflare`, `stack-expo`.

  Run `npm test`. Expect FAIL (dev-process still names the old skill). Commit:
  `test(skills): pin that dev-process points at the split skills`.
- [x] **Step 2: Rewrite dev-process section 10** to this text:

  ```markdown
  ## 10. Engineering rules

  The engineering rules live in their own skills, each loaded when its description matches the
  work: `engineering-rules` (any stack), `ui-design`, `llm-features`, `client-work`, and the
  stack packs `stack-python`, `stack-web-cloudflare` and `stack-expo`. The plan format lives
  here, in section 9.
  ```

  Set the plugin's description, in both manifests, to "Ajlal's development process and
  engineering rules: session rules, test-first checks, hooks that enforce them, and rules per
  stack". Run `npm test`. Expect PASS. Commit:
  `feat(skills): point dev-process at the split skills`.
- [x] **Step 3: Check the plugin.** Run `claude plugin validate C:/dev/personal/dev-playbook`:
  expect no errors. Run `claude plugin details dev-playbook`: expect 8 skills and always-on under
  1,000 tokens; record the figure in the execution log.
- [x] **Step 4: Update the records.** README's "It holds" list and CLAUDE.md's first paragraph
  name the new skills. OPEN-WORK: M3's row goes; add that Ticket Router Evals' CLAUDE.md still
  names the old skill (point it at `engineering-rules` if that project resumes), and that
  `stack-python`'s CI recipe waits, with the R1/R2 script, for the next Python project. Design:
  in the header, M3 built on this plan; in §5.2, that `stack-python` came from Ticket Router
  Evals' lessons and research §8 because the setup it was to be extracted from was never built
  (decision 2), and that the split ran before any pilot (decision 1). Run `npm test` and
  `python -m unittest discover -s tests/tools`. Expect PASS for both. Commit:
  `docs: record the playbook split`.

### After the branch: review, pull request, retirement

- [x] **Review session** (fresh, Opus 5.5, high): one review of the whole branch against design
  §5.2 and this plan, "correctness only, skip style". Read `playbook-split.json` first: every cut
  and reworded line, and its reason. Check `stack-python` against Ticket Router Evals' lessons.
  Fixes go to a build session.
- [x] **Pull request,** after asking Ajlal: Why, What changes, How it was checked (the commands
  above and their results). Both CI checks must pass.
- [x] **Retire the old skill** (decision 5), after the merge:
  `tr -d '\r' < ~/.claude/skills/app-build-playbook/SKILL.md | sha256sum` must still print
  `a2cb1fb5…4602` (if not, the old skill changed after the archive: stop and carry the difference
  over first). With Ajlal's go, delete `~/.claude/skills/app-build-playbook`. In a new session,
  the skill list shows `engineering-rules` and not `app-build-playbook`. Log it below.

## Known pitfalls

- **Both skills load until retirement.** The old skill and the new ones overlap during the
  branch; harmless, and it ends at retirement.
- **Retyped text drifts.** A curly quote or a rewrapped line fails the check. Copy line ranges
  with a script; the test's message lists every line not found.
- **Accounting by hand breaks JSON escaping.** Lines hold backticks, quotes and `\`. Generate
  entries with `JSON.stringify` from the archive's lines.
- **A turn that ends on a test commit is blocked** in this repo. Land each task's code commits in
  the same turn.
- **`engineering-rules` is near the 300-line cap.** If it passes 300, stop and ask rather than
  trim content: moving a section to a reference file is a change of shape.
- **Git Bash rewrites `/c/...` paths inside scripts** passed to Node or Python: use relative paths
  or `C:/...`.
- **New skills appear only in a new session or after `/reload-plugins`;** check there, not in the
  session that wrote them.

## Rollback

Before merging: close the pull request; nothing outside the repo has changed. After merging:
revert the merge commit. After retirement: copy `docs/archive/app-build-playbook.md` back to
`~/.claude/skills/app-build-playbook/SKILL.md` (the same text; its hash is pinned).

## Execution log

| Date | Task | Evidence (command and result) | Notes |
|---|---|---|---|
| 2026-12-14 | plan | preconditions and facts above | written in a think session; decisions 1 to 4 by Ajlal |
| 2026-12-14 | 1 | `npm test`: 5 fail before the archive, then 315 pass | archive copied from the live skill with `tr -d '\r'`; `cmp` identical, hash as pinned |
| 2026-12-14 | 2 | `npm test`: 3 fail, then 322 pass; `wc -l skills/engineering-rules/SKILL.md`: 294 | descriptions containing `: ` are double-quoted in front matter (unquoted, it is invalid YAML) |
| 2026-12-14 | 3 | `npm test`: 3 fail, then 327 pass | `ui-design` 115 lines |
| 2026-12-14 | 4 | `npm test`: 4 fail, then 1 fail (versions only), then 337 pass; `python -m unittest discover -s tests/tools`: 10 OK | always-on descriptions total 1,417 characters |
| 2026-12-14 | 5 | `npm test`: 2 fail, then 343 pass | the invisible-character test passed at once (the skills were already clean); `stack-python` 69 lines |
| 2026-12-14 | 6 | `npm test`: 3 fail (the two new split tests passed at once: every section mapped, 502 lines), then 354 pass | `# LLM features` matches its `##` heading; `## 9. Clients` accounted for as cut |
| 2026-12-14 | 7 | `npm test`: 2 fail, then 356 pass; `python -m unittest discover -s tests/tools`: 10 OK; `claude plugin validate`: passed, 3 warnings (no marketplace description, CLAUDE.md at the root, no icon), no errors; `claude plugin details dev-playbook`: 8 skills, always-on about 729 tokens | |
| 2026-12-14 | review | `npm test`: 356 pass; `python -m unittest discover -s tests/tools`: 10 OK | fresh review (Opus 5.5, high): OPEN-WORK had dropped the retirement; two `stack-python` lessons overstated their source; the wrangler `.env` lesson did not fit a Next.js repo root; raw U+FEFF in the hooks (before M3, fixed separately). Characterisation tests without the `Test-First` trailer: 641718e's `no skill holds a raw invisible character`, and 3e8d6a8's `every section of the archive is mapped` and `the split checks all 502 lines`, passed at their own commits; each commit still failed through its other tests. Not rewritten; noted here and in the pull request |
| 2026-12-14 | PRs | [#6](https://github.com/ReyHaider/dev-playbook/pull/6) and [#7](https://github.com/ReyHaider/dev-playbook/pull/7): both CI checks pass on each; merged as da6a950 and 3b17242; `npm test` on `main` after both: 357 pass | #7 is the review's raw U+FEFF fix, on its own branch |
| 2026-12-14 | retire | `tr -d '\r' < ~/.claude/skills/app-build-playbook/SKILL.md \| sha256sum`: `a2cb1fb5…4602`, as pinned; `cmp` with the archive: identical; then `rm -r ~/.claude/skills/app-build-playbook`, with Ajlal's go | the folder held only `SKILL.md`. Not yet checked in a new session. The installed plugin's record points at a cache copy from 2026-11-24 (`dev-process` only, still naming the old skill), while this session read the skills from the repo |
| 2026-12-14 | retire | `claude plugin update dev-playbook@dev-playbook`: "read from its folder … nothing to update", so the cache copy was unused; deleted `~/.claude/plugins/cache/dev-playbook`; `claude plugin details dev-playbook`: 8 skills, always-on about 729 tokens; in a new session Ajlal saw `engineering-rules` in the skill list | the cache copy also held M1's build scratch files (26, in `.superpowers/sdd/`), deleted with it. M3 is closed |
