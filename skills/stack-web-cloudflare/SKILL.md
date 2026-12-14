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
- A module importing `next/navigation` cannot run in a script or a custom worker entry (section 3).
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
