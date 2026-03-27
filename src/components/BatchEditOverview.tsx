"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { IsbnCopyDetail } from "@/lib/data/books";

export default function BatchEditOverview({ copies }: { copies: IsbnCopyDetail[] }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [commonName, setCommonName] = useState("");
  const [commonIsbn, setCommonIsbn] = useState("");
  const [infoText, setInfoText] = useState("");

  const handleOpen = () => {
    setIsOpen(true);
    setError("");
    const firstCopy = copies[0] || {};
    setCommonName(firstCopy.title || "");
    // Initialize commonIsbn using firstCopy or just leave it empty if there's no common one.
    // In many cases, overview has ISBN or copies have it.
    // However, book table has ISBN field which might be null.
    // We can just leave it empty by default so user can set it.
    setCommonIsbn(""); 
    
    const initialInfoMap = copies.reduce((acc, copy) => {
      acc[copy.bookNfcid] = copy.info;
      return acc;
    }, {} as Record<string, unknown>);
    setInfoText(JSON.stringify(initialInfoMap, null, 2));
  };

  const handleSave = async () => {
    let parsedInfoMap: Record<string, unknown>;
    try {
      parsedInfoMap = JSON.parse(infoText);
    } catch {
      setError("info 必须是合法的 JSON 对象");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const promises = copies.map(async (copy) => {
        const nfcid = copy.bookNfcid;
        const newInfo = parsedInfoMap[nfcid] || copy.info;
        
        // If the user wants to update common fields, we can apply them if they changed,
        // but it's simpler to just send them.
        // Wait, if commonIsbn is empty, do we update it to empty? 
        // Let's only update fields that the user explicitly provides in the UI, or just use the current form state.
        
        const body: Record<string, any> = {
          info: newInfo,
        };

        if (commonName) body.name = commonName;
        if (commonIsbn) body.ISBN = commonIsbn;
        
        // If commonAuthor is provided, we could inject it into info.
        // But since the user can edit info directly, maybe we don't need a separate author field,
        // or we just inject it if they changed it?
        // Let's just keep it simple: the user can edit `info` map directly.
        
        const response = await fetch(`/api/books/${encodeURIComponent(nfcid)}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        });

        if (!response.ok) {
          const payload = await response.json();
          throw new Error(`更新 ${nfcid} 失败: ${payload?.error || "未知错误"}`);
        }
      });

      await Promise.all(promises);
      setIsOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "批量更新失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        onClick={handleOpen}
        className="mt-4 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 font-medium"
      >
        Edit Overview & Info
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-3xl p-6 space-y-4 max-h-[90vh] flex flex-col">
            <h2 className="text-xl font-semibold text-gray-900">批量编辑聚合信息</h2>

            {error && <div className="p-3 rounded-md bg-red-50 text-red-700 text-sm">{error}</div>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-shrink-0">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">批量修改 Name (Title)</label>
                <input
                  value={commonName}
                  onChange={(e) => setCommonName(e.target.value)}
                  placeholder="留空则不修改"
                  className="w-full border rounded-md p-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">批量修改 ISBN</label>
                <input
                  value={commonIsbn}
                  onChange={(e) => setCommonIsbn(e.target.value)}
                  placeholder="留空则不修改"
                  className="w-full border rounded-md p-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1 flex-grow flex flex-col min-h-0">
              <label className="text-sm font-medium text-gray-700">Info 聚合 (JSON Map: bookNfcid -{'>'} info)</label>
              <textarea
                value={infoText}
                onChange={(e) => setInfoText(e.target.value)}
                className="w-full border rounded-md p-2 font-mono text-sm flex-grow resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
                disabled={submitting}
              >
                {submitting ? "Saving..." : "Save All"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
