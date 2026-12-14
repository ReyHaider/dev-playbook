---
name: stack-python
description: Notes for Python with uv, Ruff, mypy and pytest on Windows and Linux CI, with checked tool versions. Use only in Python projects.
---

# Python stack

From the lessons of Ticket Router Evals (Nov 2026), a Python project with a Python Worker on
Cloudflare, and the versions checked in the process research. The Windows notes that apply to any
language (`write_text` and CRLF, `PYTHONIOENCODING`, `utf-8-sig`) are in `engineering-rules`,
section 7.

## Versions checked on 2026-11-24

From [the process research, section 8](../../docs/research/2026-11-24-process-research.md#8-toolchains-versions-as-of-2026-11-24).

| Tool | Version, date | Note |
|---|---|---|
| uv | 0.13.9, 2026-11-17 | `uv sync --locked` in CI; `uv audit` is a preview (Jun 2026) |
| Ruff | 0.17.6, 2026-11-19 | format, lint, and `S` rules (covers bandit) |
| mypy | 2.4.1, 2026-10-28 | the strict type gate |
| ty | 0.0.109, 2026-11-23 | beta, diagnostics unstable: not a gate |
| pyrefly | 1.5.0, 2026-11-19 | marked stable; optional |
| coverage.py | 7.17.5, 2026-11-23 | branch coverage, `fail_under` |
| diff-cover | 11.0.4, 2026-11-19 | coverage of changed lines; needs full git history in CI |
| pytest-randomly | 5.1.0, 2026-11-08 | random test order, seed printed |
| Hypothesis | 6.170.17, 2026-11-20 | property-based tests |
| mutmut | 3.8.1, 2026-10-28 | needs `fork`: Linux or WSL only; no "changed since main" mode |
| pre-commit | 4.7.0, 2026-10-13 | local feedback; CI stays the gate |
| pip-audit | 2.10.1, 2026-06-10 | stable vulnerability audit |
| trufflehog | 3.100.1, 2026-11-23 | active; gitleaks 8.30.1 has not released since 2026-03-21 |
| zizmor | 1.33.1, 2026-11-22 | GitHub Actions workflow security |
| Scorecard action | 2.6.0, 2026-11-19 | optional |
| Dependabot | built in | uv version updates (Mar 2025), uv security updates (Dec 2025) |

## Data and contracts
- **Split JSONL on `"\n"` only, and drop a trailing `"\r"`.** `str.splitlines()` also splits on
  U+2028, U+2029 and NEL, which JSON allows raw inside strings, so a valid record could load as
  two broken lines (caught in review).
- **Give a non-empty string a JSON Schema `pattern` of `\S`, and test that the published contract
  rejects what the code rejects.** Pydantic's exported schema accepted `"  "`, which the model
  rejects after stripping: a schema cannot strip.
- **Write invisible characters as escapes from a script, and check with `cat -A` or Ruff.** An
  editing tool wrote the escapes for U+2028 and U+FEFF into source files as the raw characters;
  Ruff's RUF001 caught two, and a byte-order mark passed unnoticed.

## Python Workers and model SDKs
- **Import at module level in a Python Worker; keep heavy SDKs out of Workers.** Imports inside a
  request handler cost up to 1.5 s of CPU for every new copy of the Worker, and importing Google's
  SDK was stopped at 1.9 s ("exceeded CPU time limit"). Module-level imports are snapshotted at
  deploy: a v3-sized call then used 18 ms typical.
- **Set a timeout on every model call.** Google's Python SDK has none by default: one free-tier
  call hung for 8 minutes.
- **Scripts that print model output call `sys.stdout.reconfigure(encoding="utf-8")`.** Printing
  Urdu crashed a script on the Windows console, whose default encoding cannot hold it.

## Tooling
- **Set `extend-exclude = ["*.md"]` under `[tool.ruff]` in `pyproject.toml`.** Ruff 0.17 also
  formats Python inside Markdown, and would have rewrapped a plan's snippets; code in docs is
  illustrative.
- **Check import resolution in a fresh interpreter started outside the repo, the way the installed
  command runs.** pytest puts the repo root first on `sys.path`: a test that the package imports
  from the repo passed even with a fake package of the same name placed ahead of it (OpenAI
  publishes a package named `evals`, the project's own name).
- **Install uv on Windows from the release zip:** download it, check it against its `.sha256`, and
  extract it to `~/.local/bin`. uv's PowerShell installer hung at 0 bytes on Windows PowerShell 5.1.
- **Read a template `.gitignore` against the repo's layout before relying on it.** GitHub's Python
  template ignores `/site` (MkDocs output), the folder where the project's website lived: nothing
  in it would have been committed.
