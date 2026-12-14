---
name: react-native-guidelines
description: "Vercel's React Native rules, pinned, with house overrides. Use when writing or reviewing React Native or Expo screens."
---

# React Native guidelines

The rules are Vercel's, in [guidelines.md](guidelines.md), copied unchanged. This file wraps them
with the pin, how to review with them, and the house overrides.

## The pin

- Source: `github.com/vercel-labs/agent-skills`, file `skills/react-native-skills/REFERENCE.md`
- Commit: `18e8440f8e9eebe072fe1617bf19af957e942a97`, 2026-12-11
- SHA-256 of the LF text: `72996343b8260800fbeb9af63ddaed91f14b65dc547e0922f9f8e9bd72076cbf`
- Licence: MIT. The repository has no LICENSE file; its README's License section says "MIT" and
  the skill's front matter says `license: MIT`. Listed in the plugin's `THIRD_PARTY_NOTICES.md`.

**Pinned on purpose.** Upstream changes without notice, and unreviewed text should not enter a
session. To update: take the file at a newer commit, diff it against `guidelines.md`, and read the
change. Then replace the file, the commit, the hash, the entry in `tests/vendored.test.mjs` and
the notice in one reviewed commit. Never edit `guidelines.md` by hand; house changes go in the
overrides below.

## How to review

1. Read `guidelines.md` (start from its table of contents), then the files under review.
2. Apply its rules, with the house overrides below, highest impact first.
3. Report grouped by file, one `file:line - issue` per finding, then a short list of what to fix
   first.

Scope: rendering, lists, animation, navigation, state and native components. Visual design is
judged against the project's DESIGN.md and screenshots (`ui-design`).

## House overrides

They win where they disagree with `guidelines.md`.

- A library a rule names that the project lacks is a sticky decision for Ajlal, never a reason
  to add it.
- DESIGN.md's tokens, through the generated theme module, govern type sizes, colours and spacing.
- Accessibility and copy follow `ui-design`: 44 pt targets, text that scales, labels, sentence
  case.
- The React Compiler rules (section 8) apply only where the project enables the compiler.
- `stack-expo`'s notes win where they meet a rule (the keyboard, `Link asChild`).
- The project's own overrides, in its DESIGN.md and CLAUDE.md, win over both these overrides and
  the guidelines.
