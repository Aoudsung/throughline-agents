import fs from "node:fs";
import path from "node:path";

const domains = new Set(["general", "engineering", "writing", "research"]);
const maxBytes = 16 * 1024;

// Only the selected project's data file can opt a task into a domain. Missing
// configuration preserves legacy behavior. Invalid configuration blocks intake.
export function readProjectDomain(projectRoot) {
  const dir = path.join(fs.realpathSync(projectRoot), ".throughline");
  const directory = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (!directory) return null;
  if (!directory.isDirectory()) throw new Error("Unsafe .throughline path: expected a directory without symlinks");

  const file = path.join(dir, "domain.json");
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return null;
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > maxBytes) {
    throw new Error("Unsafe .throughline/domain.json: expected a regular file of at most 16 KiB without symlinks or hard links");
  }

  const { O_RDONLY, O_NOFOLLOW, O_NONBLOCK } = fs.constants;
  const fd = fs.openSync(file, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
  try {
    const opened = fs.fstatSync(fd);
    const parent = fs.lstatSync(dir);
    if (!opened.isFile() || opened.dev !== stat.dev || opened.ino !== stat.ino ||
        parent.dev !== directory.dev || parent.ino !== directory.ino || !parent.isDirectory()) {
      throw new Error("Unsafe .throughline/domain.json: path changed while opening");
    }
    const data = Buffer.alloc(maxBytes + 1);
    const count = fs.readSync(fd, data);
    if (count !== stat.size) throw new Error("Changed .throughline/domain.json during read");
    const json = data.toString("utf8", 0, count);
    let value;
    try {
      value = JSON.parse(json);
    } catch {
      throw new Error("Invalid JSON in .throughline/domain.json");
    }
    // JSON.parse silently keeps a duplicate key's last value. Neither the key
    // nor any valid domain contains a colon, so there must be one separator.
    if (json.indexOf(":") !== json.lastIndexOf(":") ||
        !value || typeof value !== "object" || !Object.hasOwn(value, "domain") ||
        Object.keys(value).length !== 1 || !domains.has(value.domain)) {
      throw new Error("Invalid .throughline/domain.json: expected only domain (general, engineering, writing or research)");
    }
    return value.domain;
  } finally {
    fs.closeSync(fd);
  }
}
