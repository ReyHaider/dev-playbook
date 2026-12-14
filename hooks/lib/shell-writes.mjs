// A heuristic, documented as one: finds shell and PowerShell commands that write to a protected
// path. It does not follow `cd` or scripts that write files; CI is the backstop for those.
import { statSync } from "node:fs";
import path from "node:path";
import { toProjectRelative } from "./paths.mjs";

const MAX_DEPTH = 3;
// After a backslash outside quotes, these are a POSIX escape (a literal character); after any
// other character the backslash is a Windows path separator.
const ESCAPABLE = new Set([" ", "\t", ";", "&", "|", "<", ">", "(", ")", "{", "}", '"', "'", "$", "`", "!"]);

// Splits a command line into words and operators. Quotes are removed and backslashes become "/",
// so Windows and POSIX paths compare alike. Brackets and braces separate commands, so a write
// inside a subshell, a group or a PowerShell block is its own command.
function lex(command) {
  const tokens = [];
  let word = null;
  const add = (s) => {
    word = (word ?? "") + s;
  };
  const flush = () => {
    if (word !== null) tokens.push({ type: "word", value: word });
    word = null;
  };
  const op = (value) => {
    flush();
    tokens.push({ type: "op", value });
  };
  const n = command.length;
  let i = 0;
  while (i < n) {
    const c = command[i];
    const next = command[i + 1];
    if (c === "'") {
      const end = command.indexOf("'", i + 1);
      const stop = end === -1 ? n : end;
      add(command.slice(i + 1, stop).replace(/\\/g, "/"));
      i = stop + 1;
    } else if (c === '"') {
      let j = i + 1;
      let s = "";
      while (j < n && command[j] !== '"') {
        if ((command[j] === "\\" || command[j] === "`") && command[j + 1] === '"') {
          s += '"';
          j += 2;
        } else {
          s += command[j] === "\\" ? "/" : command[j];
          j += 1;
        }
      }
      add(s);
      i = j + 1;
    } else if (c === "\\") {
      if (next !== undefined && ESCAPABLE.has(next)) {
        add(next);
        i += 2;
      } else {
        add("/");
        i += 1;
      }
    } else if (c === "{" && word?.endsWith("$")) {
      // ${NAME} stays part of the word.
      const end = command.indexOf("}", i);
      const stop = end === -1 ? n : end + 1;
      add(command.slice(i, stop));
      i = stop;
    } else if (c === " " || c === "\t" || c === "\r") {
      flush();
      i += 1;
    } else if (c === "\n" || c === ";" || c === "(" || c === ")" || c === "{" || c === "}") {
      op(";");
      i += 1;
    } else if (c === "&" && next === "&") {
      op("&&");
      i += 2;
    } else if (c === "|" && next === "|") {
      op("||");
      i += 2;
    } else if (c === "|") {
      op("|");
      i += 1;
    } else if (c === ">" || (c === "&" && next === ">")) {
      // A descriptor written just before ">" (2>, 1>) belongs to the operator.
      if (word !== null && /^\d$/.test(word)) word = null;
      else flush();
      let j = c === "&" ? i + 2 : i + 1;
      if (command[j] === ">" || command[j] === "|") j += 1;
      if (command[j] === "&") {
        // >&1 duplicates a descriptor; it writes no file.
        j += 1;
        while (j < n && /[\d-]/.test(command[j])) j += 1;
      } else {
        tokens.push({ type: "redirect" });
      }
      i = j;
    } else if (c === "&") {
      op("&");
      i += 1;
    } else if (c === "<") {
      flush();
      tokens.push({ type: "read" });
      i += next === "<" ? 2 : 1;
    } else {
      add(c);
      i += 1;
    }
  }
  flush();
  return tokens;
}

// Groups tokens into simple commands: their words, and the files they redirect output to.
function segments(tokens) {
  const out = [];
  let current = { words: [], targets: [] };
  let pending = null;
  for (const t of tokens) {
    if (t.type === "op") {
      out.push(current);
      current = { words: [], targets: [] };
      pending = null;
    } else if (t.type === "redirect" || t.type === "read") {
      pending = t.type;
    } else {
      if (pending === "redirect") current.targets.push(t.value);
      else if (pending !== "read") current.words.push(t.value);
      pending = null;
    }
  }
  out.push(current);
  return out;
}

// Words that start a command without being one.
const PREFIXES = new Set([
  "sudo", "env", "command", "builtin", "nohup", "time", "exec", "xargs",
  "if", "then", "else", "elif", "do", "while", "until", "!",
]);
// These delete their arguments: a folder that holds a protected path counts too.
const REMOVE = new Set(["rm", "rmdir", "unlink", "remove-item", "ri", "del", "erase", "rd"]);
// These write the file named by each argument.
const WRITE = new Set([
  "truncate", "touch", "tee", "tee-object", "clear-content", "clc", "new-item", "ni",
  "set-content", "sc", "add-content", "ac", "out-file",
]);
// These move every argument but the last into the last; that copy only the last.
const MOVE = new Set(["mv", "move", "move-item", "mi"]);
const COPY = new Set(["cp", "copy", "copy-item", "cpi"]);
// PowerShell's -Destination, or a prefix of it such as -Dest, with its value next or after ":".
const DESTINATION = /^-(des[a-z]*)(?::(.*))?$/i;
const GIT_WRITES = new Set(["checkout", "restore", "rm", "mv", "clean"]);
// The options of `uv run` that take the next word as their value (uv 0.13), so the command after
// them is found: `uv run --with rich python ...` runs python, not rich.
const UV_RUN_VALUES = new Set([
  "--extra", "--no-extra", "--group", "--no-group", "--only-group", "--no-editable-package",
  "--env-file", "--with", "--with-editable", "--with-requirements", "--package", "--python-platform",
  "--index", "--default-index", "--index-url", "--extra-index-url", "--find-links",
  "--index-strategy", "--keyring-provider", "--upgrade-package", "--upgrade-group", "--resolution",
  "--prerelease", "--prerelease-package", "--fork-strategy", "--exclude-newer",
  "--exclude-newer-package", "--no-sources-package", "--reinstall-package", "--link-mode",
  "--config-setting", "--config-settings-package", "--no-build-isolation-package",
  "--no-build-package", "--no-binary-package", "--cache-dir", "--refresh-package", "--python",
  "--color", "--allow-insecure-host", "--directory", "--project", "--config-file",
]);
// Short options that take a value: -w, -i, -f, -P, -C and -p, alone or last in a group.
const UV_RUN_SHORT_VALUE = /^-[A-Za-z]*[wifPCp]$/;
const uvRunValue = (flag) => UV_RUN_VALUES.has(flag) || UV_RUN_SHORT_VALUE.test(flag);
const noValue = () => false;
const PYTHON = /^(python[\d.]*|py)$/;
const CODE_WRITES = /write|append|unlink|rmtree|rmSync|\.rm\(|remove\(|rename|move\(/;
// Writing to standard output or error writes no file.
const STREAM_WRITE = /\b(?:sys|process)\.(?:stdout|stderr)(?:\.buffer)?\.write\w*/g;
// A copy writes only its second argument: shutil.copy, copy2, copyfile and copytree in Python,
// copyFile, copyFileSync, cp and cpSync in Node. Groups 1 to 3 hold a literal source, 4 to 6 the
// destination.
const COPY_CALL = /\b(?:copy\w*|cp(?:Sync)?)\(\s*(?:'([^']*)'|"([^"]*)"|`([^`]*)`|[^,()'"`]+)\s*,\s*(?:'([^']*)'|"([^"]*)"|`([^`]*)`)/g;
const OPEN_FOR_WRITE = /open\(\s*[^,()]+,\s*(?:mode\s*=\s*)?['"][rbt]*[wax+]|\.open\(\s*['"][rbt]*[wax+]/;
const STRING_LITERAL = /'([^']*)'|"([^"]*)"|`([^`]*)`/g;

const commandName = (word) => word.split("/").pop().replace(/\.exe$/i, "").toLowerCase();
const plain = (args) => args.filter((a) => !a.startsWith("-"));

// ctx is {rules, projectDir, cwd}: cwd is the folder the command runs in, where relative paths start.
function relative(candidate, { projectDir, cwd }) {
  const expanded = candidate.replace(
    /^(\$\{CLAUDE_PROJECT_DIR\}|\$CLAUDE_PROJECT_DIR|\$env:CLAUDE_PROJECT_DIR)(?=\/|$)/i,
    () => projectDir.replace(/\\/g, "/"),
  );
  const rel = toProjectRelative(projectDir, expanded, cwd);
  if (rel === null) return null;
  const clean = rel.replace(/\/+$/, "");
  return clean === "." ? "" : clean;
}

// The rule the candidate path breaks, if any. With `tree`, a folder (or the root) that holds a
// protected path counts as well, for commands that delete, move or restore whole folders.
function hit(candidate, ctx, tree) {
  const rel = relative(candidate, ctx);
  if (rel === null) return null;
  const rule = ctx.rules.find((r) => (rel !== "" && r.match(rel)) || (tree && r.under(rel)));
  return rule ? { path: rel === "" ? "." : rel, rule: rule.rule } : null;
}

function firstHit(candidates, ctx, tree = false) {
  for (const c of candidates) {
    const found = hit(c, ctx, tree);
    if (found) return found;
  }
  return null;
}

// A copy or move's sources and its destination. A named -Destination may stand anywhere, even
// before the sources; otherwise the last path is the destination.
function copyArgs(args) {
  for (let i = 0; i < args.length; i++) {
    const m = DESTINATION.exec(args[i]);
    if (!m || !"destination".startsWith(m[1].toLowerCase())) continue;
    const inline = m[2] !== undefined;
    const rest = [...args.slice(0, i), ...args.slice(i + (inline ? 1 : 2))];
    return { dest: inline ? m[2] : args[i + 1], sources: plain(rest) };
  }
  const paths = plain(args);
  if (paths.length < 2) return { dest: undefined, sources: paths };
  return { dest: paths.at(-1), sources: paths.slice(0, -1) };
}

// The files a copy or move writes: into a folder, each source keeps its name there.
function destinations(dest, sources, ctx) {
  const rel = relative(dest, ctx);
  let folder = dest.endsWith("/") || rel === "";
  if (!folder && rel !== null) {
    try {
      folder = statSync(path.join(ctx.projectDir, rel)).isDirectory();
    } catch {
      folder = false;
    }
  }
  if (!folder || sources.length === 0) return [dest];
  return sources.map((s) => `${dest.replace(/\/+$/, "")}/${s.replace(/\/+$/, "").split("/").pop()}`);
}

// Inline code that mentions a protected path in a string literal and writes something, or that
// copies onto a protected path.
function codeHit(code, ctx) {
  const writes = code.replace(STREAM_WRITE, "");
  if (CODE_WRITES.test(writes) || OPEN_FOR_WRITE.test(writes)) {
    const literals = [...code.matchAll(STRING_LITERAL)].map((m) => m[1] ?? m[2] ?? m[3]);
    const found = firstHit(literals, ctx);
    if (found) return found;
  }
  for (const m of code.matchAll(COPY_CALL)) {
    const source = m[1] ?? m[2] ?? m[3];
    const found = firstHit(destinations(m[4] ?? m[5] ?? m[6], source === undefined ? [] : [source], ctx), ctx);
    if (found) return found;
  }
  return null;
}

function analyse(words, ctx, depth) {
  let w = words;
  for (;;) {
    while (w.length > 0 && /^[A-Za-z_]\w*=/.test(w[0])) w = w.slice(1);
    if (w.length === 0) return null;
    const name = commandName(w[0]);
    let takesValue = noValue;
    if (PREFIXES.has(name)) w = w.slice(1);
    else if (name === "uv" && w[1] === "run") {
      w = w.slice(2);
      takesValue = uvRunValue;
    } else break;
    while (w.length > 0 && w[0].startsWith("-")) w = w.slice(takesValue(w[0]) ? 2 : 1);
  }
  const name = commandName(w[0]);
  const args = w.slice(1);
  const paths = plain(args);

  if (REMOVE.has(name)) return firstHit(paths, ctx, true);
  if (WRITE.has(name)) return firstHit(paths, ctx);
  if (MOVE.has(name) || COPY.has(name)) {
    const { dest, sources } = copyArgs(args);
    const moved = MOVE.has(name) ? firstHit(sources, ctx, true) : null;
    if (moved || dest === undefined) return moved;
    return firstHit(destinations(dest, sources, ctx), ctx);
  }
  if (name === "sed" || name === "perl") {
    const inPlace = args.some((a) => /^-[^-]*i/.test(a) || a === "--in-place" || a.startsWith("--in-place="));
    return inPlace ? firstHit(paths, ctx) : null;
  }
  if (name === "git") {
    const sub = args.findIndex((a) => GIT_WRITES.has(a));
    if (sub === -1) return null;
    const targets = plain(args.slice(sub + 1));
    // git clean with no path cleans the whole tree.
    if (args[sub] === "clean" && targets.length === 0) targets.push(".");
    return firstHit(targets, ctx, true);
  }
  if (PYTHON.test(name) || name === "node") {
    const flag = args.findIndex((a) => (PYTHON.test(name) ? a === "-c" : a === "-e" || a === "--eval"));
    return flag === -1 || flag + 1 >= args.length ? null : codeHit(args[flag + 1], ctx);
  }
  if (depth < MAX_DEPTH) {
    let inner = null;
    if (["bash", "sh", "zsh"].includes(name)) {
      const flag = args.findIndex((a) => /^-[a-z]*c$/.test(a));
      if (flag !== -1) inner = args[flag + 1] ?? null;
    } else if (name === "cmd") {
      const flag = args.findIndex((a) => /^\/[ck]$/i.test(a));
      if (flag !== -1) inner = args.slice(flag + 1).join(" ");
    } else if (name === "powershell" || name === "pwsh") {
      const flag = args.findIndex((a) => /^-(c|command)$/i.test(a));
      if (flag !== -1) inner = args.slice(flag + 1).join(" ");
    }
    if (inner) return scan(inner, ctx, depth + 1);
  }
  return null;
}

function scan(command, ctx, depth) {
  for (const segment of segments(lex(command))) {
    const found = firstHit(segment.targets, ctx) ?? analyse(segment.words, ctx, depth);
    if (found) return found;
  }
  return null;
}

// The first protected path the command writes, as {path, rule}, or null. cwd is the folder the
// command runs in.
export function findProtectedWrite(command, rules, projectDir, cwd = projectDir) {
  if (!command || rules.length === 0) return null;
  return scan(command, { rules, projectDir, cwd }, 0);
}
