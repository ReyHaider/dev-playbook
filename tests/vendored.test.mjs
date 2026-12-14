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

  if (entry.licenceFile) {
    test(`${skill}: ${entry.licenceFile} is the upstream MIT licence`, () => {
      const text = read("skills", skill, entry.licenceFile).replace(/\r\n/g, "\n");
      assert.ok(text.startsWith("MIT License\n\nCopyright (c) 2025 Vercel Labs"));
    });
  }
}
