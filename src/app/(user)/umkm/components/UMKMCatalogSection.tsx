"use client";

import { useState } from "react";
import ProductCard from "./ProductCard";
import CatalogHeaderSection from "./CatalogHeaderSection";
import ProductDetailSection from "./ProductDetailSection";
import BottomNav from "@/components/layout/BottomNav";
import type { Product } from "@/types/umkm";
import { useFavoriteIds } from "@/hooks/use-favorite-ids";

type ViewMode = "home" | "grid" | "detail";

const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

type UMKMCatalogSectionProps = {
  products: Product[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
};

export default function UMKMPage({
  products,
  loading,
  error,
  onRetry,
}: UMKMCatalogSectionProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("home");
  const [activeNav, setActiveNav] = useState("umkm");
  const [category, setCategory] = useState("Semua");
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const { favoriteIds, storageError, toggleFavorite } = useFavoriteIds();

  const filteredProducts = products.filter((product) => {
    const matchesCategory = category === "Semua" || product.category === category;
    return matchesCategory && product.name.toLowerCase().includes(search.toLowerCase());
  });

  const openDetail = (product: Product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setViewMode("detail");
  };

  const productName = selectedProduct?.name || selectedProduct?.title || "";
  const productImage = selectedProduct?.image;
  const productDescription =
    selectedProduct?.description ?? "";
  const productPrice = selectedProduct?.price ?? 0;
  const gallery =
    selectedProduct?.gallery?.length ? selectedProduct.gallery : [];

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#F4EBE1] p-0 font-sans text-[#4A2920] sm:p-6">
      <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#FDF8F2] sm:h-211 sm:max-h-[90vh] sm:min-h-0 sm:max-w-105 sm:rounded-[36px] sm:border sm:border-stone-200/80 sm:shadow-2xl">
        {viewMode === "detail" && selectedProduct ? (
          <ProductDetailSection
            name={productName}
            image={productImage}
            description={productDescription}
            price={productPrice}
            gallery={gallery}
            quantity={quantity}
            isFavorite={selectedProduct ? favoriteIds.includes(selectedProduct.id) : false}
            onBack={() => setViewMode("grid")}
            onToggleFavorite={() => selectedProduct && toggleFavorite(selectedProduct.id)}
            onQuantityChange={setQuantity}
            formatPrice={(price) => currencyFormatter.format(price)}
          />
        ) : (
          <>
            <CatalogHeaderSection
              viewMode={viewMode === "detail" ? "grid" : viewMode}
              category={category}
              search={search}
              categories={[...new Set(products.map((product) => product.category).filter((value): value is string => Boolean(value)))]}
              onCategoryChange={setCategory}
              onSearchChange={setSearch}
              onShowAll={() => setViewMode("grid")}
              onShowHome={() => setViewMode("home")}
            />
            {error ? (
              <section role="alert" className="mt-6 rounded-xl border border-[#ead7b8] bg-white p-6 text-center">
                <p>{error}</p>
                <button type="button" onClick={onRetry} className="mt-4 rounded-full bg-[#9B3D32] px-4 py-2 text-sm font-semibold text-white">Coba lagi</button>
              </section>
            ) : loading ? (
              <p role="status" className="mt-8 text-center text-sm text-stone-600">Memuat data UMKM...</p>
            ) : filteredProducts.length === 0 ? (
              <p className="mt-8 rounded-xl border border-[#ead7b8] bg-white p-6 text-center text-sm text-stone-600">
                {products.length === 0 ? "Belum ada data UMKM." : "Tidak ada UMKM yang sesuai."}
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-4">
                {filteredProducts.map((product) => (
                <div key={product.id} onClick={() => openDetail(product)}>
                  <ProductCard
                    product={product}
                    isFavorite={favoriteIds.includes(product.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                </div>
                ))}
              </div>
            )}
          </>
        )}
        <BottomNav activeItem={activeNav} onChange={setActiveNav} />
        {storageError && (
          <p role="alert" className="px-5 pb-3 text-center text-xs text-[#9B3D32]">
            {storageError}
          </p>
        )}
      </div>
    </main>
  );
}