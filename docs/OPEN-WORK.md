# Open work

As of 2026-12-14. Items leave this list when they ship. Each milestone gets its own plan when it
starts.

| Milestone | When | Plan lives in |
|---|---|---|
| M4: the front-end layer (§5.8): ui-design, the vendored skills, design-reviewer, audit and browser-check templates | before the first UI work that uses it | this repo, then the project's own plan |
| M5: starter repos (approach C) | if still wanted | this repo |

M2, adopting the process in Ticket Router Evals (design §5.5), was dropped on 2026-12-14
because that project is no longer being worked on. The design still names it as the pilot (§5.6) and
as the first home of the R1 and R2 check script (§5.3 d), so those now wait for the next project.

- `app-build-playbook` was deleted on 2026-12-14. Still to confirm in a new session: the skill list
  shows `engineering-rules` and not `app-build-playbook`, then tick the M3 plan's "Retire the old
  skill". If it shows neither, the installed plugin is running its cached copy from 2026-11-24
  (`~/.claude/plugins/cache/dev-playbook/dev-playbook/0.1.0`): refresh it through `/plugin`.
- Ticket Router Evals' CLAUDE.md (line 49) still names the retired `app-build-playbook` skill:
  point it at `engineering-rules` if that project resumes (M3 plan, decision 3).
- `stack-python` has no CI recipe yet: it waits, with the R1/R2 script, for the next Python
  project, which builds and runs both (M3 plan, decision 2).
