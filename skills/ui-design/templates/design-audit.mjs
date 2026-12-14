// Design audit: counts the design system's escape hatches and fails the build when any count rises.
//
// Copied from the dev-playbook plugin's ui-design templates. It needs only Node 24 or later, with
// no dependencies, and reads its settings and budget from design-audit.json beside it, at the
// project root.
//
// It counts, under `roots`: arbitrary Tailwind values for text size, radius and shadow; hex
// colours (outside `tokenFiles`); `transition-all`; numeric `fontSize:` values; and, outside
// `uiDirs`, raw `<button>`, `<Pressable>` and `<div onClick=…>` tags. Files named `.test.` or
// `.spec.` count nothing, as do comments, node_modules and build folders.
//
// Run it from the project root:
//   node design-audit.mjs           check today's counts against the budget (in CI)
//   node design-audit.mjs --write   record today's counts as the budget
//
// Counts only fall: a rise fails, a fall passes with a reminder to run --write, and --write
// refuses while any count is above its budget.
//
// The counts are regular expressions, not a parser, so they are stable rather than perfect: a
// `<div` whose earlier attribute holds an arrow function (`=>`) ends at that `>` and its
// `onClick=` is missed, and a "/*" or "//" inside a string is read as a comment. The budget
// needs only counts that move when the code does.

import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CONFIG_FILE = "design-audit.json";

const WEB = [".tsx", ".jsx", ".ts", ".js", ".css"];
const JSX = [".tsx", ".jsx"];
const SCRIPT = [".tsx", ".jsx", ".ts", ".js"];

export const RULES = [
  { id: "arbitrary-text", pattern: /(?<!\w)text-\[/g, extensions: WEB, outsideUiOnly: false, skipTokenFiles: false },
  {
    id: "arbitrary-radius",
    pattern: /(?<!\w)rounded(?:-[a-z]{1,2})?-\[/g,
    extensions: WEB,
    outsideUiOnly: false,
    skipTokenFiles: false,
  },
  { id: "arbitrary-shadow", pattern: /(?<!\w)shadow-\[/g, extensions: WEB, outsideUiOnly: false, skipTokenFiles: false },
  {
    id: "hex-colour",
    pattern: /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g,
    extensions: WEB,
    outsideUiOnly: false,
    skipTokenFiles: true,
  },
  {
    id: "transition-all",
    pattern: /(?<![\w-])transition-all(?![\w-])/g,
    extensions: WEB,
    outsideUiOnly: false,
    skipTokenFiles: false,
  },
  { id: "raw-button", pattern: /<button(?![\w-])/g, extensions: JSX, outsideUiOnly: true, skipTokenFiles: false },
  {
    id: "clickable-div",
    pattern: /<div(?![\w-])[^>]*?\bonClick=/g,
    extensions: JSX,
    outsideUiOnly: true,
    skipTokenFiles: false,
  },
  {
    id: "numeric-font-size",
    pattern: /\bfontSize\s*:\s*\d/g,
    extensions: SCRIPT,
    outsideUiOnly: false,
    skipTokenFiles: false,
  },
  { id: "raw-pressable", pattern: /<Pressable(?![\w-])/g, extensions: JSX, outsideUiOnly: true, skipTokenFiles: false },
];

const SKIP_DIRS = new Set(["node_modules", ".git", ".next", ".open-next", ".expo", "dist", "build", "coverage"]);

const EXTENSIONS = new Set(RULES.flatMap((rule) => rule.extensions));

// A path relative to the root, with "/" separators and no leading "./" or trailing "/".
function normalise(relPath) {
  return relPath.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "").replace(/\/+$/, "");
}

// Comments ship nothing, so they count nothing: a "fixes #123" note is not a colour. One pass, so
// the leftmost comment wins. A "//" after ":" is a URL; CSS has no line comments.
const SCRIPT_COMMENT = /\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g;
const CSS_COMMENT = /\/\*[\s\S]*?\*\//g;

function stripComments(text, ext) {
  return text.replace(ext === ".css" ? CSS_COMMENT : SCRIPT_COMMENT, " ");
}

function zeros() {
  return Object.fromEntries(RULES.map((rule) => [rule.id, 0]));
}

export function countText(relPath, text, config) {
  const counts = zeros();
  const rel = normalise(relPath);
  const name = path.posix.basename(rel);
  if (name.includes(".test.") || name.includes(".spec.")) return counts;
  const ext = path.posix.extname(name);
  const inUi = config.uiDirs.map(normalise).some((dir) => rel === dir || rel.startsWith(`${dir}/`));
  const isToken = config.tokenFiles.map(normalise).includes(rel);
  const code = stripComments(text, ext);
  for (const rule of RULES) {
    if (!rule.extensions.includes(ext)) continue;
    if (rule.outsideUiOnly && inUi) continue;
    if (rule.skipTokenFiles && isToken) continue;
    counts[rule.id] = code.match(rule.pattern)?.length ?? 0;
  }
  return counts;
}

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* files(full);
    } else if (entry.isFile() && EXTENSIONS.has(path.extname(entry.name))) {
      yield full;
    }
  }
}

export function auditTree(root, config) {
  const totals = zeros();
  const seen = new Set(); // overlapping roots ("src" and "src/app") count a file once
  for (const start of config.roots) {
    const dir = path.join(root, start);
    if (!existsSync(dir)) continue;
    for (const file of files(dir)) {
      if (seen.has(file)) continue;
      seen.add(file);
      const counts = countText(path.relative(root, file), readFileSync(file, "utf8"), config);
      for (const id of Object.keys(totals)) totals[id] += counts[id];
    }
  }
  return totals;
}

export function compare(counts, budget) {
  const result = { rose: [], fell: [], missing: [], unknown: [] };
  for (const [rule, to] of Object.entries(counts)) {
    if (!Object.hasOwn(budget, rule)) {
      result.missing.push(rule);
      continue;
    }
    const from = budget[rule];
    if (to > from) result.rose.push({ rule, from, to });
    else if (to < from) result.fell.push({ rule, from, to });
  }
  for (const rule of Object.keys(budget)) {
    if (!Object.hasOwn(counts, rule)) result.unknown.push(rule);
  }
  return result;
}

const isList = (value) => Array.isArray(value) && value.every((item) => typeof item === "string");

const isBudget = (value) =>
  value === undefined ||
  (value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.values(value).every((n) => Number.isInteger(n) && n >= 0));

export function main(argv, cwd, print) {
  const file = path.join(cwd, CONFIG_FILE);
  let raw;
  try {
    raw = readFileSync(file, "utf8");
  } catch {
    print(`design audit: no ${CONFIG_FILE} here`);
    return 1;
  }
  // A byte-order mark (Windows PowerShell 5.1 writes one) is not JSON; --write leaves it out.
  if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
  let config;
  try {
    config = JSON.parse(raw);
  } catch {
    print(`design audit: ${CONFIG_FILE} is not valid JSON`);
    return 1;
  }
  if (
    config === null ||
    typeof config !== "object" ||
    !isList(config.roots) ||
    config.roots.length === 0 ||
    !isList(config.uiDirs) ||
    !isList(config.tokenFiles) ||
    !isBudget(config.counts)
  ) {
    print(
      `design audit: ${CONFIG_FILE} needs "roots" (at least one folder), "uiDirs" and "tokenFiles" as lists of paths, and "counts" as whole numbers`,
    );
    return 1;
  }
  let rootsOk = true;
  for (const root of config.roots) {
    const dir = path.join(cwd, root);
    if (!existsSync(dir)) print(`design audit: root ${root} not found`);
    else if (!statSync(dir).isDirectory()) print(`design audit: root ${root} is not a folder`);
    else continue;
    rootsOk = false;
  }
  if (!rootsOk) return 1;

  const counts = auditTree(cwd, config);
  const { rose, fell, missing, unknown } = compare(counts, config.counts ?? {});
  const riseLines = rose.map(
    ({ rule, from, to }) => `design audit: ${rule} rose from ${from} to ${to} (budget in ${CONFIG_FILE})`,
  );

  if (argv.includes("--write")) {
    if (rose.length > 0) {
      for (const line of riseLines) print(line);
      print("design audit: not written, counts only fall");
      return 1;
    }
    writeFileSync(file, `${JSON.stringify({ ...config, counts }, null, 2)}\n`);
    print("design audit: budget written");
    return 0;
  }

  for (const line of riseLines) print(line);
  for (const { rule, from, to } of fell) {
    print(`design audit: ${rule} fell from ${from} to ${to}; run "node design-audit.mjs --write" to lock it in`);
  }
  for (const rule of missing) {
    print(
      `design audit: no budget for ${rule}; run "node design-audit.mjs --write" once to record today's counts`,
    );
  }
  for (const rule of unknown) print(`design audit: unknown rule ${rule} in ${CONFIG_FILE}`);
  if (rose.length > 0 || missing.length > 0 || unknown.length > 0) return 1;
  print(`design audit: ${RULES.length} rules within budget`);
  return 0;
}

// Run directly (not imported): compare by real path, as Node resolves the entry module.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2), process.cwd(), (line) => console.log(line));
}
