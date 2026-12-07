import { getApiErrorMessage } from "@/lib/api-error.mjs";
import { apiUrl } from "@/lib/api-url";
import type { EventIconKey, EventRecord, UmkmRecord } from "@/services/admin-content";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEventIconKey(value: unknown): value is EventIconKey {
  return value === "event" ||
    value === "theater" ||
    value === "dance" ||
    value === "craft" ||
    value === "community";
}

function parseUmkm(value: unknown): UmkmRecord {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string") {
    throw new Error("Data UMKM dari server tidak valid.");
  }
  const price = Number(value.price);
  if (!Number.isFinite(price)) {
    throw new Error("Harga UMKM dari server tidak valid.");
  }
  return {
    id: value.id,
    name: value.name,
    category: typeof value.category === "string" ? value.category : "",
    description: typeof value.description === "string" ? value.description : "",
    price,
    imageUrl: typeof value.imageUrl === "string" ? value.imageUrl : null,
  };
}

async function requestData(path: string): Promise<unknown> {
  const response = await fetch(apiUrl(path), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response, "Gagal memuat data UMKM."));
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Respons dari server tidak valid.");
  }
  if (!isRecord(body) || !("data" in body)) {
    throw new Error("Format respons dari server tidak valid.");
  }
  return body.data;
}

export async function fetchPublicUmkmItems(): Promise<UmkmRecord[]> {
  const data = await requestData("/api/umkm");
  if (!Array.isArray(data)) {
    throw new Error("Format daftar UMKM dari server tidak valid.");
  }
  return data.map(parseUmkm);
}

export async function fetchPublicUmkmItem(id: string): Promise<UmkmRecord> {
  return parseUmkm(await requestData(`/api/umkm/${encodeURIComponent(id)}`));
}

export async function fetchPublicEventItems(): Promise<EventRecord[]> {
  const data = await requestData("/api/events");
  if (!Array.isArray(data)) {
    throw new Error("Format daftar kegiatan dari server tidak valid.");
  }
  return data.map((value) => {
    if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string" ||
        typeof value.eventDate !== "string") {
      throw new Error("Data kegiatan dari server tidak valid.");
    }
    return {
      id: value.id,
      name: value.name,
      iconKey: isEventIconKey(value.iconKey) ? value.iconKey : "event",
      description: typeof value.description === "string" ? value.description : "",
      eventDate: value.eventDate,
      capacity: typeof value.capacity === "string" ? value.capacity : "",
      price: typeof value.price === "string" ? value.price : "",
      posterUrl: typeof value.posterUrl === "string" ? value.posterUrl : null,
      status: typeof value.status === "string" ? value.status : "",
    };
  });
}
