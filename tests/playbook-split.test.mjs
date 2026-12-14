import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The split check: every line of the retired app-build-playbook skill, frozen in docs/archive/,
// is found verbatim in the skill its section moved to, or is accounted for (cut or reworded, with
// the reason) in docs/archive/playbook-split.json.

const root = fileURLToPath(new URL("..", import.meta.url));
const archivePath = path.join(root, "docs", "archive", "app-build-playbook.md");
const accountingPath = path.join(root, "docs", "archive", "playbook-split.json");

const ARCHIVE_SHA256 = "a2cb1fb55b505cc6521f9815fdeb947852b7987c0914683fec20aa9c97234602";

// Section key → the skill folder that must hold it. A `###` subsection without its own key goes
// where its `##` parent goes.
const SECTIONS = {
  "(preamble)": "engineering-rules",
  "1. How to work": "engineering-rules",
  "2. Keep the records honest": "engineering-rules",
  "3. Design for robustness": "engineering-rules",
  "4. Environments, releases, secrets": "engineering-rules",
  "5. Testing and debugging code": "engineering-rules",
  "8. Third-party services": "engineering-rules",
  "10. Dev machine (Windows) and Git": "engineering-rules",
  "12. Day-one checklist for a new project": "engineering-rules",
  "6. Design, browser and UI testing": "ui-design",
  "11. Stack notes": "stack-web-cloudflare",
  "11. Stack notes > Expo and React Native": "stack-expo",
  "7. LLM features": "llm-features",
  "9. Clients": "client-work",
};

function normalise(text) {
  return text.replace(/\r\n/g, "\n");
}

function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function sections(text) {
  const result = [];
  let current = { key: "(preamble)", parent: "(preamble)", lines: [] };
  result.push(current);
  let parent = "(preamble)";
  for (const line of normalise(text).split("\n")) {
    const h2 = /^## (.+)$/.exec(line);
    const h3 = /^### (.+)$/.exec(line);
    if (h2) {
      parent = h2[1].trim();
      current = { key: parent, parent, lines: [] };
      result.push(current);
    } else if (h3 && parent !== "(preamble)") {
      current = { key: `${parent} > ${h3[1].trim()}`, parent, lines: [] };
      result.push(current);
    }
    current.lines.push(line);
  }
  return result;
}

function targetOf(section) {
  return SECTIONS[section.key] ?? SECTIONS[section.parent];
}

function checked(lines) {
  return lines.filter((line) => {
    const t = line.trim();
    return t !== "" && t !== "---";
  });
}

function headingText(line) {
  const m = /^#+\s+(.*)$/.exec(line.trim());
  return m ? m[1].replace(/^\d+\.\s/, "").trim() : null;
}

function markdownFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownFiles(full));
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

const skillIndex = new Map();
function indexOf(skill) {
  if (!skillIndex.has(skill)) {
    const lines = new Set();
    const headings = new Set();
    for (const file of markdownFiles(path.join(root, "skills", skill))) {
      for (const line of normalise(readFileSync(file, "utf8")).split("\n")) {
        lines.add(line.trim());
        const h = headingText(line);
        if (h !== null) headings.add(h);
      }
    }
    skillIndex.set(skill, { lines, headings });
  }
  return skillIndex.get(skill);
}

function foundIn(skill, line) {
  const { lines, headings } = indexOf(skill);
  if (lines.has(line.trim())) return true;
  const h = headingText(line);
  return h !== null && headings.has(h);
}

const archive = () => readFileSync(archivePath, "utf8");
const accounting = () => JSON.parse(readFileSync(accountingPath, "utf8"));

test("the archive is the retired app-build-playbook", () => {
  assert.equal(sha256(normalise(archive())), ARCHIVE_SHA256);
});

test("normalise makes CRLF and LF hash the same", () => {
  assert.equal(sha256(normalise("a\r\nb\r\n")), sha256(normalise("a\nb\n")));
});

test("the archive parses into the preamble and 12 sections", () => {
  const parents = [...new Set(sections(archive()).map((s) => s.parent))];
  assert.deepEqual(parents, [
    "(preamble)",
    "1. How to work",
    "2. Keep the records honest",
    "3. Design for robustness",
    "4. Environments, releases, secrets",
    "5. Testing and debugging code",
    "6. Design, browser and UI testing",
    "7. LLM features",
    "8. Third-party services",
    "9. Clients",
    "10. Dev machine (Windows) and Git",
    "11. Stack notes",
    "12. Day-one checklist for a new project",
  ]);
});

test("every accounting entry is a line of the archive with a fate and a reason", () => {
  const archiveLines = new Set(normalise(archive()).split("\n").map((l) => l.trim()));
  for (const entry of accounting()) {
    assert.ok(archiveLines.has(entry.line), `not an archive line: ${entry.line}`);
    assert.ok(["cut", "reworded"].includes(entry.fate), `bad fate for: ${entry.line}`);
    assert.ok(typeof entry.reason === "string" && entry.reason.trim() !== "", `no reason for: ${entry.line}`);
    if (entry.fate === "reworded") {
      assert.ok(entry.where && existsSync(path.join(root, entry.where)), `no where for: ${entry.line}`);
    }
  }
});

test("each mapped skill exists", () => {
  for (const skill of new Set(Object.values(SECTIONS))) {
    assert.ok(existsSync(path.join(root, "skills", skill, "SKILL.md")), `skills/${skill}/SKILL.md`);
  }
});

test("every line of a mapped section is in its skill or accounted for", () => {
  const accounted = new Set(accounting().map((e) => e.line));
  for (const section of sections(archive())) {
    const target = targetOf(section);
    if (!target) continue;
    const lines = checked(section.lines);
    assert.ok(lines.length > 0, `${section.key} has no lines`);
    const missing = lines.filter((l) => !foundIn(target, l) && !accounted.has(l.trim()));
    assert.deepEqual(missing, [], `${section.key}: not in ${target} and not accounted for`);
  }
});

test("no accounting entry is stale", () => {
  const sectionOf = new Map();
  for (const section of sections(archive())) {
    for (const line of checked(section.lines)) sectionOf.set(line.trim(), section);
  }
  for (const entry of accounting()) {
    const section = sectionOf.get(entry.line);
    const target = section && targetOf(section);
    if (!target) continue;
    assert.ok(!foundIn(target, entry.line), `accounted for but found in ${target}: ${entry.line}`);
  }
});

test("every section of the archive is mapped", () => {
  const unmapped = sections(archive())
    .filter((s) => !targetOf(s))
    .map((s) => s.key);
  assert.deepEqual(unmapped, []);
});

test("the split checks all 502 lines", () => {
  const total = sections(archive()).reduce((sum, s) => sum + checked(s.lines).length, 0);
  assert.equal(total, 502);
});
