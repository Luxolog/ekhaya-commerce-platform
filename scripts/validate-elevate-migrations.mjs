import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const migrationDir = path.resolve("drizzle");
const entries = (await readdir(migrationDir)).filter((name) => /^\d{4}_elevate_[a-z0-9_]+\.sql$/.test(name)).sort();
const errors = [];
const expected = Array.from({ length: 22 }, (_, index) => String(index + 1).padStart(4, "0"));
const seen = new Map();
const checksums = new Map();

for (const name of entries) {
  const id = name.slice(0, 4);
  if (seen.has(id)) errors.push(`Duplicate Elevate migration id ${id}: ${seen.get(id)} and ${name}`);
  else seen.set(id, name);

  const source = await readFile(path.join(migrationDir, name), "utf8");
  if (!source.trim()) errors.push(`Empty migration file: ${name}`);
  const checksum = createHash("sha256").update(source).digest("hex");
  if (checksums.has(checksum)) errors.push(`Duplicate migration contents: ${checksums.get(checksum)} and ${name}`);
  else checksums.set(checksum, name);
}

for (const id of expected) {
  if (!seen.has(id)) errors.push(`Missing expected Elevate migration id ${id}`);
}
for (const id of seen.keys()) {
  if (!expected.includes(id)) errors.push(`Unexpected Elevate migration id ${id}; update the acceptance range deliberately`);
}

if (errors.length) {
  console.error("Elevate migration validation failed:");
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}

console.log(`PASS: ${entries.length} Elevate migrations have unique, complete ids 0001–0022 and distinct contents.`);
console.log("NOTE: This is a source-file integrity check only; it does not prove database migration history or apply SQL.");
