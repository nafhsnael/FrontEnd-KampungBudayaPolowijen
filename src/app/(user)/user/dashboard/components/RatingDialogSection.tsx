import { FormEvent, useState } from "react";
import { Star, X } from "lucide-react";
import { createReview, type ReviewCategory } from "@/services/reviews";

const CATEGORIES: Array<{ value: ReviewCategory; label: string }> = [
  { value: "umkm", label: "UMKM" },
  { value: "event", label: "Event" },
  { value: "paket_kunjungan", label: "Paket Kunjungan" },
];

export default function RatingDialogSection({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<ReviewCategory>("umkm");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createReview({ category, rating, comment: comment.trim() });
      setSubmitted(true);
      setComment("");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal mengirim ulasan.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#211711]/65 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="rating-heading"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[420px] rounded-[8px] bg-[#fbf7ee] p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9b3d32]">
              Masukan pengunjung
            </p>
            <h2 id="rating-heading" className="mt-1 text-xl font-extrabold">
              Bagaimana pengalamanmu?
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup rating"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center text-[#51473d]"
          >
            <X size={20} />
          </button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#71665b]">
          Bagikan penilaianmu untuk membantu kami merawat pengalaman di Kampung
          Budaya Polowijen.
        </p>
        {submitted ? (
          <p role="status" className="mt-4 rounded-lg bg-[#E8F3E9] p-3 text-sm text-[#3D6B45]">
            Terima kasih, ulasanmu berhasil dikirim.
          </p>
        ) : (
          <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
            <label className="block text-sm font-medium text-[#51473d]">
              Kategori yang diulas
              <select
                value={category}
                onChange={(event) => {
                  const selected = CATEGORIES.find(
                    (item) => item.value === event.target.value,
                  );
                  if (selected) setCategory(selected.value);
                }}
                className="mt-1.5 block w-full rounded-lg border border-[#E5DDCB] bg-white px-3 py-2 text-sm text-[#3D2018] focus:border-[#C59B4E] focus:outline-none"
              >
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend className="text-sm font-medium text-[#51473d]">
                Rating
              </legend>
              <div className="mt-1 flex gap-1">
                {Array.from({ length: 5 }, (_, index) => {
                  const value = index + 1;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} dari 5 bintang`}
                      aria-pressed={rating === value}
                      className="rounded p-1 text-[#C59B4E] focus-visible:outline-2 focus-visible:outline-[#3D2018]"
                    >
                      <Star
                        size={24}
                        fill={value <= rating ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <label className="block text-sm font-medium text-[#51473d]">
              Komentar
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={2000}
                required
                rows={4}
                className="mt-1.5 block w-full resize-y rounded-lg border border-[#E5DDCB] bg-white px-3 py-2 text-sm text-[#3D2018] focus:border-[#C59B4E] focus:outline-none"
                placeholder="Ceritakan pengalamanmu..."
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-[#9b3d32]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-[#8B3F31] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#713328] disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Mengirim..." : "Kirim ulasan"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
