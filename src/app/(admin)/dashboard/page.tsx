import { getDashboardData } from "@/lib/data/dashboard";
import Link from "next/link";
import AddBookModal from "@/components/AddBookModal";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q || "").toLowerCase();

  const data = await getDashboardData(query);
  const { summary, list: inventory } = data;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Inventory Dashboard</h1>
        <AddBookModal />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500">Total Books</h3>
          <p className="mt-2 text-3xl font-semibold text-gray-900">{summary.totalBooks}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500">Borrowed Books</h3>
          <p className="mt-2 text-3xl font-semibold text-gray-900">{summary.borrowedBooks}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500">Overdue</h3>
          <p className="mt-2 text-3xl font-semibold text-red-600">{summary.overdue}</p>
        </div>
      </div>
      
      <form className="mb-6 flex gap-4">
        <input
          type="text"
          name="q"
          defaultValue={params.q || ""}
          placeholder="Search by ISBN, title or author..."
          className="border p-2 rounded-md w-80 shadow-sm focus:ring-blue-500 focus:border-blue-500"
        />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
          Search
        </button>
      </form>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ISBN</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Author</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total Copies</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Available</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Borrowed</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Info</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {inventory.map((item, idx) => (
              <tr key={idx} className="hover:bg-gray-50 align-top">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.isbn}</td>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.title}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{item.author}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">{item.totalCopies}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-bold text-center">{item.available}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 text-center">{item.borrowed}</td>
                <td className="px-6 py-4 text-xs text-gray-500 max-w-xs">
                  <pre className="whitespace-pre-wrap break-words font-mono bg-gray-50 p-2 rounded border border-gray-100">
                    {JSON.stringify(item.info || {}, null, 2)}
                  </pre>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                  <Link
                    href={
                      item.hasIsbn
                        ? `/books?isbn=${encodeURIComponent(item.isbn)}`
                        : `/books?title=${encodeURIComponent(item.title)}&author=${encodeURIComponent(item.author)}`
                    }
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    View Details
                  </Link>
                </td>
              </tr>
            ))}
            {inventory.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                  No books found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
