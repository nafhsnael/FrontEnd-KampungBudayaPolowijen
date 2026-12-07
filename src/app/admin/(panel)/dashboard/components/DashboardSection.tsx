"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Eye,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import EventFormSection from "../../events/components/EventFormSection";
import {
  deleteEventItem,
  fetchEventItems,
  saveEventItem,
  type CatalogFormData,
  type EventIconKey,
  type EventRecord,
} from "@/services/admin-content";
import AdminReviewPanel from "./AdminReviewPanel";
import type { ReviewSummary } from "@/services/reviews";

const CATEGORY_LABELS: Record<EventIconKey, string> = {
  event: "Kegiatan",
  theater: "Seni & topeng",
  dance: "Tari",
  craft: "Kerajinan",
  community: "Komunitas",
};

const STATUS_FILTERS = [
  { value: "Semua", label: "Semua" },
  { value: "Upcoming", label: "Akan datang" },
  { value: "Ongoing", label: "Berlangsung" },
  { value: "Completed", label: "Selesai" },
] as const;

const STATUS_STYLES: Record<string, string> = {
  Upcoming: "bg-[#F7EEDC] text-[#98713A]",
  Ongoing: "bg-[#E8F3E9] text-[#4C7955]",
  Completed: "bg-[#F1EAE2] text-[#7D6E60]",
};

function formatEventDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function EventPoster({
  event,
  className,
}: {
  event: EventRecord;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!event.posterUrl || failed) {
    return (
      <span className={`${className} flex items-center justify-center bg-[#F0E7DA] text-[#A8845E]`}>
        <CalendarDays size={18} aria-hidden="true" />
      </span>
    );
  }
  return (
    <Image
      src={event.posterUrl}
      alt=""
      width={64}
      height={48}
      unoptimized
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
    />
  );
}

export default function AdminDashboardContent() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await fetchEventItems());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Gagal memuat konten kegiatan.",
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
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat konten kegiatan.",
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

  const filteredEvents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id-ID");
    return events.filter((event) => {
      const matchesSearch =
        !term ||
        event.name.toLocaleLowerCase("id-ID").includes(term) ||
        event.description.toLocaleLowerCase("id-ID").includes(term);
      const matchesStatus =
        statusFilter === "Semua" || event.status === statusFilter;
      const matchesCategory =
        categoryFilter === "Semua" || event.iconKey === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [categoryFilter, events, search, statusFilter]);

  const upcomingCount = events.filter((event) => event.status === "Upcoming").length;
  const ongoingCount = events.filter((event) => event.status === "Ongoing").length;
  const handleReviewSummary = useCallback((summary: ReviewSummary) => {
    setReviewSummary(summary);
  }, []);

  async function saveEvent(data: CatalogFormData, posterFile: File | null) {
    const event = editingEvent;
    if (!event) return;
    setSaving(true);
    setError(null);
    try {
      await saveEventItem(event.id, data, posterFile);
      setEditingEvent(null);
      await loadEvents();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Gagal menyimpan kegiatan.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeEvent(event: EventRecord) {
    if (!window.confirm(`Hapus konten "${event.name}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    setDeletingEventId(event.id);
    setError(null);
    try {
      await deleteEventItem(event.id);
      setEvents((current) => current.filter((item) => item.id !== event.id));
      if (selectedEvent?.id === event.id) setSelectedEvent(null);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Gagal menghapus kegiatan.",
      );
    } finally {
      setDeletingEventId(null);
    }
  }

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
                Kelola kegiatan budaya dan pantau suara pengunjung.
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

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {metrics.map(({ label, value, helper, icon: Icon, iconClass }) => (
              <article
                key={label}
                className="rounded-2xl border border-[#E8DED0] bg-white p-3 shadow-[0_2px_10px_rgba(74,46,35,.05)] sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-medium text-[#91867E]">{label}</p>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full ${iconClass}`}>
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

          <section className="overflow-hidden rounded-2xl border border-[#E8DED0] bg-white shadow-[0_2px_10px_rgba(74,46,35,.05)]">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE9E1] px-4 py-4">
              <div>
                <h2 className="text-sm font-bold text-[#4A2E23]">
                  Manajemen konten &amp; cerita
                </h2>
                <p className="mt-1 text-[10px] text-[#91867E]">
                  Daftar kegiatan budaya yang dikelola dari Admin Event.
                </p>
              </div>
              <Link
                href="/admin/events"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A2E23] px-3 py-2 text-[10px] font-semibold text-[#FFF8EC] transition hover:bg-[#684333]"
              >
                <Plus size={14} aria-hidden="true" />
                Tambah konten
              </Link>
            </header>

            <div className="border-b border-[#F0EBE5] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5" aria-label="Filter status">
                  {STATUS_FILTERS.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => setStatusFilter(filter.value)}
                      aria-pressed={statusFilter === filter.value}
                      className={`rounded-full px-3 py-1.5 text-[10px] font-semibold transition ${
                        statusFilter === filter.value
                          ? "bg-[#4A2E23] text-white"
                          : "bg-[#F7F3ED] text-[#807468] hover:bg-[#EFE6D9]"
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                  <label className="relative min-w-[170px] flex-1 sm:flex-none">
                    <span className="sr-only">Cari konten</span>
                    <Search
                      size={14}
                      aria-hidden="true"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A1968B]"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Cari kegiatan..."
                      className="h-8 w-full rounded-lg border border-[#E8DED0] bg-white pl-9 pr-3 text-[10px] text-[#4A2E23] outline-none focus:border-[#B9945A]"
                    />
                  </label>
                  <label>
                    <span className="sr-only">Filter kategori</span>
                    <select
                      value={categoryFilter}
                      onChange={(event) => setCategoryFilter(event.target.value)}
                      className="h-8 rounded-lg border border-[#E8DED0] bg-white px-2 text-[10px] text-[#715B4A] outline-none focus:border-[#B9945A]"
                    >
                      <option value="Semua">Semua kategori</option>
                      {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EACCC2] bg-[#FFF3EF] px-3 py-2 text-xs text-[#9B3D32]"
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => void loadEvents()}
                  className="font-semibold underline"
                >
                  Coba lagi
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead className="border-b border-[#F0EBE5] bg-[#FFFCF8] text-[9px] text-[#958A81]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Konten</th>
                    <th className="px-3 py-3 font-medium">Kategori</th>
                    <th className="px-3 py-3 font-medium">Tanggal</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EEE9]">
                  {loading && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-xs text-[#8D8278]">
                        Memuat konten...
                      </td>
                    </tr>
                  )}
                  {!loading && !error && filteredEvents.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-xs text-[#8D8278]">
                        {events.length === 0
                          ? "Belum ada konten kegiatan."
                          : "Tidak ada konten yang sesuai dengan filter."}
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    filteredEvents.map((event) => (
                      <tr key={event.id} className="text-[10px] text-[#685A51] hover:bg-[#FFFCF7]">
                        <td className="px-4 py-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <EventPoster
                              event={event}
                              className="h-11 w-14 shrink-0 rounded-lg"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#4A342A]">
                                {event.name}
                              </p>
                              <p className="mt-1 line-clamp-1 text-[9px] text-[#9A9087]">
                                {event.description || "Belum ada deskripsi"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          {CATEGORY_LABELS[event.iconKey] ?? "Kegiatan"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {formatEventDate(event.eventDate)}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${STATUS_STYLES[event.status] ?? "bg-[#F1EAE2] text-[#7D6E60]"}`}>
                            {event.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedEvent(event)}
                              aria-label={`Lihat ${event.name}`}
                              className="rounded-lg border border-[#E8DED0] p-1.5 text-[#806B5C] hover:bg-[#F7F0E6]"
                            >
                              <Eye size={13} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingEvent(event)}
                              aria-label={`Edit ${event.name}`}
                              className="rounded-lg border border-[#E8DED0] p-1.5 text-[#806B5C] hover:bg-[#F7F0E6]"
                            >
                              <Pencil size={13} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingEventId === event.id}
                              onClick={() => void removeEvent(event)}
                              aria-label={`Hapus ${event.name}`}
                              className="rounded-lg border border-[#EBD7D0] p-1.5 text-[#A34A3E] hover:bg-[#FFF0ED] disabled:opacity-50"
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <footer className="flex items-center justify-between border-t border-[#EFE9E1] px-4 py-3 text-[9px] text-[#8A8178]">
              <span>
                Menampilkan {filteredEvents.length} dari {events.length} kegiatan
              </span>
              <Link
                href="/admin/events"
                className="font-semibold text-[#A35C43] hover:underline"
              >
                Kelola semua event
              </Link>
            </footer>
          </section>
        </main>

        <AdminReviewPanel onSummaryChange={handleReviewSummary} />
      </div>

      {editingEvent && (
        <EventFormSection
          key={editingEvent.id}
          isOpen
          event={editingEvent}
          saving={saving}
          error={error}
          onClose={() => setEditingEvent(null)}
          onSave={saveEvent}
        />
      )}

      {selectedEvent && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#211711]/65 p-4"
          role="presentation"
          onMouseDown={(mouseEvent) => {
            if (mouseEvent.target === mouseEvent.currentTarget) {
              setSelectedEvent(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-event-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E8DED0] bg-[#FFF9F1] shadow-2xl"
          >
            <EventPoster
              event={selectedEvent}
              className="h-48 w-full bg-[#F0E7DA]"
            />
            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="dashboard-event-title" className="text-lg font-bold text-[#4A2E23]">
                    {selectedEvent.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#8D8278]">
                    {CATEGORY_LABELS[selectedEvent.iconKey]} · {formatEventDate(selectedEvent.eventDate)}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${STATUS_STYLES[selectedEvent.status] ?? "bg-[#F1EAE2] text-[#7D6E60]"}`}>
                  {selectedEvent.status}
                </span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#685A51]">
                {selectedEvent.description || "Belum ada deskripsi kegiatan."}
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="rounded-xl border border-[#E8DED0] px-4 py-2 text-xs font-semibold text-[#715B4A] hover:bg-white"
                >
                  Tutup
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
