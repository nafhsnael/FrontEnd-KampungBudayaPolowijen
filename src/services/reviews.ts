import { getApiErrorMessage } from "@/lib/api-error.mjs";
import { getAuthSession } from "@/lib/auth/session";
import { apiUrl } from "@/lib/api-url";

export type ReviewCategory = "umkm" | "event" | "paket_kunjungan";

export type ReviewRecord = {
  id: string;
  name: string;
  avatarUrl: string | null;
  category: ReviewCategory | null;
  rating: number;
  comment: string;
  createdAt: string;
};

export type ReviewSummary = {
  averageRating: number;
  reviewCount: number;
  dailyCounts: Array<{ date: string; count: number }>;
};

export type ReviewPage = {
  reviews: ReviewRecord[];
  page: number;
  totalPages: number;
  total: number;
  hasMore: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireNumber(value: unknown, message: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(message);
  return parsed;
}

function parseReview(value: unknown): ReviewRecord {
  if (!isRecord(value) || typeof value.id !== "string") {
    throw new Error("Data ulasan dari server tidak valid.");
  }
  const rating = requireNumber(value.rating, "Rating ulasan dari server tidak valid.");
  if (rating < 1 || rating > 5) {
    throw new Error("Rating ulasan dari server tidak valid.");
  }
  const category = value.category;
  if (
    category !== null &&
    category !== undefined &&
    category !== "umkm" &&
    category !== "event" &&
    category !== "paket_kunjungan"
  ) {
    throw new Error("Kategori ulasan dari server tidak valid.");
  }
  return {
    id: value.id,
    name: typeof value.name === "string" ? value.name : "Pengunjung",
    avatarUrl: typeof value.avatarUrl === "string" ? value.avatarUrl : null,
    category: category ?? null,
    rating,
    comment: typeof value.comment === "string" ? value.comment : "",
    createdAt: typeof value.createdAt === "string" ? value.createdAt : "",
  };
}

async function requestData(
  path: string,
  init: RequestInit = {},
  fallbackMessage = "Gagal memuat data ulasan.",
  requiresAdmin = false,
): Promise<{ data: unknown; meta?: unknown }> {
  const session = requiresAdmin ? getAuthSession() : null;
  if (requiresAdmin && (!session?.accessToken || session.role !== "admin")) {
    throw new Error("Sesi admin tidak ditemukan. Silakan login kembali.");
  }

  const headers = new Headers(init.headers);
  if (session?.accessToken) headers.set("Authorization", `Bearer ${session.accessToken}`);

  const response = await fetch(apiUrl(path), {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response, fallbackMessage));
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Respons ulasan dari server tidak valid.");
  }
  if (!isRecord(body) || !("data" in body)) {
    throw new Error("Format respons ulasan dari server tidak valid.");
  }
  return { data: body.data, meta: body.meta };
}

export async function fetchReviewSummary(): Promise<ReviewSummary> {
  const { data } = await requestData("/api/reviews/summary");
  if (!isRecord(data) || !Array.isArray(data.dailyCounts)) {
    throw new Error("Format ringkasan ulasan dari server tidak valid.");
  }
  return {
    averageRating: requireNumber(
      data.averageRating,
      "Rata-rata rating dari server tidak valid.",
    ),
    reviewCount: requireNumber(
      data.reviewCount,
      "Jumlah ulasan dari server tidak valid.",
    ),
    dailyCounts: data.dailyCounts.map((value) => {
      if (!isRecord(value) || typeof value.date !== "string") {
        throw new Error("Grafik ulasan dari server tidak valid.");
      }
      return {
        date: value.date,
        count: requireNumber(value.count, "Grafik ulasan dari server tidak valid."),
      };
    }),
  };
}

export async function fetchReviewPage(
  page = 1,
  perPage = 5,
): Promise<ReviewPage> {
  const query = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
  });
  const { data, meta } = await requestData(`/api/reviews?${query}`);
  if (!Array.isArray(data) || !isRecord(meta)) {
    throw new Error("Format daftar ulasan dari server tidak valid.");
  }
  return {
    reviews: data.map(parseReview),
    page: requireNumber(meta.page, "Halaman ulasan dari server tidak valid."),
    totalPages: requireNumber(meta.totalPages, "Paginasi ulasan dari server tidak valid."),
    total: requireNumber(meta.total, "Jumlah ulasan dari server tidak valid."),
    hasMore: meta.hasMore === true,
  };
}

export async function createReview(input: {
  category: ReviewCategory;
  rating: number;
  comment: string;
}): Promise<ReviewRecord> {
  const session = getAuthSession();
  if (!session?.accessToken || session.role !== "user") {
    throw new Error("Silakan masuk sebagai pengunjung untuk mengirim ulasan.");
  }

  const { data } = await requestData(
    "/api/reviews",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    "Gagal mengirim ulasan.",
  );
  return parseReview(data);
}

export async function fetchAllReviews(): Promise<ReviewRecord[]> {
  const firstPage = await fetchReviewPage(1, 50);
  const reviews = [...firstPage.reviews];
  for (let page = 2; page <= firstPage.totalPages; page += 1) {
    reviews.push(...(await fetchReviewPage(page, 50)).reviews);
  }
  return reviews;
}

export async function deleteReviewAsAdmin(id: string): Promise<void> {
  await requestData(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Gagal menghapus ulasan.",
    true,
  );
}
