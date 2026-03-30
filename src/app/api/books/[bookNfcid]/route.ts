import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getTitleAndAuthor(book: { name: string | null; info: unknown }) {
  let title = book.name || "";
  let author = "未知";

  if (book.info && typeof book.info === "object") {
    const infoObj = book.info as { name?: string; author?: string };
    if (!title && infoObj.name) {
      title = infoObj.name;
    }
    if (infoObj.author) {
      author = infoObj.author;
    }
  }

  if (!title) {
    title = "未知书名";
  }

  return { title, author };
}

function toResponseData(book: {
  bookNfcid: string;
  name: string | null;
  info: unknown;
  isOut: boolean | null;
  place: number | null;
  ISBN: string | null;
}) {
  return {
    ...book,
    ...getTitleAndAuthor(book),
  };
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ bookNfcid: string }> }
) {
  try {
    const { bookNfcid } = await params;
    const body = await request.json();

    const existing = await prisma.book.findUnique({
      where: {
        bookNfcid,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const book = await tx.book.update({
        where: {
          bookNfcid,
        },
        data: {
          name: body.name,
          info: body.info,
          place: body.place,
          ISBN: body.ISBN,
          isOut: body.isOut,
        },
      });

      // Handle link table records if isOut status changed
      if (existing.isOut !== body.isOut && body.isOut !== undefined) {
        if (body.isOut === true) {
          // Changed to borrowed: Create a new unreturned record
          await tx.$executeRaw`
            INSERT INTO "link" ("time", "userNfc", "bookNfc", "didReturn", "returnTime")
            VALUES (NOW(), NULL, ${bookNfcid}, false, NULL)
          `;
        } else if (body.isOut === false) {
          // Changed to available: Close the currently unreturned record
          await tx.$executeRaw`
            UPDATE "link"
            SET "didReturn" = true, "returnTime" = NOW()
            WHERE "bookNfc" = ${bookNfcid} AND "didReturn" = false
          `;
        }
      }

      return book;
    });

    return NextResponse.json({ data: toResponseData(updated) });
  } catch {
    return NextResponse.json({ error: "更新失败" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ bookNfcid: string }> }
) {
  try {
    const { bookNfcid } = await params;
    const existing = await prisma.book.findUnique({
      where: {
        bookNfcid,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    }

    await prisma.book.delete({
      where: {
        bookNfcid,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "删除失败" }, { status: 500 });
  }
}
