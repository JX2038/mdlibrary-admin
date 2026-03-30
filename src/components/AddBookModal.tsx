"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type AddBookForm = {
  bookNfcid: string;
  name: string;
  infoText: string;
  place: string;
  ISBN: string;
  isOut: boolean;
};

const initialForm: AddBookForm = {
  bookNfcid: "",
  name: "",
  infoText: "{}",
  place: "",
  ISBN: "",
  isOut: false,
};

export default function AddBookModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState<AddBookForm>(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleOpen = () => {
    setIsOpen(true);
    setForm(initialForm);
    setError("");
    setSuccess("");
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.bookNfcid.trim()) {
      setError("bookNfcid 是必填项。");
      return;
    }

    let parsedInfo: unknown;
    try {
      parsedInfo = JSON.parse(form.infoText);
    } catch {
      setError("info 必须是合法的 JSON。");
      return;
    }

    const placeValue = form.place.trim();
    const parsedPlace = placeValue === "" ? null : Number(placeValue);
    if (placeValue !== "" && Number.isNaN(parsedPlace)) {
      setError("place 必须是数字或留空。");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookNfcid: form.bookNfcid.trim(),
          name: form.name.trim() || null,
          info: parsedInfo,
          place: parsedPlace,
          ISBN: form.ISBN.trim() || null,
          isOut: form.isOut,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || "添加书籍失败。");
      }

      setSuccess("添加书籍成功！");
      setForm(initialForm);
      router.refresh();
      // setTimeout(handleClose, 1500); // We don't auto-close so they can add another
    } catch (err) {
      const message = err instanceof Error ? err.message : "发生错误。";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        onClick={handleOpen}
        className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 font-medium"
      >
        手动添加书籍
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-gray-900">手动添加书籍（无需 ISBN）</h2>
            
            {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}
            {success && <div className="text-green-600 text-sm bg-green-50 p-2 rounded flex justify-between">
              <span>{success}</span>
              <button type="button" onClick={handleClose} className="underline">关闭</button>
            </div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">NFC ID <span className="text-red-500">*</span></label>
                  <input
                    value={form.bookNfcid}
                    onChange={(e) => setForm({ ...form, bookNfcid: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="例如：04A1B2C3"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">书名 <span className="text-red-500">*</span></label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="书名"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">位置 (place)</label>
                  <input
                    value={form.place}
                    onChange={(e) => setForm({ ...form, place: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="例如：1"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">ISBN</label>
                  <input
                    value={form.ISBN}
                    onChange={(e) => setForm({ ...form, ISBN: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="如果没有请留空"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">信息 (JSON格式)</label>
                <textarea
                  value={form.infoText}
                  onChange={(e) => setForm({ ...form, infoText: e.target.value })}
                  className="w-full border rounded-md p-2 h-32 font-mono text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.isOut}
                  onChange={(e) => setForm({ ...form, isOut: e.target.checked })}
                />
                是否借出
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? "保存中..." : "保存书籍"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
