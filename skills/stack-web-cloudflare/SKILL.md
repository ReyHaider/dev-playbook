---
name: stack-web-cloudflare
description: Notes for Next.js, React, Tailwind, the AI SDK, Cloudflare Workers and Stream, Neon, Drizzle and tsx, with checked tool versions. Use only in projects on that stack.
---

# Web stack: Next.js on Cloudflare

## Next.js 16 and React 19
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
- A module importing `next/navigation` cannot run in a script or a custom worker entry (engineering-rules, section 3).
  Scripts importing `server-only`: `tsx --conditions=react-server`; if the module also imports
  `next/navigation`, alias `server-only` to its `empty.js` through a `node:module` `registerHooks`
  file instead, as the test config does.
- ESLint flat config ignores `.gitignore`: put build output (`.open-next/**`) in `globalIgnores`.

## Tailwind v4 and the Vercel AI SDK
- Tailwind: a bare `border` is `currentColor`; give it a colour.
- AI SDK: a part opens at `text-start`, so open text blocks lazily; keep data parts in history or
  cards duplicate.

## Cloudflare Workers and OpenNext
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
- **Keep Cloudflare tokens out of any `.env` that wrangler reads, and check `wrangler whoami`
  before deploying.** Wrangler reads `.env` in the folder it runs from on its own: run from a repo
  root, it authenticated with the API token there instead of the browser login, and
  `wrangler logout` then refused to run (Ticket Router Evals, Nov 2026).
- **Run wrangler from its installed path, and send CLI output to a file.** `npx --yes wrangler`
  hung twice with no output (pywrangler calls it that way: run `pywrangler sync`, then
  `node .../wrangler/bin/wrangler.js`); piping wrangler through `| tail` held back its login link
  until it exited (Ticket Router Evals, Nov 2026).
- **Set `compatibility_date` to the UTC date.** Cloudflare rejected the local date as "in the
  future" (Ticket Router Evals, Nov 2026).

## Cloudflare Stream
- `thumbnail.jpg?time=1s` answers at once; the default thumbnail 404s for 20 to 40 s.
- `allowedOrigins` only binds browsers; signed tokens are what keep a video private. Set
  `allowedorigins` with `POST /stream/{uid}` (works while `pendingupload`).
- An upload link's expiry covers the whole upload (6 h is accepted). A resumed upload re-sends
  the 50 MB piece in flight: test resume with a file larger than two pieces.
- Copy from a link asks `HEAD`, then ranges, and resumes a cut-off request, so a flaky source
  slows a copy rather than failing it.

## Neon, Hyperdrive, Drizzle
- Neon's free plan keeps 6 hours of point-in-time history: take a `pg_dump -Fc` and a branch
  before anything destructive. Use branches for staging; cap staging's compute.
- Hyperdrive caching is set on the config, not the binding, and is on by default (60 s).
  `wrangler hyperdrive update --origin-host` also needs `--origin-port`.
- drizzle-kit: read every generated SQL file (`ADD COLUMN NOT NULL` with no default); renames need
  an interactive terminal; never `push`.

## Node scripts (tsx)
- A scratch script outside the repo that imports repo code: name it `.mts` (top-level `await`),
  import repo files by relative path, and load packages with `createRequire("<repo>/package.json")`,
  since bare names resolve from the script's own folder.

## Versions checked on 2026-11-24

From [the process research, section 8](../../docs/research/2026-11-24-process-research.md#8-toolchains-versions-as-of-2026-11-24).

| Tool | Version, date | Note |
|---|---|---|
| Biome | 2.6.8, 2026-11-15 | format and basic lint |
| ESLint, typescript-eslint | 10.15.0, 8.74.0 (Nov 2026) | typed rules such as `no-floating-promises` |
| TypeScript | 7.0.2, 2026-07-08 | Go compiler; no stable API until 7.1, so typed lint needs a TypeScript 6 install |
| Vitest | 5.1.1, 2026-11-18 | v8 coverage |
| @cloudflare/vitest-plugin | 1.9.1, 2026-11-23 | renamed from vitest-pool-workers |
| PGlite, testcontainers | 0.6.0, 12.2.2 | in-process Postgres, real Postgres |
| MSW | 3.0.7 | HTTP mocking |
| Playwright | 1.65.1, 2026-11-13 | sharding; screenshot baselines on Linux CI |
| @axe-core/playwright | 4.14.0 | accessibility |
| @lhci/cli | 0.16.1 | performance budgets |
| StrykerJS | 10.1.1, 2026-10-23 | mutation testing, weekly |
| fast-check | 4.11.0, 2026-11-21 | property-based tests |
| knip | 6.48.0 | unused files, exports, dependencies |
| pnpm | 12.23.0, 2026-11-22 | `minimumReleaseAge` (1 day by default since 11; set 3 to 7 days), `blockExoticSubdeps`, `allowBuilds` |
| osv-scanner | 2.7.1, 2026-11-09 | lockfile vulnerability scan |
| squawk | 2.74.0, 2026-11-23 | Postgres migration lint |
| Renovate | 44.258.2 | `config:best-practices` includes a 3-day release age |

npm in 2025 and 2026: classic tokens revoked (Dec 2025); trusted publishing through OIDC; worm
outbreaks (Shai-Hulud variants Apr to May 2026; ChainDrop, Aug 2026, 868+ packages released with
valid provenance), so provenance alone is not enough and a release-age delay is now the main
defence.
