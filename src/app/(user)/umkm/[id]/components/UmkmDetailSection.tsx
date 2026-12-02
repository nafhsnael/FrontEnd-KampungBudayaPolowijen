"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { fetchPublicUmkmItem } from "@/services/public-content";
import type { UmkmRecord } from "@/services/admin-content";
import UmkmDetailActions from "./UmkmDetailActions";

type ItemLoadResult = {
  id: string;
  record: UmkmRecord | null;
  error: string | null;
};

export default function UmkmDetailSection({ id }: { id: string }) {
  const [result, setResult] = useState<ItemLoadResult | null>(null);

  useEffect(() => {
    let active = true;
    void fetchPublicUmkmItem(id)
      .then((item) => {
        if (active) setResult({ id, record: item, error: null });
      })
      .catch((loadError: unknown) => {
        if (active) {
          setResult({
            id,
            record: null,
            error: loadError instanceof Error
              ? loadError.message
              : "Gagal memuat detail UMKM.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const loading = result?.id !== id;
  const record = result?.id === id ? result.record : null;
  const error = result?.id === id ? result.error : null;

  return (
    <main className="min-h-screen bg-[#FDF8F2] px-5 py-12 text-[#3D2018]">
      <article className="mx-auto max-w-3xl rounded-3xl border border-[#ead7b8] bg-white p-8 shadow-sm">
        {loading ? (
          <p role="status" className="text-center text-stone-600">Memuat detail UMKM...</p>
        ) : error ? (
          <p role="alert" className="text-center text-[#9B3D32]">{error}</p>
        ) : record ? (
          <>
            <header>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#9B3D32]">
                {record.category || "UMKM"}
              </p>
              <h1 className="mt-2 text-2xl font-bold">{record.name}</h1>
              {record.imageUrl && (
                <div className="relative mt-5 aspect-video overflow-hidden rounded-2xl bg-[#f1e5d1]">
                  <Image src={record.imageUrl} alt={record.name} fill className="object-cover" />
                </div>
              )}
              <p className="mt-4 text-xl font-bold text-[#9B3D32]">
                {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(record.price)}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-stone-600">{record.description || "Belum ada deskripsi."}</p>
            </header>
          </>
        ) : (
          <p className="text-center text-stone-600">Data UMKM tidak ditemukan.</p>
        )}
        <UmkmDetailActions />
      </article>
    </main>
  );
}
