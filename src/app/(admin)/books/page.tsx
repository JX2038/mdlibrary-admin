import Link from "next/link";
import { getBookDetails } from "@/lib/data/books";
import IsbnDetailView from "@/components/IsbnDetailView";

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; author?: string; isbn?: string }>;
}) {
  const params = await searchParams;
  const title = params.title;
  const author = params.author;
  const isbn = params.isbn;
  const detail = await getBookDetails(title, author, isbn);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Book Details</h1>
          {isbn ? (
            <p className="text-sm text-gray-600 mt-1">
              Filtered by ISBN: <span className="font-medium">{isbn}</span>
            </p>
          ) : title && author ? (
            <p className="text-sm text-gray-600 mt-1">
              Filtered by: <span className="font-medium">{title}</span> /{" "}
              <span className="font-medium">{author}</span>
            </p>
          ) : (
            <p className="text-sm text-gray-600 mt-1">Showing all physical book records</p>
          )}
        </div>
        <Link href="/dashboard" className="text-blue-600 hover:text-blue-800 font-medium">
          Back to Dashboard
        </Link>
      </div>

      {detail ? (
        <IsbnDetailView detail={detail} />
      ) : (
        <div className="bg-white border border-gray-100 rounded-lg shadow-sm p-6 text-sm text-gray-600">
          当前条件下没有可展示的单册详情
        </div>
      )}
    </div>
  );
}
