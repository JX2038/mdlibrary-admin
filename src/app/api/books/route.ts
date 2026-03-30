import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getTitleAndAuthor(book: { name: string | null; info: unknown }) {
  let title = book.name || "";
  let author = "Unknown";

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
    title = "Unknown Title";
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.bookNfcid) {
      return NextResponse.json({ error: "bookNfcid 不能为空" }, { status: 400 });
    }

    const existing = await prisma.book.findUnique({
      where: {
        bookNfcid: body.bookNfcid,
      },
    });

    if (existing) {
      return NextResponse.json({ error: "该 NFC ID 的记录已存在" }, { status: 409 });
    }

    const created = await prisma.book.create({
      data: {
        bookNfcid: body.bookNfcid,
        name: body.name || null,
        info: body.info || null,
        place: body.place ?? null,
        ISBN: body.ISBN || null,
        isOut: body.isOut ?? false,
      },
    });

    return NextResponse.json({ data: toResponseData(created) }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: "创建失败: " + (error instanceof Error ? error.message : "未知错误") }, { status: 500 });
  }
}
