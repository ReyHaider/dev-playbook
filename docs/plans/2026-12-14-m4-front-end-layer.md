# M4: The front-end layer (plugin side)

> **For agentic workers:** execute with superpowers:executing-plans, inline ("Native"), per design
> D11. Build session 1 on Sonnet 5.5 at medium effort: Tasks 1 to 3 (copying, a script and its
> tests). Build session 2 on Opus 5.5 at medium: Tasks 4 to 7 (rules and an agent, which need
> judgment). Then a fresh review session (Opus 5.5, high) on the whole branch, correctness only.
> Steps use checkbox (`- [ ]`) syntax.

**Goal:** give the plugin the front-end layer's plugin-side parts: `ui-design` gains the token,
check and browser-check rules, the house style and the templates; three Vercel skills are
vendored, pinned and wrapped with house overrides; a design audit script ships as a tested
template; and a `design-reviewer` agent reviews UI branches.

**Architecture:** each vendored skill is a folder holding our `SKILL.md` around the upstream file,
copied unchanged as `guidelines.md`, with its commit and SHA-256 pinned by a test and listed in
`THIRD_PARTY_NOTICES.md`. The audit script is one standard-library `.mjs` file under
`skills/ui-design/templates/` that projects copy (a repo's checks must not depend on the plugin,
design §5.3d). Its pure functions are exported and tested here with `node --test`. Rules go into
`ui-design/SKILL.md`. The agent lives in `agents/design-reviewer.md`.

**Tech stack:** Markdown skills and agents; Node 24 `node:test`, standard library only.

**Spec:** [design §5.8](../specs/2026-11-24-dev-process-design.md#58-front-end-design-system-skills-and-browser-checks),
decisions D13 to D18, and §5.1 (layout).

**Scope:** what can be built and checked in this repo. Left for the first front-end project's own
plan (decision 1): the Playwright browser-check suite, the DTCG and Style Dictionary pipeline, the
generator of DESIGN.md's front matter, the ESLint jsx-a11y and promise rules, `toHaveScreenshot`
baselines, Lighthouse budgets, Maestro flows, and the trimmed `react-best-practices` (decision 3).

**Sources:** design §5.8 and research §9. Also the Dosing Chatbot App (a client project, read only):
its `docs/LESSONS.md`, `docs/design/DESIGN.md`, `docs/design/2026-10-19-ui-audit.md` and
`.claude/skills/`. That repo is client work, and this one is public, so nothing from it is copied
with names, brand values or client details (decision 6).

## Global constraints

- Node 24 or later, standard library only; no npm dependencies.
- Each `SKILL.md` at most 300 lines; each description says when it loads (`Use when` or
  `Use in`); descriptions plus `when_to_use` of all skills and agents total at most 2,800
  characters (`tests/skills.test.mjs`).
- The plugin's always-on context stays under about 1,000 tokens (`claude plugin details`).
- Vendored files are copied byte for byte (LF), never edited; house changes go in the wrapping
  `SKILL.md`'s overrides.
- `tests/playbook-split.test.mjs` stays green: an original `ui-design` line that is changed gets a
  `reworded` entry, with a `where`, in `docs/archive/playbook-split.json` (M3 decision 4).
- Each task is a `test(<scope>): ...` commit holding only test files, then `feat(...)` or
  `fix(...)` commits, in the same turn: this repo's stop check blocks a turn that ends on a fresh
  test commit (CLAUDE.md). Task 7 alone, which changes only records, is a single `docs:` commit
  (decision 16).
- Stage files by explicit path, chain `git add … && git commit`, LF line endings, no AI
  attribution, and never push or open a pull request without asking Ajlal.

## Review focus

1. **A vendored file edited by hand,** or a CRLF checkout changing its hash. Pinned by Task 1: the
   hash is taken over the LF-normalised text, and a CRLF copy of a file hashes the same.
2. **An audit that counts nothing,** for example on Windows, where paths come back with
   backslashes and a `uiDirs` entry written with `/` never matches. Pinned in Task 3 by a tree test
   whose file sits under `src/components/ui`, built with `path.join`.
3. **An audit that only ever tightens on paper:** `--write` must refuse while any count is above
   its budget, and must keep the config keys. Pinned in Task 3.
4. **Always-on creep:** four new descriptions on every request, in Python projects too. Pinned by
   the character budget and by the exact copy below; measured with `claude plugin details` in
   Task 7.
5. **An agent that can write:** `design-reviewer` needs Bash for the Playwright CLI, and an
   agent's `tools` cannot scope Bash to one command. Pinned in Task 6: no Edit, Write or
   NotebookEdit in its tools, and the instruction-only limit stated in its body and the README.

## Preconditions (verified)

| Precondition | Command | Result (2026-12-14) |
|---|---|---|
| On a fresh branch from an up-to-date, clean `main` | `git fetch; git status -sb` | `## main...origin/main`, clean; then `feat/m4-front-end-layer` created |
| Tests pass | `npm test` | 357 pass, 0 fail |
| M3 is merged (ui-design holds §6) | `git log --oneline -1 main` | `d5b07ef Merge pull request #9 from ReyHaider/docs/m3-close` |
| web-interface-guidelines is MIT with a LICENSE file | `gh api repos/vercel-labs/web-interface-guidelines --jq .license.spdx_id` | `MIT`; LICENSE reads "Copyright (c) 2025 Vercel Labs" |
| Its latest commit, unchanged since the Dosing app pinned it | `gh api repos/vercel-labs/web-interface-guidelines/commits?per_page=1` | `434b7f91364665f2f733b310ec54809bf8f37937`, 2026-10-05 |
| agent-skills has no LICENSE file; MIT per README and front matter | `gh api repos/vercel-labs/agent-skills --jq .license`; README `## License`; each SKILL.md `license: MIT` | `null`; "MIT"; `license: MIT` (decision 2) |
| agent-skills' latest commit, which touched both skills | `gh api "repos/vercel-labs/agent-skills/commits?path=skills/composition-patterns&per_page=1"` (and `react-native-skills`) | `18e8440f8e9eebe072fe1617bf19af957e942a97`, 2026-12-11, for both |
| The upstream files are LF, with no raw invisible characters | `gh api -H "Accept: application/vnd.github.raw" …`, then `grep -c $'\r'` and a scan for U+2028, U+2029, U+FEFF, U+200B | 0 CR; 0 invisible characters in all three |
| OneRedOak's design review is MIT | `gh api repos/OneRedOak/claude-code-workflows --jq .license.spdx_id` | `MIT`; commit `29a34c725313c7621f426f838ed31cf482473fb4`, file `design-review/design-review-agent.md` |

## Environment facts

| Fact | Command | Result |
|---|---|---|
| Node, Python, Claude Code | `node --version`, `python --version`, `claude --version` | v24.14.0, 3.14.3, 2.1.332 |
| Always-on cost today | `claude plugin details dev-playbook` | about 729 tokens (8 skills, 1 agent) |
| Description characters today | scratch Node script over the front matter | 1,861 of the 2,800 budget |
| Upstream SHA-256, over LF text | `sha256sum` on the raw files | `command.md` at 434b7f9: `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234` (191 lines); `skills/composition-patterns/REFERENCE.md` at 18e8440: `89e3ddd58fcf99a53a50e25dfd21b8cde1be5f10b7df6bacd3dfa6796932f516`; `skills/react-native-skills/REFERENCE.md` at 18e8440: `72996343b8260800fbeb9af63ddaed91f14b65dc547e0922f9f8e9bd72076cbf`, the same bytes as the Dosing app's pin at `485beb8` |
| Rules in the guidelines that house style overrides | `grep -n` on `command.md` | line 45 "Submit button stays enabled until request starts"; line 100 "Destructive actions need confirmation modal or undo window"; line 145 "Title Case for headings/buttons" |
| Subagent front matter | sub-agents and plugins-reference docs, read 2026-12-14 | `tools` takes bare names (no `Bash(...)` scoping; `disallowedTools` removes a whole tool); `skills` preloads named skills; `${CLAUDE_PLUGIN_ROOT}` is substituted in an agent's Markdown body, not in the Bash tool's environment |
| The split check's reach | `tests/playbook-split.test.mjs` | an original line counts as found if it is in any `.md` under the target skill, templates included |

## Decisions

| # | Decision | Choice | Alternatives | Why | Sticky |
|---|---|---|---|---|---|
| 1 | Scope | the plugin side now; the project side waits for the first front-end project's plan | all of §5.8 now, with untested Playwright and Style Dictionary templates; ui-design and vendored skills only | Ajlal, 2026-12-14. No front-end project is waiting, and this repo cannot install Playwright | yes |
| 2 | agent-skills licence | copy, stating in THIRD_PARTY_NOTICES exactly what grants it (the README's "License: MIT" and the skill's `license: MIT`; no LICENSE file, so no copyright line is given) | ask Vercel first; write our own rules | Ajlal, 2026-12-14; the Dosing app's precedent. Design §5.8d's "confirmed before anything is copied" is met by the precondition rows | yes |
| 3 | Which skills to vendor | web-interface-guidelines, composition-patterns (as `react-composition`), react-native-skills (as `react-native-guidelines`, new against D13); the `react-best-practices` trim waits for the first React project | as D13; all four now | Ajlal, 2026-12-14. The trim rewrites 108 KB for the React Compiler and Workers, and upstream restructured it on 2026-12-11 | yes |
| 4 | House style from the Dosing app's DESIGN.md | the general rulings (table in Task 5), written without client names, cases first and then rules, then one `conflict-reviewer` pass | the template's structure only; every ruling | Ajlal, 2026-12-14 | yes |
| 5 | Source of web-interface-guidelines | its own repo (`command.md`, with LICENSE) rather than agent-skills' `web-design-guidelines` | agent-skills' copy | the same text (agent-skills bundles a snapshot at 434b7f9), and it has a real licence file | yes (a dependency's source; Ajlal approved 2026-12-14) |
| 6 | Client material | general rules only; no client names, brand colours, people or product details; examples rewritten neutrally | quote the Dosing app | this repo is public, and the app is client work (D12 covered the playbook, not that repo) | no |
| 7 | Skill names | `web-interface-guidelines`, `react-composition`, `react-native-guidelines` | the spec's `web-design-guidelines`; Vercel's `vercel-*` names | the first matches its source and the Dosing app's copy; plugin skills are namespaced, so there are no clashes | no |
| 8 | Vendored layout | `SKILL.md` (ours) plus `guidelines.md` (upstream, unchanged), plus `LICENSE` where upstream has one | the upstream file as `SKILL.md` | keeps upstream bytes intact and our overrides in one visible place; the pattern proved itself in the Dosing app | no |
| 9 | Audit template home (changes D15 / §5.8b) | `skills/ui-design/templates/design-audit.mjs`, tested here | as §5.8b: first copy in the first project, then in the stack pack | it is standard-library Node, the same as this repo, so it can be tested now; projects copy it, keeping §5.3d. It sits in `ui-design`, not a stack pack, because it counts both web and React Native code | yes (Ajlal approved 2026-12-14) |
| 10 | Audit config and budget | one `design-audit.json` at the project root: `roots`, `uiDirs`, `tokenFiles`, `counts` | config in the script; two files | one file to copy; `--write` rewrites only `counts` | no |
| 11 | A count below budget | exit 0 with a line saying to run `--write`; a rise fails | fail until the budget is lowered | the same as the coverage floor's notice (§5.5) | no |
| 12 | Test files in the audit | skipped (`.test.` and `.spec.` in the name) | counted | they do not ship, and fixtures hold raw elements on purpose | no |
| 13 | design-reviewer tools (changes D17 / §5.8e) | `Read, Grep, Glob, Bash`, with Bash limited in the body to `npx playwright`, the project's browser-check command and read-only `git`. Its guidelines are read through `${CLAUDE_PLUGIN_ROOT}` | as §5.8e, "the Playwright CLI" as a scoped tool; no browser at all, reading saved suite output | `tools` cannot scope Bash (docs, 2026-12-14), so the CLI needs plain Bash; the limit is instruction-only and says so | yes (Ajlal approved 2026-12-14) |
| 14 | Where the reviewer is required | dev-process §5 gains one line: a branch that changes UI also gets `design-reviewer` in its review session | only in ui-design | dev-process is the home of the review step | no |
| 15 | Always-on budget | keep the 2,800-character test; if `claude plugin details` shows over about 1,000 tokens, shorten descriptions rather than raise the budget | raise it; `disable-model-invocation` on vendored skills | the design's budget; hiding the skills would stop them loading when the work matches | no |
| 16 | A records-only task | Task 7 is one `docs:` commit, with no test commit | fold the records into earlier feat commits | it changes no behaviour a test could pin; `main` already holds 16 `docs:` commits (M3's records among them) | no |

## File structure

```
THIRD_PARTY_NOTICES.md                           new: source, commit, date, licence of every vendored or adapted file
skills/web-interface-guidelines/SKILL.md         new: pin, update procedure, how to review, house overrides
skills/web-interface-guidelines/guidelines.md    upstream command.md at 434b7f9, unchanged
skills/web-interface-guidelines/LICENSE          upstream LICENSE at 434b7f9, unchanged
skills/react-composition/SKILL.md                new
skills/react-composition/guidelines.md           upstream skills/composition-patterns/REFERENCE.md at 18e8440
skills/react-native-guidelines/SKILL.md          new
skills/react-native-guidelines/guidelines.md     upstream skills/react-native-skills/REFERENCE.md at 18e8440
skills/ui-design/SKILL.md                        gains tokens, checks, browser checks, skills, house style, design pass, Expo, the six-item definition of done
skills/ui-design/templates/design-audit.mjs      new: the audit script projects copy
skills/ui-design/templates/design-audit.json     new: an example config with empty counts
skills/ui-design/templates/DESIGN.md             new: a DESIGN.md skeleton in Google's format
skills/ui-design/templates/theme.css             new: a Tailwind v4 @theme with the scale namespaces reset
agents/design-reviewer.md                        new
skills/dev-process/SKILL.md                      §5 gains the design-reviewer line
docs/archive/playbook-split.json                 reworded entries for changed ui-design lines
tests/vendored.test.mjs                          new
tests/design-audit.test.mjs                      new
tests/ui-design.test.mjs                         new
tests/skills.test.mjs                            new skill and agent checks
README.md, CLAUDE.md, docs/OPEN-WORK.md, docs/specs/2026-11-24-dev-process-design.md   records (Task 7)
```

### Descriptions (exact copy)

| File | `description` | Characters |
|---|---|---|
| web-interface-guidelines | Vercel's Web Interface Guidelines, pinned, with house overrides. Use when reviewing or finishing web UI code: accessibility, focus, forms, motion, copy. | 152 |
| react-composition | Vercel's React composition patterns, pinned. Use when designing reusable React components or replacing boolean props. | 117 |
| react-native-guidelines | Vercel's React Native rules, pinned, with house overrides. Use when writing or reviewing React Native or Expo screens. | 118 |
| design-reviewer | Reviews a branch that changes UI: browser-check numbers first, at most six screenshots, changed files against web-interface-guidelines, graded findings with evidence. Use in that branch's review session. | 203 |

The new total is 2,451 characters of 2,800. Write the descriptions in double quotes, as
`ui-design`'s is: the apostrophes and colons need it.

## Tasks

How to copy upstream files: fetch the raw bytes with
`gh api -H "Accept: application/vnd.github.raw" "repos/<owner>/<repo>/contents/<path>?ref=<commit>" > <dest>`,
then confirm `sha256sum <dest>` against the environment facts. Never retype or reflow them.

### Task 1: Vendor web-interface-guidelines, with the notices file

**Files:** create `skills/web-interface-guidelines/{SKILL.md,guidelines.md,LICENSE}`,
`THIRD_PARTY_NOTICES.md`; test `tests/vendored.test.mjs`, `tests/skills.test.mjs`.

**Interfaces (produces, inside the test file):** `const VENDORED = [{ skill, source, path, commit, sha256, licenceFile }]`,
one entry per vendored skill; Task 2 adds two. `sha256Lf(text: string): string` hashes the text
with CRLF turned into LF.

- [x] **Step 1: Write the tests.** In `tests/vendored.test.mjs`, with the first `VENDORED` entry
  (`web-interface-guidelines`, `github.com/vercel-labs/web-interface-guidelines`, `command.md`,
  `434b7f91364665f2f733b310ec54809bf8f37937`, `d246b026…0234`, `"LICENSE"`). For each entry:
  - `<skill>: guidelines.md matches its pinned hash`: `sha256Lf(file) === entry.sha256`.
  - `<skill>: SKILL.md states the source, path, commit, hash and licence`: all four substrings
    present, and `MIT`.
  - `<skill>: SKILL.md has a "## House overrides" section and an update procedure`: a heading
    `## House overrides`; the text `Pinned on purpose`.
  - `<skill>: THIRD_PARTY_NOTICES.md lists it`: the notices file contains
    `skills/<skill>/guidelines.md`, the full commit and `MIT`.
  - With a licence file: `skills/<skill>/LICENSE` starts with
    `MIT License\n\nCopyright (c) 2025 Vercel Labs`.

  Plus `sha256Lf hashes CRLF text as its LF form`, and in `tests/skills.test.mjs` the test
  `the web-interface-guidelines skill exists`. Run `npm test`. Expect the new tests to FAIL
  (missing files). Commit: `test(skills): pin the vendored web-interface-guidelines`.
- [x] **Step 2: Copy** `command.md` to `guidelines.md` and `LICENSE` to `LICENSE`, as above.
  Confirm the hash.
- [x] **Step 3: Write `SKILL.md`.** Front matter: `name`, then the exact description. Body, in
  order:
  - The pin: the source, the file, the full commit and date (2026-10-05), the hash, and the
    licence (MIT, in `LICENSE`; for agent-skills, decision 2's statement).
  - **Pinned on purpose:** Vercel's own skill fetches the newest rules on each run, so unreviewed
    text could enter a session. To update, take the file at a newer commit, diff it, read the
    change, then replace the file, the commit, the hash, the test's entry and the notice in one
    reviewed commit.
  - **How to review:** read `guidelines.md`, then the files under review, and apply the rules with
    the overrides below. Report in the guidelines' format: grouped by file, one `file:line - issue`
    per finding, then a short list of what to fix first. Scope: implementation and interaction.
    Visual design is judged against the project's DESIGN.md and screenshots (`ui-design`).
  - **House overrides** (they win where they disagree):
    - sentence case for headings, buttons and labels (line 145 does not apply);
    - numerals in counts and data, while short number words in running prose stay;
    - only custom widgets need key handlers, since native controls have them;
    - destructive actions: an in-place confirmation, or the app's own dialog with the safe answer
      focused, satisfies line 100, with a typed word for anything deleted for good;
    - Save stays disabled until something changes, with "No changes to save" shown beside it, while
      a new record's Add is always enabled (line 45 does not apply; `ui-design` house style);
    - virtualise lists only past a few hundred rows;
    - a project's DESIGN.md and CLAUDE.md win over both these overrides and the guidelines.
- [x] **Step 4: Write `THIRD_PARTY_NOTICES.md`:** one section per vendored or adapted file, giving
  the path here, the source repository and path, the commit and its date, the licence, and the
  licence text with the upstream copyright line, or for agent-skills the statement of decision 2.
- [x] **Step 5: Run `npm test`.** Expect all to PASS. Commit:
  `feat(skills): vendor Vercel's web interface guidelines, pinned`.

### Task 2: Vendor react-composition and react-native-guidelines

**Files:** create `skills/react-composition/{SKILL.md,guidelines.md}`,
`skills/react-native-guidelines/{SKILL.md,guidelines.md}`; modify `THIRD_PARTY_NOTICES.md`;
test `tests/vendored.test.mjs`, `tests/skills.test.mjs`.

**Interfaces (consumes):** `VENDORED` and its per-entry tests from Task 1.

- [x] **Step 1: Write the tests.** Add two `VENDORED` entries, both from
  `github.com/vercel-labs/agent-skills` at `18e8440f8e9eebe072fe1617bf19af957e942a97`, with
  `licenceFile: null`: `react-composition` (`skills/composition-patterns/REFERENCE.md`,
  `89e3ddd5…f516`) and `react-native-guidelines` (`skills/react-native-skills/REFERENCE.md`,
  `72996343…076cbf`). Add the test `an entry without a licence file says so in the notices`: the
  section for that skill contains `no LICENSE file`. In `tests/skills.test.mjs`, add
  `the react-composition and react-native-guidelines skills exist`. Run `npm test`. Expect FAIL.
  Commit: `test(skills): pin the vendored React skills`.
- [x] **Step 2: Copy both files** and confirm their hashes.
- [x] **Step 3: Write both `SKILL.md` files** in Task 1's shape, with the exact descriptions.
  - `react-native-guidelines` house overrides:
    - a library a rule names that the project lacks is a sticky decision for Ajlal, never a
      reason to add it;
    - DESIGN.md's tokens, through the generated theme module, govern type sizes, colours and
      spacing;
    - accessibility and copy follow `ui-design` (44 pt targets, text that scales, labels,
      sentence case);
    - the React Compiler rules apply only where the project enables the compiler;
    - `stack-expo`'s notes win where they meet a rule (the keyboard, `Link asChild`);
    - the project's own overrides win.
  - `react-composition` house overrides: the library rule and the project rule above; patterns
    land in `components/ui`, one component per concept (`ui-design`); React 19 APIs only where
    the project is on React 19.
- [x] **Step 4: Add both to `THIRD_PARTY_NOTICES.md`,** with decision 2's statement.
- [x] **Step 5: Run `npm test`.** Expect PASS. Commit:
  `feat(skills): vendor Vercel's React composition and React Native rules, pinned`.

### Task 3: The design audit script

**Files:** create `skills/ui-design/templates/design-audit.mjs`,
`skills/ui-design/templates/design-audit.json`; test `tests/design-audit.test.mjs`.

**Interfaces (produces, exported from `design-audit.mjs`):**
- `RULES: Array<{ id: string, pattern: RegExp, extensions: string[], outsideUiOnly: boolean, skipTokenFiles: boolean }>`,
  with patterns global.
- `countText(relPath: string, text: string, config: Config): Record<string, number>`: every rule
  id, 0 where a rule does not apply. `relPath` is relative to the root, with any separator.
- `auditTree(root: string, config: Config): Record<string, number>`: walks `config.roots`,
  skipping `node_modules`, `.git`, `.next`, `.open-next`, `.expo`, `dist`, `build` and
  `coverage`.
- `compare(counts, budget): { rose: Change[], fell: Change[], missing: string[], unknown: string[] }`,
  where `Change = { rule, from, to }`.
- `main(argv: string[], cwd: string, print: (line: string) => void): number` (the exit code). Run
  directly, the file calls it with `process.argv.slice(2)` and `process.cwd()`, guarded by
  `import.meta.url === pathToFileURL(process.argv[1]).href`.
- `Config = { roots: string[], uiDirs: string[], tokenFiles: string[], counts?: Record<string, number> }`.

The rules (§5.8b and §5.8g):

| id | Counts | Files | Only outside `uiDirs` | Skips `tokenFiles` |
|---|---|---|---|---|
| `arbitrary-text` | `text-[` | .tsx .jsx .ts .js .css | no | no |
| `arbitrary-radius` | `rounded-[`, `rounded-t-[`, `rounded-tl-[` and so on | same | no | no |
| `arbitrary-shadow` | `shadow-[` | same | no | no |
| `hex-colour` | `#` and 3, 4, 6 or 8 hex digits, not after a word character or `&` | same | no | yes |
| `transition-all` | `transition-all` as a whole word | same | no | no |
| `raw-button` | `<button` as a whole tag name | .tsx .jsx | yes | no |
| `clickable-div` | a `<div` tag with `onClick=` before its `>`, across lines | .tsx .jsx | yes | no |
| `numeric-font-size` | `fontSize:` followed by a number | .tsx .jsx .ts .js | no | no |
| `raw-pressable` | `<Pressable` as a whole tag name | .tsx .jsx | yes | no |

Files whose name contains `.test.` or `.spec.` count nothing (decision 12).

Output, exactly:
- each rise: `design audit: <rule> rose from <from> to <to> (budget in design-audit.json)`, exit 1;
- each fall: `design audit: <rule> fell from <from> to <to>; run "node design-audit.mjs --write" to lock it in`;
- a missing rule: `design audit: no budget for <rule>; run "node design-audit.mjs --write" once to record today's counts`, exit 1;
- an unknown rule in the budget: `design audit: unknown rule <rule> in design-audit.json`, exit 1;
- with no rise, missing or unknown rule: `design audit: <n> rules within budget`, exit 0;
- no file: `design audit: no design-audit.json here`, exit 1; unreadable JSON:
  `design audit: design-audit.json is not valid JSON`, exit 1.
- `--write`: with any rise it prints the rise lines and `design audit: not written, counts only fall`,
  exits 1 and leaves the file unchanged; otherwise it sets `counts` to today's counts for every
  rule, keeps the other keys, writes the file with 2-space JSON and a final newline, prints
  `design audit: budget written`, and exits 0.

- [x] **Step 1: Write the tests** in `tests/design-audit.test.mjs`, importing from
  `../skills/ui-design/templates/design-audit.mjs`, with
  `const config = { roots: ["src"], uiDirs: ["src/components/ui"], tokenFiles: ["src/app/globals.css"] }`:
  - `countText` counts each rule and ignores its neighbours: `'text-[13px] text-[15px]'` gives
    `arbitrary-text` 2, and `text-sm` gives 0. `rounded-[10px] rounded-t-[6px]` gives 2, and
    `rounded-xl` 0. `shadow-[0_1px_2px_rgba(0,0,0,.1)]` gives 1, and `shadow-sm` 0.
    `bg-[#fff] style={{ color: "#1f1b21" }}` gives `hex-colour` 2; `&#123;`, `#12` and
    `shadow-[0_1px_#0001]` (after `_`, a word character) give 0. The
    same hex text in `src/app/globals.css` gives 0. `transition-all` gives 1 and
    `transition-colors` 0. `<button type="button">` in `src/app/page.tsx` gives 1, in
    `src/components/ui/button.tsx` 0, and `<ButtonGroup>` 0. The `<div className="x" onClick={go}>`
    tag gives 1, the same tag split over three lines 1, and `<div className="x">` 0.
    `fontSize: 14` gives 1 and `fontSize: theme.text.body` 0. `<Pressable` gives 1 outside
    `uiDirs` and 0 inside.
  - `files named .test. or .spec., and other extensions, count nothing`: `page.test.tsx` and
    `notes.md`, holding every pattern above, give all zeros.
  - `auditTree sums files, skips node_modules, and matches uiDirs on any separator`: a temp tree
    made with `mkdtempSync` and `path.join`, holding `src/a.tsx` (one `<button`),
    `src/components/ui/b.tsx` (one `<button`) and `src/node_modules/c.tsx` (one `<button`), gives
    `raw-button` 1.
  - `compare sorts rises, falls, missing and unknown rules`: with counts `{a: 2, b: 1, c: 3}` and a
    budget of `{a: 1, b: 2, d: 0}`, the result is rose `[{rule:"a",from:1,to:2}]`, fell
    `[{rule:"b",from:2,to:1}]`, missing `["c"]` and unknown `["d"]`.
  - `main` in a temp folder, each case checking the printed lines exactly: a rise returns 1; a
    fall returns 0 with the fall line; `--write` after a fall lowers `counts` and keeps `roots`,
    `uiDirs` and `tokenFiles`; `--write` with a rise returns 1 and leaves the file byte for byte
    unchanged; no file returns 1; the first `--write` with no `counts` records them and returns 0.

  Run `npm test`. Expect FAIL (no module). Commit: `test(ui-design): the design audit script`.
- [x] **Step 2: Implement `design-audit.mjs`** to the interfaces above. A comment at the top says
  what it counts, how to run it (`node design-audit.mjs`, `--write`), that it is copied from the
  dev-playbook plugin's `ui-design` templates, and that counts only fall.
- [x] **Step 3: Write `design-audit.json`:** `roots` `["src"]`, `uiDirs`
  `["src/components/ui"]`, `tokenFiles` `["src/app/globals.css"]`, and no `counts`.
- [x] **Step 4: Run `npm test`.** Expect PASS. Also run
  `node skills/ui-design/templates/design-audit.mjs` from the repo root and confirm it prints
  `design audit: no design-audit.json here` and exits 1. Commit:
  `feat(ui-design): a design audit script whose counts only fall`.

### Task 4: The DESIGN.md and theme templates

**Files:** create `skills/ui-design/templates/DESIGN.md`, `skills/ui-design/templates/theme.css`;
test `tests/ui-design.test.mjs`.

- [x] **Step 1: Check Tailwind's theme namespaces.** Read Tailwind's theme-variables page
  (tailwindcss.com/docs/theme) for the version pinned in `stack-web-cloudflare`. Confirm which
  namespaces exist for the spec's scales: colour, type size with line height, radius, shadow,
  font, ease. Note in the execution log that z-index and durations have no namespace. Expect
  `--color-*`, `--text-*`, `--radius-*`, `--shadow-*`, `--inset-shadow-*`, `--drop-shadow-*`,
  `--font-*` and `--ease-*`. If the page differs, log the difference and use the page's names.
- [x] **Step 2: Write the tests** in `tests/ui-design.test.mjs`:
  - `the DESIGN.md template has the format's front matter`: it starts with `---`, and the front
    matter has `version: alpha`, `name:`, and a YAML comment line containing `generated` and
    `never edit by hand`.
  - `the DESIGN.md template has its sections in order`: its `## ` headings are exactly Overview,
    Colors, Typography, Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts, Content &
    Copy, Accessibility, Definition of done, Decisions.
  - `the theme template resets each scale namespace`: one `@theme` block containing
    `--<ns>-*: initial;` for each namespace confirmed in Step 1.
  - `the theme template keeps Tailwind's spacing`: no `--spacing-*: initial` and no
    `--spacing: initial`.

  Run `npm test`. Expect FAIL. Commit: `test(ui-design): the DESIGN.md and theme templates`.
- [x] **Step 3: Write `theme.css`.** A header comment says that this is the token source for a
  web-only project (design §5.8a), and that a web-plus-Expo project generates it from DTCG files
  instead. Then the resets, then a small neutral example of each scale (greys, 6 type sizes with
  line heights, 3 radii, 2 shadows), and `--z-*` and `--duration-*` as plain custom properties,
  used as `z-(--z-dialog)` and `duration-(--duration-fast)`.
- [x] **Step 4: Write `DESIGN.md`.** Front matter: the generated-file comment, `version: alpha`,
  `name: <Product>`, a one-line `description`, and tokens matching `theme.css`'s examples. Body:
  the twelve sections, each with one or two lines on what goes there, as in the Dosing app's
  file, written neutrally. Layout holds the customer screen, admin list and admin editor templates,
  each with an ASCII wireframe. Definition of done holds §5.8f's six items, with item 4 naming
  `web-interface-guidelines` (decision 7). Decisions holds an
  empty table with the columns `#`, `Decision`, `Ruled by, date`.
- [x] **Step 5: Run `npm test`** and expect PASS. Then run
  `npx -y -p @google/design.md@0.4.0 designmd lint skills/ui-design/templates/DESIGN.md` and
  expect JSON reporting 0 errors and 0 warnings. Commit:
  `feat(ui-design): DESIGN.md and theme templates`.

### Task 5: ui-design's rules

**Files:** modify `skills/ui-design/SKILL.md`, `docs/archive/playbook-split.json`; test
`tests/ui-design.test.mjs`.

**Cases first** (decision 4). Each house rule comes from a case in the Dosing app, and the case
is the rule's test when it is reviewed:

| Rule (general form) | Case it came from |
|---|---|
| Inputs are 16 px text on phones | smaller text made iOS zoom in on focus |
| A placeholder shows an example ("e.g. 5 mg"), never the instruction; a hint under a field only when it says more than the label and placeholder | instructions in placeholders vanished on typing; hints repeated the label |
| Nothing said twice: no line under a list's title repeating it, no count beside a title the list already shows (a filtered "3 of 12" only while filtering), no pill repeating the section heading on every row, no column the same on every row | the admin lists said each thing two or three times |
| A yes or no is a tick or a cross, with words for a screen reader; a status with more than two values is a badge | yes/no badges on every row read as noise |
| At most two levels of nesting: a card holds groups, never a bordered box inside a bordered box | nested boxes flattened the hierarchy (UI audit) |
| Numbers in the interface font with tabular figures; a display font's figures only lining, in titles | a display serif's old-style "2" looked small in stats |
| A question that must stop the person is the app's own dialog: the question as its title, the safe answer focused, Escape and the backdrop as the safe answer, red only when something is lost | the browser's `confirm` looked broken and could not be styled |
| Save is disabled until something changes, with "No changes to save" said beside it; a new record's Add is always enabled, and the save says what is missing | "Save always enabled" was ruled, then reversed after use (Ajlal, 2026-10-30) |
| After a save, return to where the editor was opened, with a closable notice naming what changed | people lost their place after saving |
| One strength per colour job: fixed opacity steps for tints, borders and focus rings; any other step is a new colour | ad hoc opacities drifted like the shadows did |
| Uppercase tracked text only as an eyebrow above a title, never a field label | uppercase labels looked like headings and flattened hierarchy (UI audit) |
| An empty list is the empty state alone, with no tabs or filters over nothing | filters over an empty list looked broken |
| Destructive actions are not on every row: they go on the record, or behind a "…" menu whose deleting item is red and asks in a dialog | a red button on every row (UI audit) |
| An outside service a page depends on shows its state on that page, read as it opens | a broken connection went unseen for days |

- [x] **Step 1: Draft `SKILL.md`,** uncommitted, keeping every existing line verbatim except the definition
  of done, and adding these sections:
  - `## Tokens are the one source` (§5.8a): every scale a token, with Tailwind's namespaces reset
    (`templates/theme.css`); `@theme` as the source for web only, DTCG files plus Style Dictionary
    for web plus Expo, with CI regenerating and diffing; DESIGN.md (`templates/DESIGN.md`) with
    hand-written prose and generated front matter; the four-line UI section for a project's
    CLAUDE.md.
  - `## Checks that fail the build` (§5.8b): the audit (`templates/design-audit.mjs`,
    `templates/design-audit.json`, run in CI, counts only fall, `--write` after a fall);
    ESLint with jsx-a11y and `no-floating-promises` and `no-misused-promises`; `designmd lint`
    pinned at `@google/design.md@0.4.0`; regenerate-and-diff.
  - `## Browser checks` (§5.8c), condensed: the suite's assertions, fixture data, what a build
    session runs and when it looks at screenshots, what CI adds, and the Playwright CLI from the
    project's pinned version with no browser MCP by default.
  - `## Skills` (§5.8d): which skill when, frontend-design only for new surfaces and brand-led
    pages, never for restyling an existing system; Expo's skill in Expo projects (UI skills only);
    shadcn only where the project uses it; the skipped ones.
  - `## House style`: the table's rules, one bullet each, without the cases.
  - `## A design pass on an existing app`: count first (an audit with a table of measured
    inconsistency); then DESIGN.md with its decisions ruled by the person; then two or three
    variants of the hardest screen behind a URL switch for the person to choose; then rebuild in
    batches, shared components first, each batch passing the definition of done.
  - `## Definition of done for a screen`: §5.8f's six items, numbered, replacing the old
    definition; item 4 names `web-interface-guidelines` (decision 7).
  - `## Expo` (§5.8g).
  - One line in Checking it: `:target` never matches after an in-app link (a client router
    moves with `pushState`), so highlight a row named in the address instead.
- [x] **Step 2: Account for the reworded lines.** Add a `reworded` entry to
  `docs/archive/playbook-split.json` for each original line Step 1 changed (expect four: the old
  definition of done wraps over archive lines 252 to 255), with `where: "skills/ui-design/SKILL.md"`
  and the reason "replaced by design §5.8f's six-item definition of done (M4)". Run `npm test`
  and expect PASS, the split check included, with `SKILL.md` within 300 lines.
- [x] **Step 3: One fresh conflict review, before any commit.** Run the `conflict-reviewer` agent
  with the draft `skills/ui-design/SKILL.md` against `skills/web-interface-guidelines/SKILL.md`,
  `skills/web-interface-guidelines/guidelines.md`, `skills/react-native-guidelines/SKILL.md`,
  `skills/stack-expo/SKILL.md`, `skills/stack-web-cloudflare/SKILL.md`,
  `skills/engineering-rules/SKILL.md` and design §5.8. Apply its clear fixes. Each decision for
  the owner stops the work here, with nothing committed: put it to Ajlal with options and a
  recommendation. Record the review's result in the execution log. (Reviewing before the test
  commit keeps a stop for a ruling from ending a turn on a red test commit.)
- [x] **Step 4: Write the tests** in `tests/ui-design.test.mjs`:
  - `ui-design links every template`: each file under `skills/ui-design/templates/` is named in
    `SKILL.md` as `templates/<file>`.
  - `ui-design names the vendored and installed skills`: `web-interface-guidelines`,
    `react-composition`, `react-native-guidelines`, `frontend-design`, `design-reviewer`.
  - `ui-design pins the DESIGN.md linter`: contains `@google/design.md@0.4.0`.
  - `ui-design's definition of done has six items`: under the heading `## Definition of done for a screen`,
    exactly six lines starting `1.` to `6.`.
  - `ui-design has a house style section`: a `## House style` heading followed by at least 14
    bullet lines before the next `## `.

  The tests must fail at their own commit, where `SKILL.md` is still the old one (R1). Confirm it:
  `git stash push -- skills/ui-design/SKILL.md docs/archive/playbook-split.json`, run `npm test`
  and expect the new tests to FAIL, then `git stash pop`. Commit only the test file, by path: `test(ui-design): tokens, checks, house style and the definition of done`.
- [x] **Step 5: Run `npm test`** with the draft in place. Expect PASS. Commit `SKILL.md` and
  `playbook-split.json`: `feat(ui-design): tokens, checks, browser checks, house style and the six-item definition of done`.

### Task 6: The design-reviewer agent

**Files:** create `agents/design-reviewer.md`; modify `skills/dev-process/SKILL.md` (§5),
`THIRD_PARTY_NOTICES.md`; test `tests/skills.test.mjs`.

- [x] **Step 1: Write the tests** in `tests/skills.test.mjs`:
  - `the design-reviewer agent exists`.
  - `design-reviewer cannot edit files`: its `tools` is exactly `Read, Grep, Glob, Bash`.
  - `design-reviewer caps screenshots and grades findings`: the body contains `six`, `Blocker`,
    `High`, `Medium`, `Nit` and `${CLAUDE_PLUGIN_ROOT}/skills/web-interface-guidelines/guidelines.md`.
  - `dev-process asks for design-reviewer on UI branches`: `dev-process` contains
    `design-reviewer`.
  - `THIRD_PARTY_NOTICES.md credits OneRedOak's design review`: it contains
    `OneRedOak/claude-code-workflows` and `29a34c725313c7621f426f838ed31cf482473fb4`.

  Run `npm test`. Expect FAIL. Commit: `test(agents): the design-reviewer agent`.
- [x] **Step 2: Read OneRedOak's `design-review/design-review-agent.md`** at `29a34c7` (via
  `gh api`). Take its phases and grading, not its tools (it has Edit and Write) and not its fixed
  widths.
- [x] **Step 3: Write `agents/design-reviewer.md`.** Front matter: `name`, the exact description,
  `tools: Read, Grep, Glob, Bash`, `model: inherit`. Body:
  - **Input:** the branch's base and head, the base URL of a running app, the routes and states
    the branch changed, and the project's browser-check command and DESIGN.md path, or where
    CLAUDE.md names them. If any is missing, say which in one line and stop.
  - **Bash, read only:** `npx playwright …` from the project's pinned version, the project's
    browser-check command, and `git diff`, `git log` and `git show`. Never edit, install, commit or
    write outside the system temp folder. This limit is an instruction, not a tool setting.
  - **Phases:**
    1. Run the browser-check suite for the changed routes and work from its numbers. A project
       with no suite is a High finding ("the definition of done cannot be met"); go on with step 2.
    2. Take at most six viewport screenshots (`npx playwright screenshot --viewport-size=W,H`),
       chosen from the six widths where the change is, and judge only what numbers cannot:
       hierarchy, alignment, and consistency with DESIGN.md.
    3. Check the changed UI files against
       `${CLAUDE_PLUGIN_ROOT}/skills/web-interface-guidelines/guidelines.md`, applying the house
       overrides in that skill's `SKILL.md`.
    4. Check the changed files against DESIGN.md: tokens only, `components/ui` only, house style.
  - **Report:** findings grouped Blocker, High, Medium, Nit, each with its evidence (a
    measurement, or a screenshot and the element, or `file:line`). Then what was not checked, and
    why.
- [x] **Step 4: Add to dev-process §5,** after the line on one fresh review per branch: "A branch
  that changes UI also gets the `design-reviewer` agent in its review session (`ui-design`)."
- [x] **Step 5: Credit OneRedOak** in `THIRD_PARTY_NOTICES.md`: the agent is adapted, not copied.
  Give the source path, commit and date (2026-10-09), and the MIT licence text with its copyright
  line, read from the repo's LICENSE.
- [x] **Step 6: Run `npm test`.** Expect PASS. Commit:
  `feat(agents): a design reviewer for UI branches`.

### Task 7: Records and plugin checks

**Files:** modify `README.md`, `CLAUDE.md`, `docs/OPEN-WORK.md`,
`docs/specs/2026-11-24-dev-process-design.md`, this plan's execution log.

- [x] **Step 1: README and CLAUDE.md** list the three vendored skills, `design-reviewer`, the
  templates and `THIRD_PARTY_NOTICES.md`, and give the always-on figure from Step 4. The README
  states that `design-reviewer` is read-only by instruction only.
- [x] **Step 2: OPEN-WORK:** M4 leaves the table. Add one line per item left for the first
  front-end project: the Playwright suite, DTCG and Style Dictionary, the front-matter
  generator, ESLint rules, visual regression and Lighthouse, Maestro, the `react-best-practices`
  trim, and the audit's first real budget.
- [x] **Step 3: Design §5.8 "As built (M4)":** a short paragraph linking this plan and naming
  decisions 1 to 5, 7, 9 and 13 (the last two change §5.8b and §5.8e), as §5.2 does for M3.
- [x] **Step 4: Plugin checks.** Run `claude plugin validate C:/dev/personal/dev-playbook` and
  expect no errors. Run `claude plugin details dev-playbook`: expect 11 skills, 2 agents and
  always-on under about 1,000 tokens. If it shows more, shorten descriptions (decision 15) and
  rerun. Run `npm test` and `python -m unittest discover -s tests/tools` and expect both to pass.
  Log every figure.
- [x] **Step 5: Try it.** In a new session in a scratch folder holding `src/page.tsx` with one
  `<button>`, copy the audit and its JSON in, run `--write` and then the check, and expect
  `design audit: 9 rules within budget`. Add a second `<button>` and expect the rise line and exit
  1. Ask Claude to review that file's UI and confirm that `web-interface-guidelines` loads. Log
  both.
- [x] **Step 6: Commit** `docs: record M4's front-end layer`. Then ask Ajlal before pushing or
  opening the pull request; after merge, run the usage report for the M4 sessions
  (`python tools/usage_report.py <transcripts_dir> --since 2026-12-14`) and log it.

## Known pitfalls

- **Vendored hashes and line endings:** fetch with the raw media type, redirect to a file, and
  check `sha256sum` against the environment facts before committing; `grep -c $'\r'` in Git Bash
  miscounts, so trust the hash. The test hashes LF-normalised text.
- **The split check on ui-design:** moving or rewording an original line without an entry turns
  `playbook-split.test.mjs` red; add sections around the old lines instead of rewriting them.
- **300 lines:** ui-design is 116 lines and gains about 130. If it nears 300, move Browser checks
  and the design pass into `skills/ui-design/references/` and link them. The split check reads
  every `.md` under the skill, so that is safe.
- **Regex limits in the audit:** the `clickable-div` pattern stops at the first `>`, so an arrow
  function in an earlier attribute ends the tag early. That is accepted: the budget only needs
  stable counts, not perfect ones. Say so in the script's header comment.
- **The DESIGN.md linter on Windows:** call `designmd`; the `design.md` command exits 1 with no
  output. It needs the network for `npx`.
- **Tailwind namespaces drift between versions:** Task 4 Step 1 checks them against the pinned
  version, and the execution log records what was found.
- **design-reviewer's Bash:** nothing but its instructions stops it writing. A project's
  `permissions.deny` rules and the protected-paths hook still apply to it, and CI stays the
  backstop.
- **Budget:** a fifth description later would break about 1,000 tokens. Shorten existing ones
  first.

## Rollback

Everything is new files plus additions to `ui-design`, `dev-process` §5, the notices and the
records. Revert the branch's commits (`git revert` of the merge commit on `main`). No project
depends on the templates until it copies them, and a copy keeps working without the plugin.

## Execution log

| Date | Task | Evidence (command and result) | Notes |
|---|---|---|---|
| 2026-12-14 | Plan | Conflict review of the plan against the spec, CLAUDE.md, dev-process, the plan template, ui-design and the tests: 10 clear fixes applied; its 3 owner questions settled as decisions 5, 9, 13 (sticky) and 16 | Ajlal approved the plan and all decisions, 2026-12-14 |
| 2026-12-14 | 1 | `npm test` → 368 pass, 0 fail; hash of `guidelines.md` matches the pin | commits `1da9102`, `de97322` |
| 2026-12-14 | 2 | `npm test` → 387 pass, 0 fail; both hashes match their pins | commits `a66ef0b`, `933840f` |
| 2026-12-14 | 3 | `npm test` → 404 pass, 0 fail; `node skills/ui-design/templates/design-audit.mjs` in the repo root → `design audit: no design-audit.json here`, exit 1 | commits `7f17142`, `7c5254c`. Beyond the brief: `main` also refuses a malformed config and a missing root; `arbitrary-shadow` also counts `drop-shadow-[` and `inset-shadow-[` |
| 2026-12-14 | 4 | Tailwind's theme page (v4.3; `stack-web-cloudflare` pins no Tailwind version): `--color`, `--text`, `--radius`, `--shadow`, `--inset-shadow`, `--drop-shadow`, `--font`, `--ease` as expected, and the defaults also hold `--text-shadow-*`, reset too; z-index and durations have no namespace. `npm test` → 408 pass; `designmd lint` @0.4.0 → 0 errors, 0 warnings | commits `2a4a8c9`, `88c7b43`. DESIGN.md's front matter gained spacing and three small components to clear the orphaned-token warnings |
| 2026-12-14 | 5 | `conflict-reviewer` on the draft: 9 conflicts, 4 omissions. Clear fixes applied (a colour-transition override in web-interface-guidelines, placeholder ending, text scaling, `Pressable` in `components/ui`, DoD item 1 as §5.8f, figures, omissions); #2, #5b and #6 settled by §5.8c without changing archive lines; #7 put to Ajlal. With the old `SKILL.md` stashed, `npm test` → 5 new tests fail; with the draft, 413 pass | Ajlal, 2026-12-14: a native Expo screen meets DoD items 3 and 4 with its Maestro flows and `react-native-guidelines`. Commits `b871f8a`, `ea75a97`; 241 lines |
| 2026-12-14 | 6 | `node --test tests/skills.test.mjs` → 5 new tests fail; then `npm test` → 419 pass, 0 fail | commits `863a097`, `4ea587b`. The agent's phase 3 uses `react-native-guidelines` on a native screen (Task 5's ruling) |
| 2026-12-14 | 7 | `claude plugin validate` → passed, one warning (no icon); `claude plugin details dev-playbook` → 11 skills, 2 agents, always-on about 979 tokens; descriptions 2,451 of 2,800 characters; `npm test` → 419 pass; `python -m unittest discover -s tests/tools` → 10 tests OK | |
| 2026-12-14 | 7 | Try it, in a scratch folder: `--write` → `design audit: budget written`; the check → `design audit: 9 rules within budget`, exit 0; a second `<button>` → `design audit: raw-button rose from 1 to 2 (budget in design-audit.json)`, exit 1. `claude -p "Review the UI of src/page.tsx…"` invoked `dev-playbook:web-interface-guidelines` and `dev-playbook:ui-design` | |
| 2026-12-14 | 7 | PR #10: both CI checks passed; merged as `7d46d5c`. The plan's fresh whole-branch review session was not run: Ajlal asked to merge at once | |
| 2026-12-14 | 7 | `python tools/usage_report.py <transcripts_dir> --since 2026-12-14`, M4's three sessions, picked by commit times: think `6f239872`, 41 calls, $4.91 main + $0.65 subagents, context avg 154k, max 217k; build 1 `24f5736e` (Tasks 1 to 3), 28 calls, $1.93, avg 95k; build 2 `75dc2bff` (Tasks 4 to 7, to the merge), 85 calls, $4.89 main + $0.63 subagents, avg 143k, max 195k. M4: $11.73 main, $1.28 subagents | Every session ran on Opus 5.5: build 1 was planned for Sonnet 5.5. No M3 figures were logged, so there is no comparison. Build 2's re-reading share was 49% |
| 2026-12-14 | Review | The skipped whole-branch review, run after the merge on `7d46d5c^1..7d46d5c` against this plan, correctness only: `npm test` → 419 pass; the three vendored hashes and every cited guidelines line number match. Five findings, each reproduced in a scratch folder: (1) a `design-audit.json` with a byte-order mark read as "not valid JSON"; (2) design-reviewer stopped on any missing input, so a project with no suite never got phase 1's High finding and a native screen never reached phase 3; (3) a root that is a file threw `ENOTDIR`; (4) `hex-colour` counted issue numbers in comments (`// fixes #123`); (5) overlapping roots counted a file twice | 1 to 3: PR #12 (`b48b43e` test, `74a5880`, `141a310`), merged as `be1ec73`. 4 and 5: PR #13 (`49a02ea` test, `a3505c0`; comments now count nothing), merged as `a4a4293`. Both CI checks passed on each; `npm test` → 425 pass. Left as is: `href="#add"` and `this.#add` still count as colours |
