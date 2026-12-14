import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The ui-design skill's templates: a DESIGN.md skeleton in Google's design.md format and a
// Tailwind v4 theme whose scale namespaces are reset, so an off-scale class does not exist.

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (rel) => readFileSync(root + rel, "utf8").replace(/\r\n/g, "\n");

const DESIGN_SECTIONS = [
  "Overview",
  "Colors",
  "Typography",
  "Layout",
  "Elevation & Depth",
  "Shapes",
  "Components",
  "Do's and Don'ts",
  "Content & Copy",
  "Accessibility",
  "Definition of done",
  "Decisions",
];

// Tailwind v4.3's theme namespaces for the scales design §5.8a makes tokens (tailwindcss.com/docs/theme,
// read 2026-12-14). z-index and durations have no namespace; spacing is kept.
const RESET_NAMESPACES = [
  "color",
  "text",
  "radius",
  "shadow",
  "inset-shadow",
  "drop-shadow",
  "text-shadow",
  "font",
  "ease",
];

function frontMatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(match, "starts with a --- front matter block");
  return match[1];
}

test("the DESIGN.md template has the format's front matter", () => {
  const text = read("skills/ui-design/templates/DESIGN.md");
  assert.ok(text.startsWith("---\n"));
  const fm = frontMatter(text).split("\n");
  assert.ok(fm.includes("version: alpha"), "version: alpha");
  assert.ok(fm.some((line) => line.startsWith("name:")), "name:");
  assert.ok(
    fm.some(
      (line) =>
        line.trimStart().startsWith("#") &&
        line.includes("generated") &&
        line.includes("never edit by hand"),
    ),
    "a YAML comment saying the tokens are generated, never edit by hand",
  );
});

test("the DESIGN.md template has its sections in order", () => {
  const text = read("skills/ui-design/templates/DESIGN.md");
  const body = text.slice(text.indexOf("\n---\n", 4) + 5);
  const headings = body
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => line.slice(3).trim());
  assert.deepEqual(headings, DESIGN_SECTIONS);
});

test("the theme template resets each scale namespace", () => {
  const css = read("skills/ui-design/templates/theme.css");
  const blocks = css.match(/@theme\b[^{]*\{[^}]*\}/g) ?? [];
  assert.equal(blocks.length, 1, "exactly one @theme block");
  for (const ns of RESET_NAMESPACES) {
    assert.ok(blocks[0].includes(`--${ns}-*: initial;`), `--${ns}-*: initial; in @theme`);
  }
});

test("the theme template keeps Tailwind's spacing", () => {
  const css = read("skills/ui-design/templates/theme.css");
  assert.doesNotMatch(css, /--spacing-\*\s*:\s*initial/);
  assert.doesNotMatch(css, /--spacing\s*:\s*initial/);
});

// The ui-design skill itself: it links its templates, names the skills and agent it hands work
// to, pins the DESIGN.md linter, and holds design §5.8f's definition of done and the house style.

const skill = () => read("skills/ui-design/SKILL.md");

function sectionLines(text, heading) {
  const lines = text.split("\n");
  const start = lines.indexOf(heading);
  assert.notEqual(start, -1, `a "${heading}" heading`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return end === -1 ? rest : rest.slice(0, end);
}

test("ui-design links every template", () => {
  const text = skill();
  const templates = readdirSync(root + "skills/ui-design/templates");
  assert.ok(templates.length >= 4, "at least the four templates");
  for (const file of templates) {
    assert.ok(text.includes(`templates/${file}`), `names templates/${file}`);
  }
});

test("ui-design names the vendored and installed skills", () => {
  const text = skill();
  for (const name of [
    "web-interface-guidelines",
    "react-composition",
    "react-native-guidelines",
    "frontend-design",
    "design-reviewer",
  ]) {
    assert.ok(text.includes(name), name);
  }
});

test("ui-design pins the DESIGN.md linter", () => {
  assert.ok(skill().includes("@google/design.md@0.4.0"));
});

test("ui-design's definition of done has six items", () => {
  const items = sectionLines(skill(), "## Definition of done for a screen").filter((line) =>
    /^\d+\. /.test(line),
  );
  assert.deepEqual(
    items.map((line) => line.split(".")[0]),
    ["1", "2", "3", "4", "5", "6"],
  );
});

test("ui-design has a house style section", () => {
  const bullets = sectionLines(skill(), "## House style").filter((line) => line.startsWith("- "));
  assert.ok(bullets.length >= 14, `${bullets.length} bullets, expected at least 14`);
});
