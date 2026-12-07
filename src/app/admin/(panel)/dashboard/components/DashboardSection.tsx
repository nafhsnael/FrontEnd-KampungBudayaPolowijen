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
import AdminReviewPanel from "./AdminReviewPanel";
import DashboardUsersSection from "./DashboardUsersSection";
import type { ReviewSummary } from "@/services/reviews";

export default function AdminDashboardContent() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);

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
      value: loading ? "—" : String(events.length),
      helper: "Kegiatan budaya",
      icon: FileText,
      iconClass: "bg-[#F4EBDD] text-[#9A6E3A]",
    },
    {
      label: "Akan datang",
      value: loading ? "—" : String(upcomingCount),
      helper: "Event terjadwal",
      icon: CalendarDays,
      iconClass: "bg-[#F7EEDC] text-[#B18442]",
    },
    {
      label: "Berlangsung",
      value: loading ? "—" : String(ongoingCount),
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
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A35C43]">
                Panel admin
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#4A2E23] sm:text-3xl">
                Selamat datang, Admin
              </h1>
              <p className="mt-1 text-xs text-[#8D8278]">
                Kelola data pengguna dan pantau suara pengunjung.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadEvents()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8DED0] bg-white px-3 py-2 text-xs font-semibold text-[#715B4A] hover:bg-[#FBF7F0] disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Muat ulang
            </button>
          </header>

          {eventError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EACCC2] bg-[#FFF3EF] px-3 py-2 text-xs text-[#9B3D32]"
            >
              <span>{eventError}</span>
              <button
                type="button"
                onClick={() => void loadEvents()}
                className="font-semibold underline"
              >
                Coba lagi
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {metrics.map(({ label, value, helper, icon: Icon, iconClass }) => (
              <article
                key={label}
                className="rounded-2xl border border-[#E8DED0] bg-white p-3 shadow-[0_2px_10px_rgba(74,46,35,.05)] sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-medium text-[#91867E]">{label}</p>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${iconClass}`}
                  >
                    <Icon size={15} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold leading-none text-[#4A2E23]">
                  {value}
                </p>
                <p className="mt-1.5 text-[9px] text-[#A1968B]">{helper}</p>
              </article>
            ))}
          </div>

          <DashboardUsersSection />
        </main>

        <AdminReviewPanel onSummaryChange={handleReviewSummary} />
      </div>
    </section>
  );
}
