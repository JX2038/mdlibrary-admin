import { prisma } from '../prisma';

export interface RecordData {
  id: string;
  recordKey: string;
  borrowTime: string;
  userNfcid: string | null;
  userName: string;
  bookTitle: string;
  bookNfcid: string;
  didReturn: boolean;
  status: string;
  returnTime: string;
  isLatestEditable: boolean;
  editBlockReason: string;
}

type LinkRowBase = {
  time: Date | null;
  userNfc: string | null;
  bookNfc: string | null;
  didReturn: boolean | null;
  returnTime: Date | null;
};

type LinkRowWithId = LinkRowBase & {
  id: number;
};

type LinkRowWithRowRef = LinkRowBase & {
  rowRef: string;
};

type LinkRow = {
  id?: number;
  rowRef?: string;
  time: Date | null;
  userNfc: string | null;
  bookNfc: string | null;
  didReturn: boolean | null;
  returnTime: Date | null;
};

const OVERDUE_DAYS = 14;
const OVERDUE_MILLISECONDS = OVERDUE_DAYS * 24 * 60 * 60 * 1000;

function formatDate(date: Date | null): string {
  if (!date) return "-";
  return date.toISOString().replace('T', ' ').substring(0, 19);
}

function getRecordStatus(didReturn: boolean, borrowTime: Date | null, nowMs: number): string {
  if (didReturn) return "Returned";
  if (!borrowTime) return "Borrowed";
  return nowMs - borrowTime.getTime() > OVERDUE_MILLISECONDS ? "Overdue" : "Borrowed";
}

export async function getRecords(): Promise<RecordData[]> {
  // Use a simple query that doesn't rely on information_schema or pg_attribute,
  // which can be slow or cause unexpected connection termination in some restricted environments.
  // Instead, we try to select a single row with the 'id' column to test if it exists.
  let hasIdColumn = false;
  try {
    await prisma.$queryRawUnsafe(`SELECT "id" FROM "link" LIMIT 1`);
    hasIdColumn = true;
  } catch (e) {
    // If the query fails, it likely means the 'id' column does not exist
    hasIdColumn = false;
  }

  const links: LinkRow[] = hasIdColumn
    ? await prisma.$queryRaw<LinkRowWithId[]>`
      SELECT "id", "time", "userNfc", "bookNfc", "didReturn", "returnTime"
      FROM "link"
      ORDER BY "time" DESC NULLS LAST, "id" DESC
    `
    : await prisma.$queryRaw<LinkRowWithRowRef[]>`
      SELECT ctid::text AS "rowRef", "time", "userNfc", "bookNfc", "didReturn", "returnTime"
      FROM "link"
      ORDER BY "time" DESC NULLS LAST, ctid DESC
    `;

  const userNfcIds = links.map(l => l.userNfc).filter(Boolean) as string[];
  const bookNfcIds = links.map(l => l.bookNfc).filter(Boolean) as string[];

  const users = await prisma.users.findMany({
    where: {
      userNfcid: { in: userNfcIds }
    }
  });

  const books = await prisma.book.findMany({
    where: {
      bookNfcid: { in: bookNfcIds }
    }
  });

  const userMap = new Map(users.map(u => [u.userNfcid, u]));
  const bookMap = new Map(books.map(b => [b.bookNfcid, b]));
  const nowMs = Date.now();
  const latestRecordKeyByBookNfc = new Map<string, string>();

  for (const link of links) {
    if (!link.bookNfc) {
      continue;
    }
    const latestKey = hasIdColumn && typeof link.id === "number"
      ? `id:${link.id}`
      : `ctid:${link.rowRef ?? ""}`;
    if (!latestRecordKeyByBookNfc.has(link.bookNfc)) {
      latestRecordKeyByBookNfc.set(link.bookNfc, latestKey);
    }
  }

  return links.map((link) => {
    const user = link.userNfc ? userMap.get(link.userNfc) : null;
    const book = link.bookNfc ? bookMap.get(link.bookNfc) : null;

    let bookTitle = book?.name || "";
    if (!bookTitle && book?.info && typeof book.info === 'object') {
      const infoObj = book.info as { name?: string };
      if (infoObj.name) {
        bookTitle = infoObj.name;
      }
    }
    
    const recordKey = hasIdColumn && typeof link.id === "number"
      ? `id:${link.id}`
      : `ctid:${link.rowRef ?? ""}`;
    const isLatestEditable = link.bookNfc
      ? latestRecordKeyByBookNfc.get(link.bookNfc) === recordKey
      : true;

    return {
      id: recordKey,
      recordKey,
      borrowTime: formatDate(link.time),
      userNfcid: link.userNfc,
      userName: user?.userName || (link.userNfc ? "未知" : "无（可编辑补录）"),
      bookTitle: bookTitle || "未知书名",
      bookNfcid: book?.bookNfcid || link.bookNfc || "-",
      didReturn: Boolean(link.didReturn),
      status: getRecordStatus(Boolean(link.didReturn), link.time, nowMs),
      returnTime: link.didReturn ? formatDate(link.returnTime) : "-",
      isLatestEditable,
      editBlockReason: isLatestEditable ? "" : "只能编辑该 NFC 的最新记录。"
    };
  });
}

type LinkStatusRow = {
  bookNfc: string | null;
};

type LinkStatusRowWithId = LinkStatusRow & {
  id: number;
};

type LinkStatusRowWithRowRef = LinkStatusRow & {
  rowRef: string;
};

export async function updateRecordUserByKey(recordKey: string, userNfc: string | null): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if (recordKey.startsWith("id:")) {
      const linkId = Number(recordKey.slice(3));
      if (!Number.isInteger(linkId) || linkId <= 0) {
        throw new Error("Invalid record key");
      }

      await tx.$executeRaw`
        UPDATE "link"
        SET "userNfc" = ${userNfc}
        WHERE "id" = ${linkId}
      `;
      return;
    }

    if (!recordKey.startsWith("ctid:")) {
      throw new Error("Invalid record key");
    }
    const rowRef = recordKey.slice(5);
    if (!rowRef) {
      throw new Error("Invalid record key");
    }

    await tx.$executeRaw`
      UPDATE "link"
      SET "userNfc" = ${userNfc}
      WHERE ctid::text = ${rowRef}
    `;
  });
}

export async function updateRecordStatusByKey(recordKey: string, didReturn: boolean, returnTime?: Date): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const finalReturnTime = didReturn ? (returnTime ?? new Date()) : null;

    if (recordKey.startsWith("id:")) {
      const linkId = Number(recordKey.slice(3));
      if (!Number.isInteger(linkId) || linkId <= 0) {
        throw new Error("Invalid record key");
      }

      const linkRows = await tx.$queryRaw<LinkStatusRowWithId[]>`
        SELECT "id", "bookNfc"
        FROM "link"
        WHERE "id" = ${linkId}
        LIMIT 1
      `;

      const link = linkRows[0];
      if (!link) {
        throw new Error("Record not found");
      }

      if (link.bookNfc) {
        const latestRows = await tx.$queryRaw<LinkStatusRowWithId[]>`
          SELECT "id", "bookNfc"
          FROM "link"
          WHERE "bookNfc" = ${link.bookNfc}
          ORDER BY "time" DESC NULLS LAST, "id" DESC
          LIMIT 1
        `;

        const latest = latestRows[0];
        if (!latest || latest.id !== link.id) {
          throw new Error("只能编辑该 NFC 的最新记录。");
        }
      }

      await tx.$executeRaw`
        UPDATE "link"
        SET "didReturn" = ${didReturn}, "returnTime" = ${finalReturnTime}
        WHERE "id" = ${linkId}
      `;

      if (link.bookNfc) {
        await tx.book.updateMany({
          where: { bookNfcid: link.bookNfc },
          data: { isOut: !didReturn },
        });
      }

      return;
    }

    if (!recordKey.startsWith("ctid:")) {
      throw new Error("Invalid record key");
    }
    const rowRef = recordKey.slice(5);
    if (!rowRef) {
      throw new Error("Invalid record key");
    }

    const linkRows = await tx.$queryRaw<LinkStatusRowWithRowRef[]>`
      SELECT ctid::text AS "rowRef", "bookNfc"
      FROM "link"
      WHERE ctid::text = ${rowRef}
      LIMIT 1
    `;

    const link = linkRows[0];
    if (!link) {
      throw new Error("Record not found");
    }

    if (link.bookNfc) {
      const latestRows = await tx.$queryRaw<LinkStatusRowWithRowRef[]>`
        SELECT ctid::text AS "rowRef", "bookNfc"
        FROM "link"
        WHERE "bookNfc" = ${link.bookNfc}
        ORDER BY "time" DESC NULLS LAST, ctid DESC
        LIMIT 1
      `;

      const latest = latestRows[0];
      if (!latest || latest.rowRef !== link.rowRef) {
        throw new Error("只能编辑该 NFC 的最新记录。");
      }
    }

    await tx.$executeRaw`
      UPDATE "link"
      SET "didReturn" = ${didReturn}, "returnTime" = ${finalReturnTime}
      WHERE ctid::text = ${rowRef}
    `;

    if (link.bookNfc) {
      await tx.book.updateMany({
        where: { bookNfcid: link.bookNfc },
        data: { isOut: !didReturn },
      });
    }
  });
}
