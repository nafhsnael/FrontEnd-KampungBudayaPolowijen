"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart } from "lucide-react";
import Link from "next/link";
import UMKMCatalogSection from "./UMKMCatalogSection";
import { fetchPublicUmkmItems } from "@/services/public-content";
import type { Product } from "@/types/umkm";

export default function UMKMSection() {
	const [products, setProducts] = useState<Product[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const loadProducts = useCallback(async () => {
		try {
			const records = await fetchPublicUmkmItems();
			setProducts(records.map((record) => ({
				id: record.id,
				name: record.name,
				price: record.price,
				image: record.imageUrl ?? undefined,
				category: record.category,
				description: record.description,
				gallery: record.imageUrl ? [record.imageUrl] : [],
			})));
		} catch (loadError) {
			setError(loadError instanceof Error ? loadError.message : "Gagal memuat data UMKM.");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		let active = true;
		fetchPublicUmkmItems()
			.then((records) => {
				if (active) {
					setProducts(records.map((record) => ({
						id: record.id,
						name: record.name,
						price: record.price,
						image: record.imageUrl ?? undefined,
						category: record.category,
						description: record.description,
						gallery: record.imageUrl ? [record.imageUrl] : [],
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
	}, []);

	return (
		<main className="relative flex min-h-screen w-full items-start justify-center overflow-x-hidden bg-[#FDF8F2] font-sans text-stone-800">
			<Link
				href="/favorite"
				aria-label="Buka produk favorit"
				className="fixed right-5 top-5 z-50 rounded-full border border-[#ead7b8] bg-[#FDF8F2] p-3 text-[#9B3D32] shadow-md transition hover:bg-[#9B3D32] hover:text-[#FDF8F2]"
			>
				<Heart size={20} />
			</Link>
			<div className="mx-auto w-full max-w-350 space-y-6 px-4 pb-28 pt-4 sm:px-8 md:px-12 [&>main]:min-h-0! [&>main]:w-full! [&>main]:bg-transparent! [&>main]:p-0! [&>main>div]:static! [&>main>div]:h-auto! [&>main>div]:max-h-none! [&>main>div]:min-h-0! [&>main>div]:max-w-none! [&>main>div]:rounded-none! [&>main>div]:border-0! [&>main>div]:bg-transparent! [&>main>div]:p-0! [&>main>div]:shadow-none! [&_.mt-4.grid]:grid-cols-2 sm:[&_.mt-4.grid]:grid-cols-3 md:[&_.mt-4.grid]:grid-cols-4">
				<UMKMCatalogSection
					products={products}
					loading={loading}
					error={error}
					onRetry={() => {
						setLoading(true);
						setError(null);
						void loadProducts();
					}}
				/>
			</div>
		</main>
	);
}
