import { getRecords } from "@/lib/data/records";
import { updateRecordStatusAction } from "./actions";

type RecordPageSearchParams = {
  q?: string;
  status?: string;
};

function getStatusBadgeClass(status: string): string {
  if (status === "Returned") return "bg-green-100 text-green-800";
  if (status === "Overdue") return "bg-red-100 text-red-800";
  return "bg-yellow-100 text-yellow-800";
}

export default async function RecordsPage({
  searchParams,
}: {
  searchParams: Promise<RecordPageSearchParams>;
}) {
  const params = await searchParams;
  const mockRecords = await getRecords();
  const query = (params.q || "").trim().toLowerCase();
  const selectedStatus = (params.status || "all").toLowerCase();
  const availableStatuses = Array.from(new Set(mockRecords.map((record) => record.status)));
  const normalizedStatus = selectedStatus === "all"
    ? "all"
    : availableStatuses.some((status) => status.toLowerCase() === selectedStatus)
      ? selectedStatus
      : "all";
  const filteredRecords = mockRecords.filter((record) => {
    const statusMatched = normalizedStatus === "all" || record.status.toLowerCase() === normalizedStatus;
    if (!statusMatched) {
      return false;
    }
    if (!query) {
      return true;
    }
    return [
      record.userName,
      record.bookTitle,
      record.bookNfcid,
      record.status,
      record.borrowTime,
      record.returnTime,
    ].some((field) => field.toLowerCase().includes(query));
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Borrow & Return Records</h1>

      <form className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="text"
          name="q"
          defaultValue={params.q || ""}
          placeholder="Search records..."
          className="border p-2 rounded-md w-72 shadow-sm focus:ring-blue-500 focus:border-blue-500"
        />
        <select
          name="status"
          defaultValue={normalizedStatus}
          className="border p-2 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">All</option>
          {availableStatuses.map((status) => (
            <option key={status} value={status.toLowerCase()}>
              {status}
            </option>
          ))}
        </select>
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
          Apply
        </button>
      </form>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Borrow Time</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Book Title</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Book NFCID</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Return Time</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredRecords.map((record) => (
              <tr key={record.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.borrowTime}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{record.userName}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.bookTitle}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.bookNfcid}</td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(record.status)}`}>
                    {record.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.returnTime}</td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  {record.isLatestEditable ? (
                    record.didReturn ? (
                      <form action={updateRecordStatusAction} className="inline-block">
                        <input type="hidden" name="recordKey" value={record.recordKey} />
                        <input type="hidden" name="nextStatus" value="borrowed" />
                        <button
                          type="submit"
                          className="px-3 py-1 text-xs font-semibold rounded bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
                        >
                          Mark as Borrowed
                        </button>
                      </form>
                    ) : (
                      <form action={updateRecordStatusAction} className="inline-block">
                        <input type="hidden" name="recordKey" value={record.recordKey} />
                        <input type="hidden" name="nextStatus" value="returned" />
                        <button
                          type="submit"
                          className="px-3 py-1 text-xs font-semibold rounded bg-green-100 text-green-800 hover:bg-green-200"
                        >
                          Mark as Returned
                        </button>
                      </form>
                    )
                  ) : (
                    <div className="inline-flex flex-col items-center gap-1">
                      <button
                        type="button"
                        title={record.editBlockReason}
                        className="px-3 py-1 text-xs font-semibold rounded bg-gray-100 text-gray-500 cursor-not-allowed"
                        disabled
                      >
                        Edit Disabled
                      </button>
                      <span className="text-xs text-gray-400">{record.editBlockReason}</span>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {filteredRecords.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                  No records found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
