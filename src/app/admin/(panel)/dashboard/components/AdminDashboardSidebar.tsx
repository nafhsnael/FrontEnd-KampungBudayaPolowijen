"use client";

import Link from "next/link";
import {
  CalendarDays,
  RefreshCw,
  Star,
  Store,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  fetchUmkmItems,
  type EventRecord,
  type UmkmRecord,
} from "@/services/admin-content";
import {
  fetchReviewSummary,
  fetchReviewPage,
  type ReviewRecord,
  type ReviewSummary,
} from "@/services/reviews";

const cardClass =
  "rounded-2xl border border-[#E8DED0] bg-white p-4 shadow-[0_2px_10px_rgba(74,46,35,.06)]";

const reviewCategories = {
  umkm: "UMKM",
  event: "Event",
  paket_kunjungan: "Paket Kunjungan",
} as const;

function safeImageStyle(imageUrl: string | null | undefined) {
  if (!imageUrl) return undefined;
  try {
    const url = new URL(imageUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    return { backgroundImage: `url("${url.href.replace(/["\\]/g, "")}")` };
  } catch {
    return undefined;
  }
}

function formatEventDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "Tanggal belum ditentukan"
    : date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
}

function getNearestEvent(events: EventRecord[]): EventRecord | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return events
    .map((event) => ({
      event,
      date: new Date(`${event.eventDate.slice(0, 10)}T00:00:00`),
    }))
    .filter(
      ({ event, date }) =>
        event.status.toLowerCase() !== "completed" &&
        !Number.isNaN(date.getTime()) &&
        date >= today,
    )
    .sort((left, right) => left.date.getTime() - right.date.getTime())[0]
    ?.event ?? null;
}

export default function AdminDashboardSidebar({
  events,
  eventsLoading,
  eventsError,
  onSummaryChange,
}: {
  events: EventRecord[];
  eventsLoading: boolean;
  eventsError: string | null;
  onSummaryChange: (summary: ReviewSummary) => void;
}) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryReload, setSummaryReload] = useState(0);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reviewsReload, setReviewsReload] = useState(0);
  const [umkm, setUmkm] = useState<UmkmRecord[]>([]);
  const [umkmLoading, setUmkmLoading] = useState(true);
  const [umkmError, setUmkmError] = useState<string | null>(null);
  const [umkmReload, setUmkmReload] = useState(0);

  function reloadSummary() {
    setSummaryLoading(true);
    setSummaryError(null);
    setSummaryReload((current) => current + 1);
  }

  function reloadUmkm() {
    setUmkmLoading(true);
    setUmkmError(null);
    setUmkmReload((current) => current + 1);
  }

  function reloadReviews() {
    setReviewsLoading(true);
    setReviewsError(null);
    setReviewsReload((current) => current + 1);
  }

  useEffect(() => {
    let active = true;

    fetchReviewSummary()
      .then((result) => {
        if (!active) return;
        setSummary(result);
        onSummaryChange(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setSummaryError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat ringkasan ulasan.",
          );
        }
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onSummaryChange, summaryReload]);

  useEffect(() => {
    let active = true;

    fetchReviewPage(1, 5)
      .then((result) => {
        if (!active) return;
        setReviews(result.reviews);
        setReviewsError(null);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setReviewsError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat riwayat ulasan.",
          );
        }
      })
      .finally(() => {
        if (active) setReviewsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reviewsReload]);

  useEffect(() => {
    let active = true;

    fetchUmkmItems()
      .then((items) => {
        if (active) setUmkm(items.slice(0, 3));
      })
      .catch((loadError: unknown) => {
        if (active) {
          setUmkmError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat data UMKM.",
          );
        }
      })
      .finally(() => {
        if (active) setUmkmLoading(false);
      });

    return () => {
      active = false;
    };
  }, [umkmReload]);

  const nearestEvent = useMemo(() => getNearestEvent(events), [events]);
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
    <aside className="space-y-4">
      <section className={cardClass}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#A35C43]">
              Suara pengunjung
            </p>
            <h2 className="mt-1 text-base font-bold text-[#4A2E23]">
              Ringkasan ulasan
            </h2>
          </div>
          <button
            type="button"
            onClick={reloadSummary}
            disabled={summaryLoading}
            aria-label="Muat ulang ulasan"
            className="rounded-full border border-[#E8DED0] p-2 text-[#806B5C] hover:bg-[#F8F3EC] disabled:opacity-50"
          >
            <RefreshCw size={14} className={summaryLoading ? "animate-spin" : ""} />
          </button>
        </div>

        <div className="mt-4 flex items-end gap-2">
          <span className="text-3xl font-bold leading-none text-[#4A2E23]">
            {summaryLoading ? "—" : (summary?.averageRating ?? 0).toFixed(1)}
          </span>
          <span className="pb-0.5 text-sm text-[#9A8B7D]">/ 5.0</span>
          <span className="mb-1 ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#94723D]">
            <Star size={13} fill="currentColor" />
            {summaryLoading ? "Memuat..." : `${summary?.reviewCount ?? 0} ulasan`}
          </span>
        </div>

        <div className="mt-4 rounded-xl bg-[#FBF7F0] px-3 py-2">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#715B4A]">
              Tren 7 hari terakhir
            </p>
            <span className="text-xs text-[#A1968B]">ulasan/hari</span>
          </div>
          {summaryError ? (
            <div role="alert" className="py-4 text-center text-sm text-[#9B3D32]">
              <p>{summaryError}</p>
              <button
                type="button"
                onClick={reloadSummary}
                className="mt-2 font-semibold underline"
              >
                Coba lagi
              </button>
            </div>
          ) : chartData.length ? (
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
              <div className="flex justify-between text-xs text-[#A1968B]">
                <span>{chartData[0].date.slice(5)}</span>
                <span>{chartData[chartData.length - 1].date.slice(5)}</span>
              </div>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-[#9A8B7D]">
              {summaryLoading ? "Memuat tren ulasan..." : "Belum ada data tren."}
            </p>
          )}
        </div>
      </section>

      <section
        aria-labelledby="review-history-title"
        className="rounded-2xl border border-[#E5DDCB] bg-[#FDF8F2] p-4 shadow-[0_2px_10px_rgba(74,46,35,.06)]"
      >
        <header className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#A35C43]">
              Suara pengunjung
            </p>
            <h2
              id="review-history-title"
              className="mt-1 text-base font-bold text-[#3D2018]"
            >
              Riwayat Pengisi Ulasan
            </h2>
            <p className="mt-1 text-xs text-[#75685F]">
              Lima ulasan terbaru.
            </p>
          </div>
          <button
            type="button"
            onClick={reloadReviews}
            disabled={reviewsLoading}
            aria-label="Muat ulang riwayat ulasan"
            className="shrink-0 rounded-full border border-[#E5DDCB] bg-white p-2 text-[#806B5C] hover:bg-[#FBF7F0] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={reviewsLoading ? "animate-spin" : ""}
              aria-hidden="true"
            />
          </button>
        </header>

        {reviewsError ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[#EACCC2] bg-[#FFF3EF] p-3 text-sm text-[#9B3D32]"
          >
            <p>{reviewsError}</p>
            <button
              type="button"
              onClick={reloadReviews}
              className="mt-2 font-semibold underline"
            >
              Coba lagi
            </button>
          </div>
        ) : reviewsLoading ? (
          <p role="status" className="py-6 text-center text-sm text-[#75685F]">
            Memuat riwayat ulasan...
          </p>
        ) : reviews.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#75685F]">
            Belum ada ulasan dari pengunjung.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E5DDCB]">
            {reviews.map((review) => {
              const name = review.name || "Pengunjung";
              const date = new Date(review.createdAt);
              const createdAt = Number.isNaN(date.getTime())
                ? "Waktu tidak tersedia"
                : date.toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  });

              return (
                <li key={review.id} className="py-3 first:pt-0 last:pb-0">
                  <article>
                    <header className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DDCB] bg-white text-sm font-bold text-[#3D2018]"
                      >
                        {name.trim().charAt(0).toLocaleUpperCase("id-ID") || "P"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-[#3D2018]">
                          {name}
                        </h3>
                        <span className="mt-0.5 inline-flex rounded-full border border-[#E5DDCB] bg-white px-2 py-0.5 text-xs font-medium text-[#715B4A]">
                          {review.category
                            ? reviewCategories[review.category]
                            : "Belum dikategorikan"}
                        </span>
                      </div>
                      <span
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#C59B4E]"
                        aria-label={`Rating ${review.rating} dari 5 bintang`}
                      >
                        <Star size={13} fill="currentColor" aria-hidden="true" />
                        {review.rating}/5
                      </span>
                    </header>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#3D2018]">
                      {review.comment}
                    </p>
                    <time
                      dateTime={review.createdAt || undefined}
                      className="mt-1.5 block text-xs text-[#75685F]"
                    >
                      {createdAt}
                    </time>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={cardClass}>
        <header className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#4A2E23]">3 UMKM</h2>
            <p className="mt-0.5 text-xs text-[#918477]">
              Data UMKM terbaru
            </p>
          </div>
          <button
            type="button"
            onClick={reloadUmkm}
            disabled={umkmLoading}
            aria-label="Muat ulang UMKM"
            className="rounded-full border border-[#E8DED0] p-2 text-[#806B5C] hover:bg-[#F8F3EC] disabled:opacity-50"
          >
            <RefreshCw size={13} className={umkmLoading ? "animate-spin" : ""} />
          </button>
        </header>

        {umkmError ? (
          <div role="alert" className="mt-3 rounded-xl bg-[#FBF7F0] p-3 text-sm text-[#9B3D32]">
            <p>{umkmError}</p>
            <button
              type="button"
              onClick={reloadUmkm}
              className="mt-2 font-semibold underline"
            >
              Coba lagi
            </button>
          </div>
        ) : umkmLoading ? (
          <p role="status" className="py-5 text-center text-xs text-[#918477]">
            Memuat UMKM...
          </p>
        ) : umkm.length === 0 ? (
          <p className="py-5 text-center text-xs text-[#918477]">
            Belum ada data UMKM.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#F1EAE1]">
            {umkm.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/umkm/${encodeURIComponent(item.id)}`}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EEE4D7] bg-[#F7F0E6] bg-cover bg-center text-[#A35C43]"
                    style={safeImageStyle(item.imageUrl)}
                    aria-hidden="true"
                  >
                    {!item.imageUrl && <Store size={16} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-[#4A2E23]">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-[#918477]">
                      {item.category || "UMKM"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={cardClass}>
        <header className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4EBDD] text-[#9A6E3A]">
            <CalendarDays size={15} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#4A2E23]">Event terdekat</h2>
            <p className="text-xs text-[#918477]">Agenda mendatang</p>
          </div>
        </header>

        {eventsLoading ? (
          <p role="status" className="py-5 text-center text-xs text-[#918477]">
            Memuat event...
          </p>
        ) : eventsError ? (
          <p className="py-5 text-center text-xs text-[#918477]">
            Informasi event belum tersedia.
          </p>
        ) : nearestEvent ? (
          <article className="mt-3 rounded-xl bg-[#FBF7F0] p-3">
            <span className="inline-flex rounded-full bg-[#F4E7D1] px-2 py-1 text-xs font-medium text-[#997346]">
              {formatEventDate(nearestEvent.eventDate)}
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#4A2E23]">
              {nearestEvent.name}
            </h3>
            {nearestEvent.description && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#73665A]">
                {nearestEvent.description}
              </p>
            )}
          </article>
        ) : (
          <p className="py-5 text-center text-xs text-[#918477]">
            Belum ada event mendatang.
          </p>
        )}
      </section>
    </aside>
  );
}
