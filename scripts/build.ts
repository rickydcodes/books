// Validates books.yaml and writes dist/books.json.
// This file holds all of the I/O; everything it calls is pure.
//
//   npm run build    validate and write dist/books.json
//   npm run check    validate only (used on pull requests)

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { catalogFromYaml } from "../src/catalog.ts";
import type { Catalog } from "../src/types.ts";

const SOURCE_FILE = "books.yaml";
const OUTPUT_DIR = "dist";
const OUTPUT_FILE = `${OUTPUT_DIR}/books.json`;

function exitWithProblems(problems: string[]): never {
  console.error(`${SOURCE_FILE} has ${problems.length} problem(s):`);
  problems.forEach((problem) => console.error(`  - ${problem}`));
  process.exit(1);
}

function writeCatalog(catalog: Catalog): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(OUTPUT_FILE, `${JSON.stringify(catalog, null, 2)}\n`);
  console.log(`Wrote ${OUTPUT_FILE}`);
}

function main(): void {
  const checkOnly = process.argv.includes("--check");
  const result = catalogFromYaml(readFileSync(SOURCE_FILE, "utf8"), new Date().toISOString());
  if (!result.ok) exitWithProblems(result.errors);

  console.log(`OK: ${result.value.count} books valid.`);
  if (!checkOnly) writeCatalog(result.value);
}

main();
