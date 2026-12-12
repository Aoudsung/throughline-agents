import fs from "node:fs";
import path from "node:path";

const legacyDomains = new Set(["general", "engineering", "writing", "research"]);
const maxBytes = 16 * 1024;

// Accept v1.8.0 profiles without rewriting them. New assignments always follow
// research policy. Resuming an existing task uses its recorded snapshot.
export function readProjectDomain(projectRoot) {
  const dir = path.join(fs.realpathSync(projectRoot), ".throughline");
  const directory = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (!directory) return "research";
  if (!directory.isDirectory()) throw new Error("Unsafe .throughline path: expected a directory without symlinks");

  const file = path.join(dir, "domain.json");
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return "research";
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
        Object.keys(value).length !== 1 || !legacyDomains.has(value.domain)) {
      throw new Error('Invalid .throughline/domain.json: expected {"domain":"research"} or a valid v1.8.0 profile');
    }
    return "research";
  } finally {
    fs.closeSync(fd);
  }
}
