"use client";

import {
  ArrowUpRight,
  CalendarDays,
  FileText,
  RefreshCw,
  Star,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  fetchEventItems,
  type EventRecord,
} from "@/services/admin-content";
import AdminDashboardSidebar from "./AdminDashboardSidebar";
import DashboardUsersSection from "./DashboardUsersSection";
import {
  fetchReviewPage,
  type ReviewRecord,
  type ReviewSummary,
} from "@/services/reviews";

const REVIEW_CATEGORIES = {
  umkm: "UMKM",
  event: "Event",
  paket_kunjungan: "Paket Kunjungan",
} as const;

export default function AdminDashboardContent() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reviewsReload, setReviewsReload] = useState(0);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setEventError(null);
    try {
      setEvents(await fetchEventItems());
    } catch (loadError) {
      setEventError(
        loadError instanceof Error
          ? loadError.message
          : "Gagal memuat ringkasan kegiatan.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchReviewPage(1, 5)
      .then((result) => {
        if (!active) return;
        setReviews(result.reviews);
        setReviewsError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setReviewsError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat riwayat ulasan.",
        );
      })
      .finally(() => {
        if (active) setReviewsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reviewsReload]);

  function reloadReviews() {
    setReviewsLoading(true);
    setReviewsError(null);
    setReviewsReload((current) => current + 1);
  }

  useEffect(() => {
    let active = true;
    fetchEventItems()
      .then((items) => {
        if (active) setEvents(items);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setEventError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat ringkasan kegiatan.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const upcomingCount = events.filter((event) => event.status === "Upcoming").length;
  const ongoingCount = events.filter((event) => event.status === "Ongoing").length;
  const handleReviewSummary = useCallback((summary: ReviewSummary) => {
    setReviewSummary(summary);
  }, []);

  const metrics = [
    {
      label: "Total konten",
      value: loading || eventError ? "—" : String(events.length),
      helper: "Kegiatan budaya",
      icon: FileText,
      iconClass: "bg-[#F4EBDD] text-[#9A6E3A]",
    },
    {
      label: "Akan datang",
      value: loading || eventError ? "—" : String(upcomingCount),
      helper: "Event terjadwal",
      icon: CalendarDays,
      iconClass: "bg-[#F7EEDC] text-[#B18442]",
    },
    {
      label: "Berlangsung",
      value: loading || eventError ? "—" : String(ongoingCount),
      helper: "Event aktif",
      icon: ArrowUpRight,
      iconClass: "bg-[#E8F3E9] text-[#5C8765]",
    },
    {
      label: "Rata-rata rating",
      value:
        reviewSummary === null ? "—" : reviewSummary.averageRating.toFixed(1),
      helper:
        reviewSummary === null
          ? "Data ulasan"
          : `dari ${reviewSummary.reviewCount} ulasan`,
      icon: Star,
      iconClass: "bg-[#F5E8E3] text-[#B96E5A]",
    },
  ];

  return (
    <section className="mx-auto max-w-[1600px]">
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(290px,3fr)]">
        <main className="min-w-0 space-y-5">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A35C43]">
                Panel admin
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#4A2E23] sm:text-3xl">
                Selamat datang, Admin
              </h1>
              <p className="mt-1 text-sm text-[#8D8278]">
                Kelola data pengguna dan pantau suara pengunjung.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadEvents()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8DED0] bg-white px-3 py-2 text-sm font-semibold text-[#715B4A] hover:bg-[#FBF7F0] disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Muat ulang
            </button>
          </header>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {metrics.map(({ label, value, helper, icon: Icon, iconClass }) => (
              <article
                key={label}
                className="rounded-2xl border border-[#E8DED0] bg-white p-3 shadow-[0_2px_10px_rgba(74,46,35,.05)] sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[#91867E]">{label}</p>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${iconClass}`}
                  >
                    <Icon size={15} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold leading-none text-[#4A2E23]">
                  {value}
                </p>
                <p className="mt-1.5 text-xs text-[#A1968B]">{helper}</p>
              </article>
            ))}
          </div>

          <DashboardUsersSection />
        </main>

        <AdminDashboardSidebar
          events={events}
          eventsLoading={loading}
          eventsError={eventError}
          onSummaryChange={handleReviewSummary}
        />
      </div>

      <section
        aria-labelledby="review-history-title"
        className="mt-5 rounded-2xl border border-[#E5DDCB] bg-[#FDF8F2] p-4 shadow-[0_2px_10px_rgba(74,46,35,.05)] sm:p-5"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#A35C43]">
              Suara pengunjung
            </p>
            <h2
              id="review-history-title"
              className="mt-1 text-lg font-bold text-[#3D2018] sm:text-xl"
            >
              Riwayat Pengisi Ulasan
            </h2>
            <p className="mt-1 text-sm text-[#75685F]">
              Lima ulasan terbaru dari pengunjung.
            </p>
          </div>
          <button
            type="button"
            onClick={reloadReviews}
            disabled={reviewsLoading}
            aria-label="Muat ulang riwayat ulasan"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5DDCB] bg-white px-3 py-2 text-sm font-semibold text-[#715B4A] hover:bg-[#FBF7F0] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={reviewsLoading ? "animate-spin" : ""}
              aria-hidden="true"
            />
            Muat ulang
          </button>
        </header>

        {reviewsError ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#EACCC2] bg-[#FFF3EF] p-4 text-sm text-[#9B3D32]"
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
          <p role="status" className="py-8 text-center text-sm text-[#75685F]">
            Memuat riwayat ulasan...
          </p>
        ) : reviews.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#75685F]">
            Belum ada ulasan dari pengunjung.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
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
                <li
                  key={review.id}
                  className="rounded-xl border border-[#E5DDCB] bg-white p-4"
                >
                  <article>
                    <header className="flex flex-wrap items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5DDCB] bg-[#F4EBDD] text-base font-bold text-[#3D2018]"
                      >
                        {name.trim().charAt(0).toLocaleUpperCase("id-ID") || "P"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h3 className="text-base font-semibold text-[#3D2018]">
                            {name}
                          </h3>
                          <span className="rounded-full border border-[#E5DDCB] bg-[#FDF8F2] px-2.5 py-1 text-xs font-medium text-[#715B4A]">
                            {review.category
                              ? REVIEW_CATEGORIES[review.category]
                              : "Belum dikategorikan"}
                          </span>
                        </div>
                        <time
                          dateTime={review.createdAt || undefined}
                          className="mt-1 block text-xs text-[#75685F]"
                        >
                          {createdAt}
                        </time>
                      </div>
                      <span
                        className="inline-flex items-center gap-1 text-sm font-semibold text-[#C59B4E]"
                        aria-label={`Rating ${review.rating} dari 5 bintang`}
                      >
                        <Star size={15} fill="currentColor" aria-hidden="true" />
                        {review.rating}/5
                      </span>
                    </header>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#3D2018]">
                      {review.comment}
                    </p>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
