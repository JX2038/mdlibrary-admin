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
      setError("bookNfcid is required.");
      return;
    }

    let parsedInfo: unknown;
    try {
      parsedInfo = JSON.parse(form.infoText);
    } catch {
      setError("info must be valid JSON.");
      return;
    }

    const placeValue = form.place.trim();
    const parsedPlace = placeValue === "" ? null : Number(placeValue);
    if (placeValue !== "" && Number.isNaN(parsedPlace)) {
      setError("place must be a number or empty.");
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
        throw new Error(payload?.error || "Failed to add book.");
      }

      setSuccess("Book added successfully!");
      setForm(initialForm);
      router.refresh();
      // setTimeout(handleClose, 1500); // We don't auto-close so they can add another
    } catch (err) {
      const message = err instanceof Error ? err.message : "An error occurred.";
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
        Add Book Manually
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-gray-900">Add Book Manually (No ISBN Required)</h2>
            
            {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}
            {success && <div className="text-green-600 text-sm bg-green-50 p-2 rounded flex justify-between">
              <span>{success}</span>
              <button type="button" onClick={handleClose} className="underline">Close</button>
            </div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">bookNfcid <span className="text-red-500">*</span></label>
                  <input
                    value={form.bookNfcid}
                    onChange={(e) => setForm({ ...form, bookNfcid: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="e.g. 04A1B2C3"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">name <span className="text-red-500">*</span></label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="Title of the book"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">place</label>
                  <input
                    value={form.place}
                    onChange={(e) => setForm({ ...form, place: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="e.g. 1"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">ISBN</label>
                  <input
                    value={form.ISBN}
                    onChange={(e) => setForm({ ...form, ISBN: e.target.value })}
                    className="w-full border rounded-md p-2"
                    placeholder="Leave empty if none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">info (JSON)</label>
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
                isOut
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save Book"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
