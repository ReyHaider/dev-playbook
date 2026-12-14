# Open work

As of 2026-12-14. Items leave this list when they ship. Each milestone gets its own plan when it
starts.

| Milestone | When | Plan lives in |
|---|---|---|
| M5: starter repos (approach C) | if still wanted | this repo |

M2, adopting the process in Ticket Router Evals (design §5.5), was dropped on 2026-12-14
because that project is no longer being worked on. The design still names it as the pilot (§5.6) and
as the first home of the R1 and R2 check script (§5.3 d), so those now wait for the next project.

- Ticket Router Evals' CLAUDE.md (line 49) still names the retired `app-build-playbook` skill:
  point it at `engineering-rules` if that project resumes (M3 plan, decision 3).
- `stack-python` has no CI recipe yet: it waits, with the R1/R2 script, for the next Python
  project, which builds and runs both (M3 plan, decision 2).

M4 built the front-end layer's plugin side ([plan](plans/2026-12-14-m4-front-end-layer.md)). Left
for the first front-end project's own plan (M4 plan, decision 1):

- The Playwright browser-check suite (design §5.8c), pinned with the project.
- DTCG token files and Style Dictionary, generating the `@theme` CSS and the Expo theme module,
  with CI's regenerate-and-diff check (§5.8a), for a project with web and Expo screens.
- The generator of DESIGN.md's token front matter from the token source.
- ESLint with `jsx-a11y`, `no-floating-promises` and `no-misused-promises` (§5.8b).
- Visual regression (`toHaveScreenshot`, Linux baselines and their manual refresh workflow) and
  Lighthouse CI budgets (§5.8c).
- Maestro flows for Expo screens (§5.8g).
- The trimmed `react-best-practices` skill, for the React Compiler and Workers (M4 plan,
  decision 3).
- The design audit's first real budget: copy the template, set `roots`, `uiDirs` and
  `tokenFiles`, run `--write`, and commit it.
