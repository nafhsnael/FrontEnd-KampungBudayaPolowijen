"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav, { type BottomNavItem } from "@/components/layout/BottomNav";
import FavoriteHero from "./FavoriteHero";
import FavoriteProductsSection from "./FavoriteProductsSection";
import { useFavoriteIds } from "@/hooks/use-favorite-ids";
import { fetchPublicUmkmItems } from "@/services/public-content";
import type { FavoriteProduct } from "./FavoriteProductsSection";

export default function FavoritePage() {
  const router = useRouter();
  const [products, setProducts] = useState<FavoriteProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { favoriteIds, isLoaded, storageError, toggleFavorite } =
    useFavoriteIds();

  const loadProducts = useCallback(async () => {
    try {
      const records = await fetchPublicUmkmItems();
      setProducts(records
        .filter((record) => favoriteIds.includes(record.id))
        .map((record) => ({
          id: record.id,
          name: record.name,
          category: record.category,
          price: record.price,
          image: record.imageUrl ?? undefined,
        })));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Gagal memuat data UMKM.");
    } finally {
      setLoading(false);
    }
  }, [favoriteIds]);

  useEffect(() => {
    if (!isLoaded) return;
    let active = true;
    fetchPublicUmkmItems()
      .then((records) => {
        if (active) {
          setProducts(records
            .filter((record) => favoriteIds.includes(record.id))
            .map((record) => ({
              id: record.id,
              name: record.name,
              category: record.category,
              price: record.price,
              image: record.imageUrl ?? undefined,
            })));
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Gagal memuat data UMKM.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isLoaded, favoriteIds]);

  const handleNavigation = (item: BottomNavItem) => {
    const routes: Record<BottomNavItem, string> = {
      home: "/dashboard",
      umkm: "/umkm",
      komunitas: "/dashboard",
      agenda: "/dashboard",
      profil: "/dashboard",
    };
    void router.push(routes[item]);
  };

  return (
    <main className="min-h-screen bg-[#FDF8F2] pb-24 text-[#3D2018]">
      <div className="mx-auto w-full max-w-7xl px-5 pb-10 pt-6 sm:px-8 md:px-12">
        <FavoriteHero onBack={() => void router.back()} />
        {storageError && (
          <p role="alert" className="mt-5 text-center text-sm text-[#9B3D32]">
            {storageError}
          </p>
        )}
        {error && (
          <div role="alert" className="mt-5 text-center text-sm text-[#9B3D32]">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError(null);
                void loadProducts();
              }}
              className="mt-2 font-semibold underline"
            >
              Coba lagi
            </button>
          </div>
        )}
        {isLoaded ? (
          loading ? (
            <p role="status" className="mt-12 text-center text-sm text-stone-600">Memuat produk favorit...</p>
          ) : !error ? (
            <FavoriteProductsSection
              products={products}
              onRemove={toggleFavorite}
              onExplore={() => void router.push("/umkm")}
            />
          ) : null
        ) : (
          <section
            aria-label="Memuat produk favorit"
            aria-busy="true"
            className="mt-16 min-h-60 rounded-3xl border border-[#ead7b8] bg-white/60"
          />
        )}
      </div>
      <BottomNav activeItem="umkm" onChange={handleNavigation} />
    </main>
  );
}
