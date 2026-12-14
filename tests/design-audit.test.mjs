import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  RULES,
  auditTree,
  compare,
  countText,
  main,
} from "../skills/ui-design/templates/design-audit.mjs";

const script = fileURLToPath(new URL("../skills/ui-design/templates/design-audit.mjs", import.meta.url));

const config = { roots: ["src"], uiDirs: ["src/components/ui"], tokenFiles: ["src/app/globals.css"] };

const zeros = () => Object.fromEntries(RULES.map((rule) => [rule.id, 0]));

// Counts one rule in a text, as if it sat at relPath.
const count = (rule, text, relPath = "src/app/page.tsx") => countText(relPath, text, config)[rule];

// Makes a temp project from { relPath: text } and an optional config (an object, or raw text).
function project(t, files, json) {
  const dir = mkdtempSync(path.join(tmpdir(), "design-audit-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [rel, text] of Object.entries(files)) {
    const full = path.join(dir, ...rel.split("/"));
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
  if (json !== undefined) {
    const text = typeof json === "string" ? json : `${JSON.stringify(json, null, 2)}\n`;
    writeFileSync(path.join(dir, "design-audit.json"), text);
  }
  return dir;
}

function run(dir, argv = []) {
  const lines = [];
  const code = main(argv, dir, (line) => lines.push(line));
  return { code, lines };
}

const readJson = (dir) => readFileSync(path.join(dir, "design-audit.json"), "utf8");

const twoButtons = { "src/a.tsx": "<button>a</button>\n<button>b</button>\n" };

test("there are nine rules, each with a global pattern", () => {
  assert.deepEqual(
    RULES.map((rule) => rule.id),
    [
      "arbitrary-text",
      "arbitrary-radius",
      "arbitrary-shadow",
      "hex-colour",
      "transition-all",
      "raw-button",
      "clickable-div",
      "numeric-font-size",
      "raw-pressable",
    ],
  );
  for (const rule of RULES) assert.ok(rule.pattern.global, rule.id);
});

test("countText gives every rule id", () => {
  assert.deepEqual(Object.keys(countText("src/a.tsx", "", config)), RULES.map((rule) => rule.id));
});

test("countText counts each rule and ignores its neighbours", () => {
  assert.equal(count("arbitrary-text", "text-[13px] text-[15px]"), 2);
  assert.equal(count("arbitrary-text", "text-sm"), 0);
  assert.equal(count("arbitrary-radius", "rounded-[10px] rounded-t-[6px]"), 2);
  assert.equal(count("arbitrary-radius", "rounded-xl"), 0);
  assert.equal(count("arbitrary-shadow", "shadow-[0_1px_2px_rgba(0,0,0,.1)]"), 1);
  assert.equal(count("arbitrary-shadow", "shadow-sm"), 0);
  assert.equal(count("hex-colour", 'bg-[#fff] style={{ color: "#1f1b21" }}'), 2);
  assert.equal(count("hex-colour", "&#123;"), 0);
  assert.equal(count("hex-colour", "#12"), 0);
  assert.equal(count("hex-colour", "shadow-[0_1px_#0001]"), 0);
  assert.equal(count("hex-colour", "color: #1f1b21;", "src/app/globals.css"), 0);
  assert.equal(count("transition-all", "transition-all"), 1);
  assert.equal(count("transition-all", "transition-colors"), 0);
  assert.equal(count("raw-button", '<button type="button">', "src/app/page.tsx"), 1);
  assert.equal(count("raw-button", '<button type="button">', "src/components/ui/button.tsx"), 0);
  assert.equal(count("raw-button", "<ButtonGroup>"), 0);
  assert.equal(count("clickable-div", '<div className="x" onClick={go}>'), 1);
  assert.equal(count("clickable-div", '<div\n  className="x"\n  onClick={go}>'), 1);
  assert.equal(count("clickable-div", '<div className="x">'), 0);
  assert.equal(count("numeric-font-size", "fontSize: 14"), 1);
  assert.equal(count("numeric-font-size", "fontSize: theme.text.body"), 0);
  assert.equal(count("raw-pressable", "<Pressable onPress={go}>", "src/screens/home.tsx"), 1);
  assert.equal(count("raw-pressable", "<Pressable onPress={go}>", "src/components/ui/press.tsx"), 0);
});

test("countText matches uiDirs and tokenFiles on any separator", () => {
  assert.equal(count("raw-button", "<button>", "src\\components\\ui\\button.tsx"), 0);
  assert.equal(count("hex-colour", "color: #1f1b21;", "src\\app\\globals.css"), 0);
});

test("countText counts nothing inside comments", () => {
  assert.equal(count("hex-colour", "// fixes #123"), 0);
  assert.equal(count("hex-colour", "/* see #1234 */"), 0);
  assert.equal(count("raw-button", "{/* <button>old</button> */}"), 0);
  assert.equal(count("hex-colour", "a { color: red; } /* #fff */", "src/app/x.css"), 0);
  // A URL's "//" is not a comment, and a line comment holding "/*" ends at its line.
  assert.equal(count("hex-colour", 'const u = "https://x.dev"; const c = "#fff";'), 1);
  assert.equal(count("hex-colour", '// a /* b\nconst c = "#fff";'), 1);
  // CSS has no line comments: "//" in url() is not one.
  assert.equal(count("hex-colour", "a { background: url(//cdn.x/y.png); color: #fff; }", "src/app/x.css"), 1);
});

const everything = [
  "text-[13px] rounded-[10px] shadow-[0_1px_2px_#000] bg-[#fff] transition-all",
  '<button type="button"> <div className="x" onClick={go}> fontSize: 14 <Pressable>',
].join("\n");

test("files named .test. or .spec., and other extensions, count nothing", () => {
  assert.ok(Object.values(countText("src/page.tsx", everything, config)).every((n) => n > 0));
  for (const rel of ["src/page.test.tsx", "src/page.spec.tsx", "src/notes.md"]) {
    assert.deepEqual(countText(rel, everything, config), zeros(), rel);
  }
});

test("auditTree sums files, skips node_modules, and matches uiDirs on any separator", (t) => {
  const dir = project(t, {
    "src/a.tsx": "<button>",
    "src/components/ui/b.tsx": "<button>",
    "src/node_modules/c.tsx": "<button>",
  });
  // Built with path.join, as a Windows checkout gives it; config keeps "/".
  assert.equal(auditTree(path.join(dir), config)["raw-button"], 1);
});

test("auditTree counts a file under two overlapping roots once", (t) => {
  const dir = project(t, { "src/a.tsx": "<button>", "src/app/b.tsx": "<button>" });
  assert.equal(auditTree(dir, { ...config, roots: ["src", "src/app"] })["raw-button"], 2);
});

test("compare sorts rises, falls, missing and unknown rules", () => {
  assert.deepEqual(compare({ a: 2, b: 1, c: 3 }, { a: 1, b: 2, d: 0 }), {
    rose: [{ rule: "a", from: 1, to: 2 }],
    fell: [{ rule: "b", from: 2, to: 1 }],
    missing: ["c"],
    unknown: ["d"],
  });
});

test("main: a rise fails", (t) => {
  const dir = project(t, twoButtons, { ...config, counts: { ...zeros(), "raw-button": 1 } });
  assert.deepEqual(run(dir), {
    code: 1,
    lines: ["design audit: raw-button rose from 1 to 2 (budget in design-audit.json)"],
  });
});

test("main: a fall passes and says to lock it in", (t) => {
  const dir = project(t, twoButtons, { ...config, counts: { ...zeros(), "raw-button": 3 } });
  assert.deepEqual(run(dir), {
    code: 0,
    lines: [
      'design audit: raw-button fell from 3 to 2; run "node design-audit.mjs --write" to lock it in',
      "design audit: 9 rules within budget",
    ],
  });
});

test("main: --write after a fall lowers counts and keeps the other keys", (t) => {
  const dir = project(t, twoButtons, { ...config, counts: { ...zeros(), "raw-button": 3 } });
  assert.deepEqual(run(dir, ["--write"]), { code: 0, lines: ["design audit: budget written"] });
  const expected = { ...config, counts: { ...zeros(), "raw-button": 2 } };
  assert.equal(readJson(dir), `${JSON.stringify(expected, null, 2)}\n`);
  assert.deepEqual(run(dir), { code: 0, lines: ["design audit: 9 rules within budget"] });
});

test("main: --write with a rise refuses and leaves the file unchanged", (t) => {
  const dir = project(t, twoButtons, { ...config, counts: { ...zeros(), "raw-button": 1 } });
  const before = readJson(dir);
  assert.deepEqual(run(dir, ["--write"]), {
    code: 1,
    lines: [
      "design audit: raw-button rose from 1 to 2 (budget in design-audit.json)",
      "design audit: not written, counts only fall",
    ],
  });
  assert.equal(readJson(dir), before);
});

test("main: no design-audit.json fails", (t) => {
  const dir = project(t, twoButtons);
  assert.deepEqual(run(dir), { code: 1, lines: ["design audit: no design-audit.json here"] });
});

test("main: unreadable JSON fails", (t) => {
  const dir = project(t, twoButtons, "{ roots: ");
  assert.deepEqual(run(dir), { code: 1, lines: ["design audit: design-audit.json is not valid JSON"] });
});

// Windows PowerShell 5.1's Set-Content -Encoding utf8 starts the file with a byte-order mark.
const BOM = String.fromCharCode(0xfeff);

test("main: a config that starts with a byte-order mark is read", (t) => {
  const json = `${BOM}${JSON.stringify({ ...config, counts: { ...zeros(), "raw-button": 2 } }, null, 2)}\n`;
  const dir = project(t, twoButtons, json);
  assert.deepEqual(run(dir), { code: 0, lines: ["design audit: 9 rules within budget"] });
});

test("main: --write on a config with a byte-order mark writes it without one", (t) => {
  const dir = project(t, twoButtons, `${BOM}${JSON.stringify(config, null, 2)}\n`);
  assert.deepEqual(run(dir, ["--write"]), { code: 0, lines: ["design audit: budget written"] });
  const expected = { ...config, counts: { ...zeros(), "raw-button": 2 } };
  assert.equal(readJson(dir), `${JSON.stringify(expected, null, 2)}\n`);
});

test("main: a root that is a file, not a folder, fails", (t) => {
  const dir = project(t, { src: "not a folder" }, config);
  assert.deepEqual(run(dir), { code: 1, lines: ["design audit: root src is not a folder"] });
});

test("main: a rule with no budget fails", (t) => {
  const counts = zeros();
  delete counts["clickable-div"];
  const dir = project(t, {}, { ...config, counts });
  mkdirSync(path.join(dir, "src"));
  assert.deepEqual(run(dir), {
    code: 1,
    lines: [
      'design audit: no budget for clickable-div; run "node design-audit.mjs --write" once to record today\'s counts',
    ],
  });
});

test("main: an unknown rule in the budget fails", (t) => {
  const dir = project(t, {}, { ...config, counts: { ...zeros(), "old-rule": 0 } });
  mkdirSync(path.join(dir, "src"));
  assert.deepEqual(run(dir), {
    code: 1,
    lines: ["design audit: unknown rule old-rule in design-audit.json"],
  });
});

test("main: the first --write records today's counts", (t) => {
  const dir = project(t, twoButtons, config);
  assert.deepEqual(run(dir, ["--write"]), { code: 0, lines: ["design audit: budget written"] });
  const expected = { ...config, counts: { ...zeros(), "raw-button": 2 } };
  assert.equal(readJson(dir), `${JSON.stringify(expected, null, 2)}\n`);
});

test("run directly, the script reports a missing config", (t) => {
  const dir = project(t, {});
  const result = spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "design audit: no design-audit.json here\n");
});
