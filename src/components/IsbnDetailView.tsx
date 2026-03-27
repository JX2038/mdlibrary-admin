"use client";

import type { IsbnDetailData } from "@/lib/data/books";
import BookDetailsTable from "./BookDetailsTable";
import BatchEditOverview from "./BatchEditOverview";

function formatInfo(info: unknown) {
  try {
    return JSON.stringify(info ?? {}, null, 2);
  } catch {
    return "{}";
  }
}

export default function IsbnDetailView({ detail }: { detail: IsbnDetailData }) {
  const { overview, copies } = detail;

  // Create a map of bookNfcid -> info for the aggregated view
  const aggregatedInfoMap = copies.reduce((acc, copy) => {
    acc[copy.bookNfcid] = copy.info;
    return acc;
  }, {} as Record<string, unknown>);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-100 rounded-lg shadow-sm p-5 relative">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">ISBN 聚合总览</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm mb-6">
          <div>
            <p className="text-gray-500">ISBN</p>
            <p className="font-medium text-gray-900">{overview.isbn}</p>
          </div>
          <div>
            <p className="text-gray-500">Title</p>
            <p className="font-medium text-gray-900">{overview.title}</p>
          </div>
          <div>
            <p className="text-gray-500">Author</p>
            <p className="font-medium text-gray-900">{overview.author}</p>
          </div>
          <div>
            <p className="text-gray-500">Total</p>
            <p className="font-medium text-gray-900">{overview.totalCopies}</p>
          </div>
          <div>
            <p className="text-gray-500">在库</p>
            <p className="font-medium text-green-700">{overview.available}</p>
          </div>
          <div>
            <p className="text-gray-500">borrowed</p>
            <p className="font-medium text-red-700">{overview.borrowed}</p>
          </div>
          <div>
            <p className="text-gray-500">其他</p>
            <p className="font-medium text-amber-700">{overview.other}</p>
          </div>
          <div>
            <p className="text-gray-500">missing nfc</p>
            <p className="font-medium text-amber-700">{overview.missingNfc}</p>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-gray-500 text-sm mb-2">Info 聚合 (Map: bookNfcid -{'>'} info)</p>
          <pre className="bg-gray-50 border border-gray-200 rounded p-3 text-xs text-gray-700 whitespace-pre-wrap break-all max-h-60 overflow-y-auto">
            {formatInfo(aggregatedInfoMap)}
          </pre>
        </div>

        <BatchEditOverview copies={copies} />
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">NFC</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Place</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">最近借阅时间</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">最近借阅人</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">bookNfcid</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {copies.map((copy) => (
              <tr key={`${copy.bookNfcid}:${copy.nfc}`} className="hover:bg-gray-50 align-top">
                <td className="px-4 py-4 text-sm font-mono text-gray-900">{copy.nfc}</td>
                <td className="px-4 py-4 text-sm text-gray-700">{copy.statusLabel}</td>
                <td className="px-4 py-4 text-sm text-gray-700">{copy.place}</td>
                <td className="px-4 py-4 text-sm text-gray-700">{copy.lastBorrowTime || "-"}</td>
                <td className="px-4 py-4 text-sm text-gray-700">{copy.lastBorrowUser || "-"}</td>
                <td className="px-4 py-4 text-sm font-mono text-gray-700">{copy.bookNfcid}</td>
                <td className="px-4 py-4 text-sm text-center space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      const bookNfcid = copy.bookNfcid;
                      const event = new CustomEvent("edit-book", { detail: { bookNfcid } });
                      window.dispatchEvent(event);
                    }}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const bookNfcid = copy.bookNfcid;
                      const event = new CustomEvent("delete-book", { detail: { bookNfcid } });
                      window.dispatchEvent(event);
                    }}
                    className="text-red-600 hover:text-red-800 font-medium"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {copies.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-sm text-center text-gray-500">
                  当前 ISBN 下没有单册记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {/* 隐藏 BookDetailsTable 的表格部分，但保留其弹窗逻辑 (不要用 div wrapper 包裹 className="hidden" 会导致弹窗也被隐藏) */}
      <BookDetailsTable initialBooks={copies.map(c => ({
        bookNfcid: c.bookNfcid,
        name: c.title,
        info: c.info,
        isOut: c.status === 'borrowed',
        place: c.place === '-' ? null : Number(c.place),
        ISBN: c.nfc, // TODO: 这里可能需要真实的 ISBN
        title: c.title,
        author: c.author
      }))} isHidden={true} />
    </div>
  );
}
