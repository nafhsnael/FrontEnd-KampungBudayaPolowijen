import { X } from "lucide-react";

export default function RatingDialogSection({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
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
        <p role="status" className="mt-4 text-sm text-[#9b3d32]">
          Fitur rating belum tersedia karena API ulasan belum terhubung.
        </p>
      </section>
    </div>
  );
}
