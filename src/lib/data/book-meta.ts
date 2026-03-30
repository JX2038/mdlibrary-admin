export type BookInfoJson = {
  name?: string;
  author?: string;
  ISBN?: string;
  isbn?: string;
  nfc?: string;
  place?: string | number;
};

export function normalizeText(value: string | null | undefined): string {
  return (value || "").trim();
}

export function parseBookInfo(info: unknown): BookInfoJson {
  if (!info || typeof info !== "object") {
    return {};
  }
  return info as BookInfoJson;
}

export function resolveTitleAndAuthor(book: { name: string | null; info: unknown }) {
  const infoObj = parseBookInfo(book.info);
  const title = normalizeText(book.name) || normalizeText(infoObj.name) || "未知书名";
  const author = normalizeText(infoObj.author) || "未知";
  return { title, author };
}

export function resolveIsbn(book: { ISBN: string | null; info: unknown }) {
  const infoObj = parseBookInfo(book.info);
  return normalizeText(book.ISBN) || normalizeText(infoObj.ISBN) || normalizeText(infoObj.isbn);
}

export function resolveNfcFromInfo(info: unknown) {
  const infoObj = parseBookInfo(info);
  return normalizeText(infoObj.nfc);
}
