---
name: react-composition
description: "Vercel's React composition patterns, pinned. Use when designing reusable React components or replacing boolean props."
---

# React composition

The patterns are Vercel's, in [guidelines.md](guidelines.md), copied unchanged. This file wraps
them with the pin, how to review with them, and the house overrides.

## The pin

- Source: `github.com/vercel-labs/agent-skills`, file `skills/composition-patterns/REFERENCE.md`
- Commit: `18e8440f8e9eebe072fe1617bf19af957e942a97`, 2026-12-11
- SHA-256 of the LF text: `89e3ddd58fcf99a53a50e25dfd21b8cde1be5f10b7df6bacd3dfa6796932f516`
- Licence: MIT. The repository has no LICENSE file; its README's License section says "MIT" and
  the skill's front matter says `license: MIT`. Listed in the plugin's `THIRD_PARTY_NOTICES.md`.

**Pinned on purpose.** Upstream changes without notice, and unreviewed text should not enter a
session. To update: take the file at a newer commit, diff it against `guidelines.md`, and read the
change. Then replace the file, the commit, the hash, the entry in `tests/vendored.test.mjs` and
the notice in one reviewed commit. Never edit `guidelines.md` by hand; house changes go in the
overrides below.

## How to review

1. Read `guidelines.md`, then the components under review.
2. Apply its patterns, with the house overrides below.
3. Report grouped by file, one `file:line - issue` per finding, then a short list of what to fix
   first.

## House overrides

They win where they disagree with `guidelines.md`.

- A library a pattern names that the project lacks is a sticky decision for Ajlal, never a reason
  to add it.
- Patterns land in `components/ui`, one component per concept (`ui-design`).
- React 19 APIs only where the project is on React 19.
- The project's own overrides, in its DESIGN.md and CLAUDE.md, win over both these overrides and
  the guidelines.
