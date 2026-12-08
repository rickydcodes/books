const ISBN_13 = /^\d{13}$/;
const ISBN_10 = /^\d{9}[\dX]$/;

export function normalizeIsbn(raw: string): string {
  return raw.replace(/[-\s]/g, "").toUpperCase();
}

export function isValidIsbn(raw: string): boolean {
  const isbn = normalizeIsbn(raw);
  if (ISBN_13.test(isbn)) return hasValidIsbn13CheckDigit(isbn);
  if (ISBN_10.test(isbn)) return hasValidIsbn10CheckDigit(isbn);
  return false;
}

// Digits are weighted 1, 3, 1, 3, ...; the total must be a multiple of 10.
function hasValidIsbn13CheckDigit(isbn: string): boolean {
  const total = [...isbn].reduce((sum, digit, i) => sum + Number(digit) * (i % 2 === 0 ? 1 : 3), 0);
  return total % 10 === 0;
}

// Digits are weighted 10, 9, ..., 1 ("X" means 10); the total must be a multiple of 11.
function hasValidIsbn10CheckDigit(isbn: string): boolean {
  const total = [...isbn].reduce((sum, char, i) => sum + (char === "X" ? 10 : Number(char)) * (10 - i), 0);
  return total % 11 === 0;
}
