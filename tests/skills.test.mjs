import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

// Reads the YAML front matter's single-line `key: value` pairs, unquoting quoted values.
function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  assert.ok(m, "the file starts with front matter");
  const fields = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let value = kv[2].trim();
    if (/^".*"$/.test(value)) value = JSON.parse(value);
    else if (/^'.*'$/.test(value)) value = value.slice(1, -1).replace(/''/g, "'");
    fields[kv[1]] = value;
  }
  return fields;
}

const skillDirs = readdirSync(path.join(root, "skills"), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

test("the dev-process skill exists", () => {
  assert.ok(skillDirs.includes("dev-process"));
});

test("the engineering-rules skill exists", () => {
  assert.ok(skillDirs.includes("engineering-rules"));
});

test("the ui-design skill exists", () => {
  assert.ok(skillDirs.includes("ui-design"));
});

test("the stack-web-cloudflare and stack-expo skills exist", () => {
  assert.ok(skillDirs.includes("stack-web-cloudflare"));
  assert.ok(skillDirs.includes("stack-expo"));
});

test("the llm-features and client-work skills exist", () => {
  assert.ok(skillDirs.includes("llm-features"));
  assert.ok(skillDirs.includes("client-work"));
});

test("the stack-python skill exists", () => {
  assert.ok(skillDirs.includes("stack-python"));
});

test("the web-interface-guidelines skill exists", () => {
  assert.ok(skillDirs.includes("web-interface-guidelines"));
});

test("the react-composition and react-native-guidelines skills exist", () => {
  assert.ok(skillDirs.includes("react-composition"));
  assert.ok(skillDirs.includes("react-native-guidelines"));
});

const stackPacks = ["stack-web-cloudflare", "stack-expo", "stack-python"];

test("stack packs say when their versions were checked", () => {
  for (const pack of stackPacks) {
    const text = readFileSync(path.join(root, "skills", pack, "SKILL.md"), "utf8");
    assert.match(text, /Versions checked on \d{4}-\d{2}-\d{2}/, pack);
  }
});

// An editing tool once wrote these escapes into files as the raw, invisible characters.
const INVISIBLE = /[\u2028\u2029\ufeff\u200b]/;

function markdownUnder(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownUnder(full));
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

test("no skill holds a raw invisible character", () => {
  const offenders = markdownUnder(path.join(root, "skills")).filter((file) =>
    INVISIBLE.test(readFileSync(file, "utf8")),
  );
  assert.deepEqual(offenders, []);
});

for (const name of skillDirs) {
  const file = path.join(root, "skills", name, "SKILL.md");
  const text = () => readFileSync(file, "utf8");

  test(`${name}: front matter names the folder and has a description`, () => {
    const fm = frontMatter(text());
    assert.equal(fm.name, name);
    assert.ok(fm.description && fm.description.length > 0);
  });

  test(`${name}: description and when_to_use fit in 1,536 characters`, () => {
    const fm = frontMatter(text());
    const length = fm.description.length + (fm.when_to_use ?? "").length;
    assert.ok(length <= 1536, `${length} characters`);
  });

  test(`${name}: description says when it loads`, () => {
    assert.match(frontMatter(text()).description, /\bUse (only )?(when|in)\b/);
  });

  test(`${name}: at most 300 lines`, () => {
    const lines = text().replace(/\n$/, "").split("\n").length;
    assert.ok(lines <= 300, `${lines} lines`);
  });
}

const devProcess = () => readFileSync(path.join(root, "skills", "dev-process", "SKILL.md"), "utf8");

const engineSkills = [
  "brainstorming",
  "writing-plans",
  "executing-plans",
  "test-driven-development",
  "systematic-debugging",
  "verification-before-completion",
  "requesting-code-review",
  "receiving-code-review",
  "finishing-a-development-branch",
];

for (const skill of engineSkills) {
  test(`dev-process names ${skill}`, () => {
    assert.match(devProcess(), new RegExp(`\\b${skill}\\b`));
  });
}

test("dev-process states both trailers", () => {
  assert.ok(devProcess().includes("Test-First: characterisation"));
  assert.ok(devProcess().includes("Test-Change:"));
});

test("dev-process points to the plan template, which exists", () => {
  assert.ok(devProcess().includes("references/plan-template.md"));
  assert.ok(existsSync(path.join(root, "skills", "dev-process", "references", "plan-template.md")));
});

test("dev-process names the code-intelligence plugins", () => {
  assert.match(devProcess(), /\bpyright-lsp\b/);
  assert.match(devProcess(), /\btypescript-lsp\b/);
});

const agentFiles = readdirSync(path.join(root, "agents")).filter((f) => f.endsWith(".md"));

test("the conflict-reviewer agent exists", () => {
  assert.ok(agentFiles.includes("conflict-reviewer.md"));
});

for (const file of agentFiles) {
  test(`agent ${file} has a name, a description and tools`, () => {
    const fm = frontMatter(readFileSync(path.join(root, "agents", file), "utf8"));
    assert.equal(fm.name, file.replace(/\.md$/, ""));
    assert.ok(fm.description);
    assert.ok(fm.tools);
  });
}

test("conflict-reviewer can only read", () => {
  const fm = frontMatter(readFileSync(path.join(root, "agents", "conflict-reviewer.md"), "utf8"));
  assert.equal(fm.tools, "Read, Grep, Glob");
});

// Every skill's and agent's description and when_to_use load on every request.
test("descriptions fit the always-on budget", () => {
  const files = [
    ...skillDirs.map((name) => path.join(root, "skills", name, "SKILL.md")),
    ...agentFiles.map((file) => path.join(root, "agents", file)),
  ];
  let total = 0;
  for (const file of files) {
    const fm = frontMatter(readFileSync(file, "utf8"));
    total += (fm.description ?? "").length + (fm.when_to_use ?? "").length;
  }
  assert.ok(total <= 2800, `${total} characters`);
});

test("no skill or agent names app-build-playbook", () => {
  const files = [...markdownUnder(path.join(root, "skills")), ...markdownUnder(path.join(root, "agents"))];
  const offenders = files.filter((file) => readFileSync(file, "utf8").includes("app-build-playbook"));
  assert.deepEqual(offenders, []);
});

const playbookSkills = [
  "engineering-rules",
  "ui-design",
  "llm-features",
  "client-work",
  "stack-python",
  "stack-web-cloudflare",
  "stack-expo",
];

test("dev-process names each playbook skill", () => {
  const missing = playbookSkills.filter((skill) => !new RegExp(`\\b${skill}\\b`).test(devProcess()));
  assert.deepEqual(missing, []);
});

// design-reviewer reviews UI branches. It needs Bash for the Playwright CLI, and an agent's tools
// cannot scope Bash, so it must at least have no tool that edits files.
const designReviewer = () => readFileSync(path.join(root, "agents", "design-reviewer.md"), "utf8");

test("the design-reviewer agent exists", () => {
  assert.ok(agentFiles.includes("design-reviewer.md"));
});

test("design-reviewer cannot edit files", () => {
  assert.equal(frontMatter(designReviewer()).tools, "Read, Grep, Glob, Bash");
});

test("design-reviewer caps screenshots and grades findings", () => {
  const body = designReviewer();
  for (const text of [
    "six",
    "Blocker",
    "High",
    "Medium",
    "Nit",
    "${CLAUDE_PLUGIN_ROOT}/skills/web-interface-guidelines/guidelines.md",
  ]) {
    assert.ok(body.includes(text), text);
  }
});

// A project with no suite is a High finding and a native screen has no URL, so neither may stop
// the review before it starts: the caller answers "none", and only the base, the head or the
// DESIGN.md path missing stops it.
test("design-reviewer goes on without a suite or a URL", () => {
  const body = designReviewer();
  const input = body.slice(body.indexOf("**Input.**"), body.indexOf("**Bash, read only.**"));
  assert.ok(input.includes('the base URL of a running app, or "none"'), "the URL may be none");
  assert.ok(input.includes('browser-check command, or "none"'), "the suite may be none");
  assert.ok(
    input.includes("If the base, the head or the DESIGN.md path is missing, say which in one line and stop."),
    "stops only without the base, the head or DESIGN.md",
  );
  assert.ok(!input.includes("If any of these is missing"), "no stop on any missing input");
});

test("dev-process asks for design-reviewer on UI branches", () => {
  assert.match(devProcess(), /\bdesign-reviewer\b/);
});

test("THIRD_PARTY_NOTICES.md credits OneRedOak's design review", () => {
  const notices = readFileSync(path.join(root, "THIRD_PARTY_NOTICES.md"), "utf8");
  assert.ok(notices.includes("OneRedOak/claude-code-workflows"));
  assert.ok(notices.includes("29a34c725313c7621f426f838ed31cf482473fb4"));
});
