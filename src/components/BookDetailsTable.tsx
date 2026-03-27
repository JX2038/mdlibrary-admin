"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { BookDetail } from "@/lib/data/books";

type EditableBook = {
  name: string;
  infoText: string;
  place: string;
  ISBN: string;
  isOut: boolean;
};

function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value ?? {}, null, 2);
  } catch {
    return "{}";
  }
}

function toEditableBook(book: BookDetail): EditableBook {
  return {
    name: book.name ?? "",
    infoText: formatJson(book.info),
    place: book.place === null ? "" : String(book.place),
    ISBN: book.ISBN ?? "",
    isOut: Boolean(book.isOut),
  };
}

export default function BookDetailsTable({
  initialBooks,
  isHidden = false,
}: {
  initialBooks: BookDetail[];
  isHidden?: boolean;
}) {
  const router = useRouter();
  const [books, setBooks] = useState<BookDetail[]>(initialBooks);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditableBook | null>(null);
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  // 监听来自其他组件的编辑和删除事件
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const handleEditBook = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { bookNfcid } = customEvent.detail;
      const bookToEdit = books.find(b => b.bookNfcid === bookNfcid);
      if (bookToEdit) {
        startEdit(bookToEdit);
      }
    };

    const handleDeleteBook = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { bookNfcid } = customEvent.detail;
      handleDelete(bookNfcid);
    };

    window.addEventListener("edit-book", handleEditBook);
    window.addEventListener("delete-book", handleDeleteBook);

    return () => {
      window.removeEventListener("edit-book", handleEditBook);
      window.removeEventListener("delete-book", handleDeleteBook);
    };
  }, [books]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentEditingBook = useMemo(
    () => books.find((book) => book.bookNfcid === editingId) ?? null,
    [books, editingId]
  );

  const startEdit = (book: BookDetail) => {
    setEditingId(book.bookNfcid);
    setEditForm(toEditableBook(book));
    setError("");
  };

  const closeEdit = () => {
    setEditingId(null);
    setEditForm(null);
    setError("");
  };

  const handleDelete = async (bookNfcid: string) => {
    const confirmed = window.confirm("确定要删除这本实体书记录吗？");
    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/books/${encodeURIComponent(bookNfcid)}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "删除失败");
      }

      setBooks((prev) => prev.filter((book) => book.bookNfcid !== bookNfcid));
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "删除失败";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSave = async () => {
    if (!editingId || !editForm) return;

    let parsedInfo: unknown;
    try {
      parsedInfo = JSON.parse(editForm.infoText);
    } catch {
      setError("info 必须是合法 JSON");
      return;
    }

    const trimmedName = editForm.name.trim();
    const trimmedISBN = editForm.ISBN.trim();
    const placeValue = editForm.place.trim();
    const parsedPlace = placeValue === "" ? null : Number(placeValue);

    if (placeValue !== "" && Number.isNaN(parsedPlace)) {
      setError("place 必须是数字或留空");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/books/${encodeURIComponent(editingId)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName || null,
          info: parsedInfo,
          place: parsedPlace,
          ISBN: trimmedISBN || null,
          isOut: editForm.isOut,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "更新失败");
      }

      const updatedBook = payload.data as BookDetail;
      setBooks((prev) => prev.map((book) => (book.bookNfcid === updatedBook.bookNfcid ? updatedBook : book)));
      closeEdit();
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "更新失败";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <div className="p-3 rounded-md bg-red-50 text-red-700 text-sm">{error}</div>}

      {!isHidden && (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">bookNfcid</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">info</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">isOut</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">place</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ISBN</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {books.map((book) => (
              <tr key={book.bookNfcid} className="hover:bg-gray-50 align-top">
                <td className="px-4 py-4 text-sm font-mono text-gray-900">{book.bookNfcid}</td>
                <td className="px-4 py-4 text-sm text-gray-700">{book.name || "-"}</td>
                <td className="px-4 py-4 text-xs text-gray-700 max-w-md">
                  <pre className="bg-gray-50 border border-gray-200 rounded p-2 whitespace-pre-wrap break-all">
                    {formatJson(book.info)}
                  </pre>
                </td>
                <td className="px-4 py-4 text-sm text-center text-gray-700">{book.isOut ? "true" : "false"}</td>
                <td className="px-4 py-4 text-sm text-center text-gray-700">{book.place ?? "-"}</td>
                <td className="px-4 py-4 text-sm text-gray-700">{book.ISBN || "-"}</td>
                <td className="px-4 py-4 text-sm text-center space-x-3">
                  <button
                    type="button"
                    onClick={() => startEdit(book)}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                    disabled={submitting}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(book.bookNfcid)}
                    className="text-red-600 hover:text-red-800 font-medium"
                    disabled={submitting}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {books.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-sm text-center text-gray-500">
                    当前条件下没有实体书记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {currentEditingBook && editForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-6 space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">Edit Book</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">bookNfcid (read-only)</label>
                <input
                  value={currentEditingBook.bookNfcid}
                  disabled
                  className="w-full border rounded-md p-2 bg-gray-100 text-gray-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">name</label>
                <input
                  value={editForm.name}
                  onChange={(event) => setEditForm((prev) => (prev ? { ...prev, name: event.target.value } : prev))}
                  className="w-full border rounded-md p-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">place</label>
                <input
                  value={editForm.place}
                  onChange={(event) => setEditForm((prev) => (prev ? { ...prev, place: event.target.value } : prev))}
                  className="w-full border rounded-md p-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">ISBN</label>
                <input
                  value={editForm.ISBN}
                  onChange={(event) => setEditForm((prev) => (prev ? { ...prev, ISBN: event.target.value } : prev))}
                  className="w-full border rounded-md p-2"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">info (JSON)</label>
              <textarea
                value={editForm.infoText}
                onChange={(event) => setEditForm((prev) => (prev ? { ...prev, infoText: event.target.value } : prev))}
                className="w-full border rounded-md p-2 h-48 font-mono text-sm"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={editForm.isOut}
                onChange={(event) => setEditForm((prev) => (prev ? { ...prev, isOut: event.target.checked } : prev))}
              />
              isOut
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={closeEdit}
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
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
