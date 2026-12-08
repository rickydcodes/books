import { parse } from "yaml";
import { compareBooks, toPublishedBook } from "./publish.ts";
import { failure, success } from "./types.ts";
import type { Catalog, Result } from "./types.ts";
import { findDuplicates, validateEntries } from "./validate.ts";

function parseYaml(text: string): Result<unknown> {
  try {
    return success(parse(text, { schema: "core" }));
  } catch (error) {
    return failure([`not valid YAML (check indentation and colons): ${(error as Error).message}`]);
  }
}

/** Turns the text of books.yaml into the books.json catalog, or the list of problems preventing it. */
export function catalogFromYaml(text: string, generatedAt: string): Result<Catalog> {
  const parsed = parseYaml(text);
  if (!parsed.ok) return parsed;

  if (!Array.isArray(parsed.value)) {
    return failure(['must be a list of books (each starting with "- title:")']);
  }

  const validated = validateEntries(parsed.value);
  if (!validated.ok) return validated;

  const books = validated.value.map(toPublishedBook);
  const duplicates = findDuplicates(books);
  if (duplicates.length > 0) return failure(duplicates);

  const sorted = books.toSorted(compareBooks);
  return success({ generatedAt, count: sorted.length, books: sorted });
}
