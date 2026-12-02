"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchPublicEventItems } from "@/services/public-content";
import type { EventRecord } from "@/services/admin-content";

export default function AgendaSection() {
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicEventItems()
      .then((events) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = events
          .filter((item) => new Date(item.eventDate) >= today)
          .sort((left, right) => left.eventDate.localeCompare(right.eventDate));
        if (active) setEvent(upcoming[0] ?? null);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Gagal memuat kegiatan.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="agenda"
      className="border-t border-[#e5ded0] pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0"
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9b3d32]">
        Agenda
      </p>
      <h2 className="mt-1 text-[20px] font-extrabold leading-tight md:text-[24px]">
        Kegiatan terdekat
      </h2>
      {loading ? (
        <p role="status" className="mt-3 text-sm text-[#71665b]">Memuat kegiatan...</p>
      ) : error ? (
        <p role="alert" className="mt-3 text-sm text-[#9b3d32]">{error}</p>
      ) : event ? (
        <article className="mt-3 rounded-lg border border-[#e5ded0] bg-white p-4">
          <h3 className="font-bold">{event.name}</h3>
          <p className="mt-1 text-sm text-[#71665b]">
            {new Date(event.eventDate).toLocaleDateString("id-ID")}
          </p>
          {event.description && (
            <p className="mt-2 text-sm leading-relaxed text-[#71665b]">{event.description}</p>
          )}
        </article>
      ) : (
        <p className="mt-3 text-sm text-[#71665b]">Belum ada kegiatan terdekat.</p>
      )}
      <Link
        href="/umkm"
        className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#9b3d32] md:text-sm"
      >
        Lihat karya UMKM <ArrowRight size={16} />
      </Link>
    </section>
  );
}
