import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Vendored skills: our SKILL.md wraps an upstream file copied unchanged as guidelines.md. Each is
// pinned here by its source, commit and the SHA-256 of its LF text, and listed in the notices.

const root = fileURLToPath(new URL("..", import.meta.url));

const VENDORED = [
  {
    skill: "web-interface-guidelines",
    source: "github.com/vercel-labs/web-interface-guidelines",
    path: "command.md",
    commit: "434b7f91364665f2f733b310ec54809bf8f37937",
    sha256: "d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234",
    licenceFile: "LICENSE",
  },
  {
    skill: "react-composition",
    source: "github.com/vercel-labs/agent-skills",
    path: "skills/composition-patterns/REFERENCE.md",
    commit: "18e8440f8e9eebe072fe1617bf19af957e942a97",
    sha256: "89e3ddd58fcf99a53a50e25dfd21b8cde1be5f10b7df6bacd3dfa6796932f516",
    licenceFile: null,
  },
  {
    skill: "react-native-guidelines",
    source: "github.com/vercel-labs/agent-skills",
    path: "skills/react-native-skills/REFERENCE.md",
    commit: "18e8440f8e9eebe072fe1617bf19af957e942a97",
    sha256: "72996343b8260800fbeb9af63ddaed91f14b65dc547e0922f9f8e9bd72076cbf",
    licenceFile: null,
  },
];

// Hashes the text with CRLF turned into LF, so a CRLF checkout hashes the same.
function sha256Lf(text) {
  return createHash("sha256").update(text.replace(/\r\n/g, "\n"), "utf8").digest("hex");
}

const read = (...parts) => readFileSync(path.join(root, ...parts), "utf8");

test("sha256Lf hashes CRLF text as its LF form", () => {
  assert.equal(sha256Lf("a\r\nb\r\n"), sha256Lf("a\nb\n"));
  assert.equal(
    sha256Lf("a\nb\n"),
    createHash("sha256").update("a\nb\n", "utf8").digest("hex"),
  );
});

for (const entry of VENDORED) {
  const { skill } = entry;

  test(`${skill}: guidelines.md matches its pinned hash`, () => {
    assert.equal(sha256Lf(read("skills", skill, "guidelines.md")), entry.sha256);
  });

  test(`${skill}: SKILL.md states the source, path, commit, hash and licence`, () => {
    const text = read("skills", skill, "SKILL.md");
    for (const part of [entry.source, entry.path, entry.commit, entry.sha256, "MIT"]) {
      assert.ok(text.includes(part), part);
    }
  });

  test(`${skill}: SKILL.md has a "## House overrides" section and an update procedure`, () => {
    const text = read("skills", skill, "SKILL.md");
    assert.match(text, /^## House overrides$/m);
    assert.ok(text.includes("Pinned on purpose"));
  });

  test(`${skill}: THIRD_PARTY_NOTICES.md lists it`, () => {
    const notices = read("THIRD_PARTY_NOTICES.md");
    assert.ok(notices.includes(`skills/${skill}/guidelines.md`));
    assert.ok(notices.includes(entry.commit));
    assert.ok(notices.includes("MIT"));
  });

  if (!entry.licenceFile) {
    test(`${skill}: an entry without a licence file says so in the notices`, () => {
      const notices = read("THIRD_PARTY_NOTICES.md");
      const heading = `## skills/${skill}/guidelines.md`;
      const start = notices.indexOf(heading);
      assert.ok(start >= 0, heading);
      const next = notices.indexOf("\n## ", start + heading.length);
      const section = notices.slice(start, next < 0 ? undefined : next);
      assert.ok(section.includes("no LICENSE file"));
    });
  }

  if (entry.licenceFile) {
    test(`${skill}: ${entry.licenceFile} is the upstream MIT licence`, () => {
      const text = read("skills", skill, entry.licenceFile).replace(/\r\n/g, "\n");
      assert.ok(text.startsWith("MIT License\n\nCopyright (c) 2025 Vercel Labs"));
    });
  }
}
