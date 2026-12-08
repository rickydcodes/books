import { isValidIsbn } from "./isbn.ts";
import { STATUSES, failure, success } from "./types.ts";
import type { RawBook, Result, SourceBook, Status } from "./types.ts";

const ALLOWED_FIELDS = ["title", "authors", "isbn", "status", "started", "finished", "rating", "tags", "note"];
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

type Rule = (book: RawBook) => string | undefined;

const isString = (value: unknown): value is string => typeof value === "string";

const isNonEmptyString = (value: unknown): value is string => isString(value) && value.trim() !== "";

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString);

const isStatus = (value: unknown): value is Status => STATUSES.includes(value as Status);

const isRating = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5;

const isBookEntry = (value: unknown): value is RawBook =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function isRealDate(value: unknown): value is string {
  if (!isString(value) || !DATE_FORMAT.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const isAbsentOr = (value: unknown, isValid: (value: unknown) => boolean): boolean =>
  value === undefined || isValid(value);

const check = (passes: boolean, problem: string): string | undefined => (passes ? undefined : problem);

const unknownFields = (book: RawBook): string[] => Object.keys(book).filter((key) => !ALLOWED_FIELDS.includes(key));

const onlyWhenRead = (book: RawBook, field: keyof SourceBook): string | undefined =>
  check(
    book[field] === undefined || !isStatus(book.status) || book.status === "read",
    `${field} is only allowed when status is "read"`,
  );

const RULES: Rule[] = [
  (book) =>
    check(
      unknownFields(book).length === 0,
      `unknown field(s) ${unknownFields(book).join(", ")} (typo? allowed: ${ALLOWED_FIELDS.join(", ")})`,
    ),
  (book) => check(isNonEmptyString(book.title), "title is required"),
  (book) => check(isStringList(book.authors), "authors must be a list, e.g. authors: [Jane Doe]"),
  (book) => check(isStatus(book.status), `status must be one of: ${STATUSES.join(", ")}`),

  (book) => check(isAbsentOr(book.isbn, isString), `isbn must be in quotes, e.g. isbn: "${book.isbn}"`),
  (book) =>
    check(
      !isString(book.isbn) || isValidIsbn(book.isbn),
      `isbn "${book.isbn}" is not a valid ISBN-10 or ISBN-13 (check for a typo)`,
    ),

  (book) => check(isAbsentOr(book.started, isRealDate), "started must be a real date in YYYY-MM-DD format"),
  (book) => check(isAbsentOr(book.finished, isRealDate), "finished must be a real date in YYYY-MM-DD format"),
  (book) =>
    check(
      !(isRealDate(book.started) && isRealDate(book.finished) && book.finished < book.started),
      "finished is before started",
    ),
  (book) => onlyWhenRead(book, "finished"),

  (book) => check(isAbsentOr(book.rating, isRating), "rating must be a whole number from 1 to 5"),
  (book) => onlyWhenRead(book, "rating"),

  (book) => check(isAbsentOr(book.tags, isStringList), "tags must be a list, e.g. tags: [systems, databases]"),
  (book) => check(isAbsentOr(book.note, isString), "note must be text"),
];

function describeEntry(entry: unknown, index: number): string {
  return isBookEntry(entry) && isNonEmptyString(entry.title) ? `"${entry.title}"` : `entry ${index + 1}`;
}

function problemsWith(entry: unknown): string[] {
  if (!isBookEntry(entry)) return ["is not a book entry (expected fields like title:, authors:, status:)"];
  return RULES.map((rule) => rule(entry)).filter(isString);
}

export function validateEntries(entries: unknown[]): Result<SourceBook[]> {
  const problems = entries.flatMap((entry, index) =>
    problemsWith(entry).map((problem) => `${describeEntry(entry, index)}: ${problem}`),
  );
  return problems.length === 0 ? success(entries as SourceBook[]) : failure(problems);
}

export function findDuplicates(books: { id: string; title: string }[]): string[] {
  return books.flatMap((book, index) => {
    const firstIndex = books.findIndex((other) => other.id === book.id);
    return firstIndex === index
      ? []
      : [`"${book.title}" (entry ${index + 1}) is a duplicate of entry ${firstIndex + 1} (same id ${book.id})`];
  });
}
