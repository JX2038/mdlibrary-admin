import { getDashboardData } from "@/lib/data/dashboard";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const query = (searchParams.q || "").toLowerCase();

  const data = await getDashboardData(query);
  const { summary, list: inventory } = data;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Inventory Dashboard</h1>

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
          <h3 className="text-sm font-medium text-gray-500">
            Overdue <span className="text-xs font-normal text-gray-400">(TODO: will be calculated from database later)</span>
          </h3>
          <p className="mt-2 text-3xl font-semibold text-red-600">{summary.overdue}</p>
        </div>
      </div>
      
      <form className="mb-6 flex gap-4">
        <input
          type="text"
          name="q"
          defaultValue={searchParams.q || ""}
          placeholder="Search by title or author..."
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Author</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total Copies</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Available</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Borrowed</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {inventory.map((item, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.title}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.author}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">{item.totalCopies}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-bold text-center">{item.available}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 text-center">{item.borrowed}</td>
              </tr>
            ))}
            {inventory.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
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
