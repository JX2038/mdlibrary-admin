import { getRecords } from "@/lib/data/records";
import { updateRecordStatusAction, updateRecordUserAction } from "./actions";
import { prisma } from "@/lib/prisma";

type RecordPageSearchParams = {
  q?: string;
  status?: string;
};

function getStatusBadgeClass(status: string): string {
  if (status === "Returned") return "bg-green-100 text-green-800";
  if (status === "Overdue") return "bg-red-100 text-red-800";
  return "bg-yellow-100 text-yellow-800";
}

const statusDisplayMap: Record<string, string> = {
  "Returned": "已归还",
  "Overdue": "逾期",
  "Borrowed": "借出中"
};
const displayStatus = (s: string) => statusDisplayMap[s] || s;

export default async function RecordsPage({
  searchParams,
}: {
  searchParams: Promise<RecordPageSearchParams>;
}) {
  const params = await searchParams;
  const mockRecords = await getRecords();
  const users = await prisma.users.findMany({
    select: { userNfcid: true, userName: true },
    orderBy: { userName: 'asc' }
  });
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
      <h1 className="text-2xl font-bold mb-6">借还记录</h1>

      <form className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="text"
          name="q"
          defaultValue={params.q || ""}
          placeholder="搜索记录..."
          className="border p-2 rounded-md w-72 shadow-sm focus:ring-blue-500 focus:border-blue-500"
        />
        <select
          name="status"
          defaultValue={normalizedStatus}
          className="border p-2 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">全部</option>
          {availableStatuses.map((status) => (
            <option key={status} value={status.toLowerCase()}>
              {displayStatus(status)}
            </option>
          ))}
        </select>
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
          应用
        </button>
      </form>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">借阅时间</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">用户名</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">书名</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">书籍 NFCID</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">归还时间</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">借阅人编辑</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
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
                    {displayStatus(record.status)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.returnTime}</td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <form action={updateRecordUserAction} className="inline-flex items-center gap-2">
                    <input type="hidden" name="recordKey" value={record.recordKey} />
                    <select
                      name="userNfc"
                      defaultValue={record.userNfcid || ""}
                      className="border text-sm p-1 rounded-md max-w-[120px]"
                    >
                      <option value="">--未选择--</option>
                      {users.map(u => (
                        <option key={u.userNfcid} value={u.userNfcid}>
                          {u.userName || u.userNfcid}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="px-2 py-1 text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 rounded">
                      保存
                    </button>
                  </form>
                </td>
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
                          标记为已借出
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
                          标记为已归还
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
                        无法编辑
                      </button>
                      <span className="text-xs text-gray-400">{record.editBlockReason}</span>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {filteredRecords.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                  未找到记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
