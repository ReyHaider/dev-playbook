import path from "node:path";

const DRIVE = /^[A-Za-z]:/;
const GIT_BASH_DRIVE = /^\/([A-Za-z])(?=\/|$)/;

// The path relative to projectDir, with forward slashes, or null when it lies outside. A relative
// path is read from base, the folder it was written in.
// Windows rules apply when projectDir starts with a drive letter, so they can be tested on Linux.
export function toProjectRelative(projectDir, p, base = projectDir) {
  const windows = DRIVE.test(projectDir);
  const lib = windows ? path.win32 : path.posix;
  const native = (s) => (windows ? s.replace(GIT_BASH_DRIVE, "$1:") : s);
  const rel = lib.relative(projectDir, lib.resolve(projectDir, native(base), native(p)));
  if (rel === ".." || rel.startsWith(`..${lib.sep}`) || lib.isAbsolute(rel)) return null;
  return rel.split(lib.sep).join("/");
}
