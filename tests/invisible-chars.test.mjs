import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

// An editing tool once wrote these escapes into files as the raw, invisible characters. In code a
// raw one also breaks silently: a tool that strips it turns /^<BOM>/ into /^/.
const INVISIBLE = /[\u2028\u2029\uFEFF\u200B]/;

function scriptsUnder(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...scriptsUnder(full));
    else if (entry.name.endsWith(".mjs")) out.push(full);
  }
  return out;
}

test("no hook or test script holds a raw invisible character", () => {
  const files = [...scriptsUnder(path.join(root, "hooks")), ...scriptsUnder(path.join(root, "tests"))];
  const offenders = files
    .filter((file) => INVISIBLE.test(readFileSync(file, "utf8")))
    .map((file) => path.relative(root, file).replaceAll("\\", "/"));
  assert.deepEqual(offenders, []);
});
