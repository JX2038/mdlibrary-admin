import { prisma } from '../prisma';
import { getInventoryStatus } from './book-status';
import { resolveIsbn, resolveTitleAndAuthor } from './book-meta';

export interface DashboardData {
  summary: {
    totalBooks: number;
    borrowedBooks: number;
    overdue: number;
  };
  list: {
    hasIsbn: boolean;
    isbn: string;
    title: string;
    author: string;
    totalCopies: number;
    available: number;
    borrowed: number;
    info: unknown;
  }[];
}

type DashboardBook = {
  name: string | null;
  info: unknown;
  isOut: boolean | null;
  ISBN: string | null;
};

type ActiveLinkRow = {
  time: Date | null;
};

const OVERDUE_DAYS = 14;
const OVERDUE_MILLISECONDS = OVERDUE_DAYS * 24 * 60 * 60 * 1000;

async function getBorrowSummary(): Promise<{ borrowedBooks: number; overdue: number }> {
  const activeLinks = await prisma.$queryRaw<ActiveLinkRow[]>`
    SELECT "time"
    FROM "link"
    WHERE "didReturn" = false
  `;

  const now = Date.now();
  const overdue = activeLinks.reduce((count, link) => {
    if (!link.time) return count;
    return now - link.time.getTime() > OVERDUE_MILLISECONDS ? count + 1 : count;
  }, 0);

  return {
    borrowedBooks: activeLinks.length,
    overdue,
  };
}

function buildDashboardData(
  books: DashboardBook[],
  query: string,
  borrowSummary: { borrowedBooks: number; overdue: number }
): DashboardData {
  const aggregatedMap = new Map<string, DashboardData['list'][number]>();

  books.forEach((book) => {
    const { title, author } = resolveTitleAndAuthor(book);
    const normalizedIsbn = resolveIsbn(book);
    const hasIsbn = normalizedIsbn.length > 0;
    const isbn = hasIsbn ? normalizedIsbn : '无 ISBN';
    const key = hasIsbn ? `isbn:${normalizedIsbn.toLowerCase()}` : `fallback:${title.toLowerCase()}|${author.toLowerCase()}`;
    if (!aggregatedMap.has(key)) {
      aggregatedMap.set(key, {
        hasIsbn,
        isbn,
        title,
        author,
        totalCopies: 0,
        available: 0,
        borrowed: 0,
        info: book.info,
      });
    }
    const record = aggregatedMap.get(key);
    if (!record) return;
    if (record.title === '未知书名' && title !== '未知书名') {
      record.title = title;
    }
    if (record.author === '未知' && author !== '未知') {
      record.author = author;
    }
    record.totalCopies += 1;
    const status = getInventoryStatus(book.isOut);
    if (status === 'borrowed') {
      record.borrowed += 1;
    } else if (status === 'in_stock') {
      record.available += 1;
    }
  });

  const queryLower = query.toLowerCase();
  let inventory = Array.from(aggregatedMap.values());
  const totalBooks = inventory.length;
  if (queryLower) {
    inventory = inventory.filter(
      (item) =>
        item.title.toLowerCase().includes(queryLower) ||
        item.author.toLowerCase().includes(queryLower) ||
        item.isbn.toLowerCase().includes(queryLower)
    );
  }

  return {
    summary: {
      totalBooks,
      borrowedBooks: borrowSummary.borrowedBooks,
      overdue: borrowSummary.overdue,
    },
    list: inventory,
  };
}

export async function getDashboardData(query: string = ""): Promise<DashboardData> {
  // Execute sequentially to avoid Prisma Driver Adapter concurrency issues ($queryRaw and findMany)
  const books = await prisma.book.findMany();
  const borrowSummary = await getBorrowSummary();
  return buildDashboardData(books, query, borrowSummary);
}
