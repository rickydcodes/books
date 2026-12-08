export const STATUSES = ["read", "reading", "want"] as const;
export type Status = (typeof STATUSES)[number];

export type RawBook = Record<string, unknown>;

export interface SourceBook {
  title: string;
  authors: string[];
  status: Status;
  isbn?: string;
  started?: string;
  finished?: string;
  rating?: number;
  tags?: string[];
  note?: string;
}

export interface PublishedBook {
  id: string;
  title: string;
  authors: string[];
  status: Status;
  isbn?: string;
  cover?: string;
  started?: string;
  finished?: string;
  rating?: number;
  tags: string[];
  note?: string;
}

export interface Catalog {
  generatedAt: string;
  count: number;
  books: PublishedBook[];
}

export type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] };

export const success = <T>(value: T): Result<T> => ({ ok: true, value });
export const failure = <T>(errors: string[]): Result<T> => ({ ok: false, errors });
