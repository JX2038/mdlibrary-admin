import { prisma } from "../prisma";
import { Prisma } from "@prisma/client";
import { getInventoryStatus, getInventoryStatusLabel, type InventoryStatus } from "./book-status";
import { parseBookInfo, resolveIsbn, resolveNfcFromInfo, resolveTitleAndAuthor } from "./book-meta";

export type BookRow = {
  bookNfcid: string;
  name: string | null;
  info: unknown;
  isOut: boolean | null;
  place: number | null;
  ISBN: string | null;
  title: string;
  author: string;
};

export type BookDetail = BookRow;

type LatestBorrowLinkRow = {
  bookNfc: string | null;
  userNfc: string | null;
  time: Date | null;
};

export type IsbnCopyDetail = {
  nfc: string;
  status: InventoryStatus;
  statusLabel: string;
  place: string;
  lastBorrowTime: string | null;
  lastBorrowUser: string | null;
  bookNfcid: string;
  title: string;
  author: string;
  info: unknown;
  rawIsbn: string | null;
};

export type IsbnDetailOverview = {
  isbn: string;
  title: string;
  author: string;
  totalCopies: number;
  available: number;
  borrowed: number;
  other: number;
  missingNfc: number;
};

export type IsbnDetailData = {
  overview: IsbnDetailOverview;
  copies: IsbnCopyDetail[];
};

function formatDate(date: Date | null | undefined): string | null {
  if (!date) return null;
  return date.toISOString().replace("T", " ").substring(0, 19);
}

export async function getBookDetails(title?: string, author?: string, isbn?: string): Promise<IsbnDetailData | null> {
  const books = await prisma.book.findMany({
    orderBy: {
      bookNfcid: "asc",
    },
  });

  const detailedBooks: BookRow[] = books.map((book) => ({
      ...book,
      ...resolveTitleAndAuthor(book),
    }));

  const isbnValue = (isbn || "").trim();
  const filteredBooks = isbnValue
    ? detailedBooks.filter((book) => resolveIsbn(book) === isbnValue)
    : title && author
      ? detailedBooks.filter((book) => book.title === title && book.author === author)
      : detailedBooks;

  if (filteredBooks.length === 0) {
    return null;
  }

  const bookNfcIds = filteredBooks.map((book) => book.bookNfcid);
  const borrowLinks = await prisma.$queryRaw<LatestBorrowLinkRow[]>`
    SELECT "bookNfc", "userNfc", "time"
    FROM "link"
    WHERE "bookNfc" IN (${Prisma.join(bookNfcIds)})
    ORDER BY "time" DESC
  `;

  const latestBorrowMap = new Map<string, LatestBorrowLinkRow>();
  borrowLinks.forEach((row) => {
    if (!row.bookNfc) return;
    if (!latestBorrowMap.has(row.bookNfc)) {
      latestBorrowMap.set(row.bookNfc, row);
    }
  });

  const userNfcIds = Array.from(
    new Set(
      Array.from(latestBorrowMap.values())
        .map((row) => row.userNfc)
        .filter((value): value is string => Boolean(value))
    )
  );

  const users = userNfcIds.length
    ? await prisma.users.findMany({
        where: {
          userNfcid: { in: userNfcIds },
        },
      })
    : [];
  const userMap = new Map(users.map((user) => [user.userNfcid, user.userName || "未知"]));

  const copies: IsbnCopyDetail[] = filteredBooks.map((book) => {
    const infoObj = parseBookInfo(book.info);
    const infoNfc = resolveNfcFromInfo(book.info);
    const status = getInventoryStatus(book.isOut);
    const latestBorrow = latestBorrowMap.get(book.bookNfcid);
    const place = book.place !== null ? String(book.place) : infoObj.place !== undefined ? String(infoObj.place) : "-";

    return {
      nfc: infoNfc || `缺失 nfc (${book.bookNfcid})`,
      status,
      statusLabel: getInventoryStatusLabel(status),
      place,
      lastBorrowTime: formatDate(latestBorrow?.time),
      lastBorrowUser: latestBorrow?.userNfc ? userMap.get(latestBorrow.userNfc) || "未知" : null,
      bookNfcid: book.bookNfcid,
      title: book.title,
      author: book.author,
      info: book.info,
      rawIsbn: book.ISBN,
    };
  });

  const statusOrder: Record<InventoryStatus, number> = {
    borrowed: 0,
    in_stock: 1,
    other: 2,
  };

  copies.sort((a, b) => {
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    if (a.lastBorrowTime && b.lastBorrowTime) {
      return b.lastBorrowTime.localeCompare(a.lastBorrowTime);
    }
    if (a.lastBorrowTime) return -1;
    if (b.lastBorrowTime) return 1;
    return a.nfc.localeCompare(b.nfc);
  });

  const overview = copies.reduce<IsbnDetailOverview>(
    (acc, copy) => {
      acc.totalCopies += 1;
      if (copy.status === "borrowed") {
        acc.borrowed += 1;
      } else if (copy.status === "in_stock") {
        acc.available += 1;
      } else {
        acc.other += 1;
      }
      if (copy.nfc.startsWith("缺失 nfc")) {
        acc.missingNfc += 1;
      }
      if (acc.title === "未知书名" && copy.title !== "未知书名") {
        acc.title = copy.title;
      }
      if (acc.author === "未知" && copy.author !== "未知") {
        acc.author = copy.author;
      }
      return acc;
    },
    {
      isbn: isbnValue || resolveIsbn(filteredBooks[0]) || "无 ISBN",
      title: filteredBooks[0].title,
      author: filteredBooks[0].author,
      totalCopies: 0,
      available: 0,
      borrowed: 0,
      other: 0,
      missingNfc: 0,
    }
  );

  return {
    overview,
    copies,
  };
}
