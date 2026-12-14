---
name: web-interface-guidelines
description: "Vercel's Web Interface Guidelines, pinned, with house overrides. Use when reviewing or finishing web UI code: accessibility, focus, forms, motion, copy."
---

# Web interface guidelines

The rules are Vercel's, in [guidelines.md](guidelines.md), copied unchanged. This file wraps them
with the pin, how to review with them, and the house overrides.

## The pin

- Source: `github.com/vercel-labs/web-interface-guidelines`, file `command.md`
- Commit: `434b7f91364665f2f733b310ec54809bf8f37937`, 2026-10-05
- SHA-256 of the LF text: `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`
- Licence: MIT, Copyright (c) 2025 Vercel Labs, in [LICENSE](LICENSE); listed in the plugin's
  `THIRD_PARTY_NOTICES.md`

**Pinned on purpose.** Vercel's own skill fetches the newest rules on each run, so unreviewed text
could enter a session. To update: take the file at a newer commit, diff it against
`guidelines.md`, and read the change. Then replace the file, the commit, the hash, the entry in
`tests/vendored.test.mjs` and the notice in one reviewed commit. Never edit `guidelines.md` by
hand; house changes go in the overrides below.

## How to review

1. Read `guidelines.md`, then the files under review.
2. Apply its rules, with the house overrides below.
3. Report in the guidelines' format: grouped by file, one `file:line - issue` per finding, then a
   short list of what to fix first.

Scope: implementation and interaction. Visual design is judged against the project's DESIGN.md
and screenshots (`ui-design`).

## House overrides

They win where they disagree with `guidelines.md`.

- Sentence case for headings, buttons and labels (line 145, Title Case, does not apply).
- Numerals in counts and data; short number words in running prose stay.
- Only custom widgets need key handlers (line 18): native controls already have them.
- Destructive actions (line 100): an in-place confirmation, or the app's own dialog with the safe
  answer focused, satisfies the rule, with a typed word for anything deleted for good.
- Save stays disabled until something changes, with "No changes to save" shown beside it, while a
  new record's Add is always enabled (line 45 does not apply; `ui-design` house style).
- Virtualise lists only past a few hundred rows (line 86's 50 does not apply).
- Colour may animate as well as transform and opacity (line 54), for 150 to 200 ms, never with
  `transition-all` (`ui-design`).
- A project's DESIGN.md and CLAUDE.md win over both these overrides and the guidelines.
