"use client";

import Link from "next/link";
import {
  Download,
  ExternalLink,
  MessageSquareText,
  RefreshCw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  deleteReviewAsAdmin,
  fetchAllReviews,
  fetchReviewPage,
  fetchReviewSummary,
  type ReviewRecord,
  type ReviewSummary,
} from "@/services/reviews";

const cardClass =
  "rounded-2xl border border-[#E8DED0] bg-white p-4 shadow-[0_2px_10px_rgba(74,46,35,.06)]";

function formatReviewDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Tanggal tidak tersedia"
    : date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function csvCell(value: string): string {
  const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replaceAll('"', '""')}"`;
}

function downloadCsv(reviews: ReviewRecord[]) {
  const rows = [
    ["Tanggal", "Pengunjung", "Rating", "Komentar"],
    ...reviews.map((review) => [
      review.createdAt,
      review.name,
      String(review.rating),
      review.comment,
    ]),
  ];
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "laporan-ulasan-pengunjung.csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function AdminReviewPanel({
  onSummaryChange,
}: {
  onSummaryChange: (summary: ReviewSummary) => void;
}) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [latestReviews, setLatestReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [allReviewsOpen, setAllReviewsOpen] = useState(false);
  const [allReviews, setAllReviews] = useState<ReviewRecord[]>([]);
  const [allReviewsLoading, setAllReviewsLoading] = useState(false);
  const [allReviewsError, setAllReviewsError] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [summaryResult, reviewsResult] = await Promise.allSettled([
      fetchReviewSummary(),
      fetchReviewPage(1, 4),
    ]);

    if (summaryResult.status === "fulfilled") {
      setSummary(summaryResult.value);
      onSummaryChange(summaryResult.value);
    }
    if (reviewsResult.status === "fulfilled") {
      setLatestReviews(reviewsResult.value.reviews);
    }
    if (summaryResult.status === "rejected" || reviewsResult.status === "rejected") {
      const failures = [
        summaryResult.status === "rejected"
          ? summaryResult.reason
          : null,
        reviewsResult.status === "rejected" ? reviewsResult.reason : null,
      ].filter((reason): reason is unknown => reason !== null);
      setError(
        failures
          .map((reason) =>
            reason instanceof Error ? reason.message : "Gagal memuat ulasan.",
          )
          .join(" "),
      );
    }
    setLoading(false);
  }, [onSummaryChange]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchReviewSummary(), fetchReviewPage(1, 4)]).then(
      ([summaryResult, reviewsResult]) => {
        if (!active) return;
        if (summaryResult.status === "fulfilled") {
          setSummary(summaryResult.value);
          onSummaryChange(summaryResult.value);
        }
        if (reviewsResult.status === "fulfilled") {
          setLatestReviews(reviewsResult.value.reviews);
        }
        if (summaryResult.status === "rejected" || reviewsResult.status === "rejected") {
          const failures = [
            summaryResult.status === "rejected" ? summaryResult.reason : null,
            reviewsResult.status === "rejected" ? reviewsResult.reason : null,
          ].filter((reason): reason is unknown => reason !== null);
          setError(
            failures
              .map((reason) =>
                reason instanceof Error ? reason.message : "Gagal memuat ulasan.",
              )
              .join(" "),
          );
        }
        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, [onSummaryChange]);

  async function showAllReviews() {
    setAllReviewsOpen(true);
    setAllReviewsLoading(true);
    setAllReviewsError(null);
    try {
      setAllReviews(await fetchAllReviews());
    } catch (loadError) {
      setAllReviewsError(
        loadError instanceof Error ? loadError.message : "Gagal memuat semua ulasan.",
      );
    } finally {
      setAllReviewsLoading(false);
    }
  }

  async function exportReviews() {
    setExporting(true);
    setError(null);
    try {
      downloadCsv(await fetchAllReviews());
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "Gagal mengekspor laporan ulasan.",
      );
    } finally {
      setExporting(false);
    }
  }

  async function removeReview(review: ReviewRecord) {
    if (!window.confirm(`Hapus ulasan dari ${review.name}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    setDeletingReviewId(review.id);
    setAllReviewsError(null);
    try {
      await deleteReviewAsAdmin(review.id);
      setAllReviews((current) => current.filter((item) => item.id !== review.id));
      await load();
    } catch (deleteError) {
      setAllReviewsError(
        deleteError instanceof Error ? deleteError.message : "Gagal menghapus ulasan.",
      );
    } finally {
      setDeletingReviewId(null);
    }
  }

  const chartData = summary?.dailyCounts ?? [];
  const chartMax = Math.max(...chartData.map((item) => item.count), 1);
  const points = chartData
    .map((item, index) => {
      const x = chartData.length <= 1 ? 50 : (index / (chartData.length - 1)) * 100;
      const y = 36 - (item.count / chartMax) * 28;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <>
      <aside className="space-y-4">
        <section className={cardClass}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#A35C43]">
                Suara pengunjung
              </p>
              <h2 className="mt-1 text-base font-bold text-[#4A2E23]">
                Ringkasan ulasan
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              aria-label="Muat ulang ulasan"
              className="rounded-full border border-[#E8DED0] p-2 text-[#806B5C] hover:bg-[#F8F3EC] disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <span className="text-3xl font-bold leading-none text-[#4A2E23]">
              {loading ? "—" : (summary?.averageRating ?? 0).toFixed(1)}
            </span>
            <span className="pb-0.5 text-sm text-[#9A8B7D]">/ 5.0</span>
            <span className="mb-1 ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#94723D]">
              <Star size={13} fill="currentColor" />
              {loading ? "Memuat..." : `${summary?.reviewCount ?? 0} ulasan`}
            </span>
          </div>

          <div className="mt-4 rounded-xl bg-[#FBF7F0] px-3 py-2">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-[10px] font-semibold text-[#715B4A]">
                Tren 7 hari terakhir
              </p>
              <span className="text-[9px] text-[#A1968B]">ulasan/hari</span>
            </div>
            {chartData.length ? (
              <>
                <svg
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Grafik jumlah ulasan selama tujuh hari terakhir"
                  className="h-20 w-full overflow-visible"
                >
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#A35C43"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="flex justify-between text-[8px] text-[#A1968B]">
                  <span>{chartData[0].date.slice(5)}</span>
                  <span>{chartData[chartData.length - 1].date.slice(5)}</span>
                </div>
              </>
            ) : (
              <p className="py-6 text-center text-[10px] text-[#9A8B7D]">
                Belum ada data tren.
              </p>
            )}
          </div>
        </section>

        <section className={cardClass}>
          <h2 className="text-sm font-bold text-[#4A2E23]">Aksi cepat</h2>
          <div className="mt-3 grid gap-2">
            <button
              type="button"
              onClick={() => void showAllReviews()}
              className="flex items-center gap-2 rounded-xl bg-[#F7F0E6] px-3 py-2.5 text-left text-xs font-semibold text-[#4A2E23] hover:bg-[#EFE3D2]"
            >
              <MessageSquareText size={15} className="text-[#A35C43]" />
              Moderasi ulasan
            </button>
            <button
              type="button"
              onClick={() => void exportReviews()}
              disabled={exporting}
              className="flex items-center gap-2 rounded-xl bg-[#F7F0E6] px-3 py-2.5 text-left text-xs font-semibold text-[#4A2E23] hover:bg-[#EFE3D2] disabled:opacity-60"
            >
              <Download size={15} className="text-[#A35C43]" />
              {exporting ? "Menyiapkan laporan..." : "Export laporan ulasan"}
            </button>
            <Link
              href="/user/dashboard"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-xl bg-[#F7F0E6] px-3 py-2.5 text-xs font-semibold text-[#4A2E23] hover:bg-[#EFE3D2]"
            >
              <ExternalLink size={15} className="text-[#A35C43]" />
              Lihat halaman publik
            </Link>
          </div>
        </section>

        <section id="latest-reviews" className={cardClass}>
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#4A2E23]">Ulasan terbaru</h2>
              <p className="mt-0.5 text-[10px] text-[#918477]">
                Ulasan umum Kampung Budaya
              </p>
            </div>
            <button
              type="button"
              onClick={() => void showAllReviews()}
              className="text-[10px] font-semibold text-[#A35C43] hover:underline"
            >
              Lihat semua
            </button>
          </header>

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-[#EACCC2] bg-[#FFF3EF] p-3 text-[10px] text-[#9B3D32]"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-2 font-bold underline"
              >
                Coba lagi
              </button>
            </div>
          )}

          {loading && (
            <p className="py-5 text-center text-xs text-[#918477]">Memuat ulasan...</p>
          )}
          {!loading && !error && latestReviews.length === 0 && (
            <p className="py-5 text-center text-xs text-[#918477]">
              Belum ada ulasan dari pengunjung.
            </p>
          )}
          {!loading && latestReviews.length > 0 && (
            <ul className="mt-3 divide-y divide-[#F1EAE1]">
              {latestReviews.map((review) => (
                <li key={review.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-[#4A2E23]">
                      {review.name}
                    </p>
                    <span className="shrink-0 text-[10px] text-[#A37534]">
                      {"★".repeat(review.rating)}
                      <span className="text-[#DED4C6]">
                        {"★".repeat(5 - review.rating)}
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-[#73665A]">
                    {review.comment}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[9px] text-[#A1968B]">
                    <span>Ulasan umum</span>
                    <time dateTime={review.createdAt}>
                      {formatReviewDate(review.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      {allReviewsOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#211711]/65 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAllReviewsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-reviews-title"
            className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E8DED0] bg-[#FFF9F1] shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-[#E8DED0] px-5 py-4">
              <div>
                <h2 id="admin-reviews-title" className="font-bold text-[#4A2E23]">
                  Moderasi ulasan
                </h2>
                <p className="mt-1 text-xs text-[#918477]">
                  {allReviews.length} ulasan dimuat dari API
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup moderasi ulasan"
                onClick={() => setAllReviewsOpen(false)}
                className="rounded-full p-2 text-[#806B5C] hover:bg-[#F1E7DA]"
              >
                <X size={18} />
              </button>
            </header>
            {allReviewsError && (
              <div
                role="alert"
                className="mx-5 mt-4 rounded-lg bg-[#FFF0ED] p-3 text-xs text-[#9B3D32]"
              >
                <p>{allReviewsError}</p>
                <button
                  type="button"
                  onClick={() => void showAllReviews()}
                  className="mt-2 font-semibold underline"
                >
                  Coba lagi
                </button>
              </div>
            )}
            <div className="max-h-[calc(85vh-76px)] overflow-y-auto p-5">
              {allReviewsLoading ? (
                <p className="py-8 text-center text-sm text-[#918477]">
                  Memuat semua ulasan...
                </p>
              ) : allReviews.length === 0 && !allReviewsError ? (
                <p className="py-8 text-center text-sm text-[#918477]">
                  Belum ada ulasan dari pengunjung.
                </p>
              ) : (
                <ul className="space-y-3">
                  {allReviews.map((review) => (
                    <li
                      key={review.id}
                      className="rounded-xl border border-[#E8DED0] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#4A2E23]">
                            {review.name}
                          </p>
                          <p className="mt-1 text-xs text-[#A37534]">
                            {"★".repeat(review.rating)}
                            <span className="text-[#DED4C6]">
                              {"★".repeat(5 - review.rating)}
                            </span>
                            <span className="ml-2 text-[#918477]">
                              {formatReviewDate(review.createdAt)} · Ulasan umum
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={deletingReviewId === review.id}
                          onClick={() => void removeReview(review)}
                          aria-label={`Hapus ulasan dari ${review.name}`}
                          className="shrink-0 rounded-lg border border-[#EBD7D0] p-2 text-[#A34A3E] hover:bg-[#FFF0ED] disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#63574C]">
                        {review.comment}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
