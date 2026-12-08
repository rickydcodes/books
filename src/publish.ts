import { normalizeIsbn } from "./isbn.ts";
import type { PublishedBook, SourceBook, Status } from "./types.ts";

const DISPLAY_ORDER: Record<Status, number> = { reading: 0, read: 1, want: 2 };

const coverUrl = (isbn: string): string => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function bookId(book: SourceBook): string {
  return book.isbn ? normalizeIsbn(book.isbn) : slugify(`${book.title}-${book.authors[0]}`);
}

/** Fields left undefined are omitted when the catalog is written as JSON. */
export function toPublishedBook(book: SourceBook): PublishedBook {
  const isbn = book.isbn ? normalizeIsbn(book.isbn) : undefined;
  return {
    id: bookId(book),
    title: book.title.trim(),
    authors: book.authors,
    status: book.status,
    isbn,
    cover: isbn ? coverUrl(isbn) : undefined,
    started: book.started,
    finished: book.finished,
    rating: book.rating,
    tags: book.tags ?? [],
    note: book.note?.trimEnd(),
  };
}

const lastActivity = (book: PublishedBook): string => book.finished ?? book.started ?? "";

/** Currently reading first, then most recently finished, then want-to-read; ties by title. */
export function compareBooks(a: PublishedBook, b: PublishedBook): number {
  return (
    DISPLAY_ORDER[a.status] - DISPLAY_ORDER[b.status] ||
    lastActivity(b).localeCompare(lastActivity(a)) ||
    a.title.localeCompare(b.title)
  );
}
