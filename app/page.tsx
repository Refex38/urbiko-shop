"use server";

import Link from "next/link";
import { ArrowRight, Flame, Star, Layers } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { db } from "@/src/prisma/db";

import { createClient } from "@/utils/supabase/server";
import CarouselClient from "@/components/CarouselClient";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let wishlistIds: string[] = [];
  if (user) {
    const wishItems = await db.orm.public.WishlistItems.where({ userId: user.id }).all();
    wishlistIds = wishItems.map(w => w.productId);
  }

  // 1. Fetch Featured Products
  const featuredRaw = await db.orm.public.Products
    .where({ status: 'active', isFeatured: true })
    .include('category')
    .include('productImages')
    .orderBy((p) => p.createdAt.desc())
    .limit(8)
    .all();

  // 2. Fetch Best Sellers based on real OrderItems data
  const allOrderItems = await db.orm.public.OrderItems.include('variant').all();
  const salesByProduct = new Map<string, number>();

  for (const item of allOrderItems) {
    if (item.variant?.productId) {
      const pid = String(item.variant.productId);
      salesByProduct.set(pid, (salesByProduct.get(pid) || 0) + item.quantity);
    }
  }

  const sortedProductIds = Array.from(salesByProduct.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(entry => entry[0]);

  let bestSellersRaw: any[] = [];
  if (sortedProductIds.length > 0) {
    // Fetch all products to safely avoid ORM 'in' array syntax variations
    const allProducts = await db.orm.public.Products
      .where({ status: 'active' })
      .include('category')
      .include('productImages')
      .all();

    bestSellersRaw = sortedProductIds
      .map(id => allProducts.find((p: any) => String(p.id) === id))
      .filter(Boolean);
  } else {
    // Fallback if no orders exist yet
    bestSellersRaw = await db.orm.public.Products
      .where({ status: 'active' })
      .include('category')
      .include('productImages')
      .orderBy((p: any) => p.createdAt.asc())
      .limit(10)
      .all();
  }

  // 3. Fetch Categories
  const categoriesRaw = await db.orm.public.Categories
    .where({ isActive: true })
    .limit(6)
    .all();

  // Mappers
  const mapProduct = (p: any) => {
    const img = p.productImages?.find((i: any) => i.isPrimary) || p.productImages?.[0];
    const imageUrl = img ? `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${img.storagePath}` : '/images/sneaker-1.webp';
    return {
      id: p.id,
      name: p.name,
      price: p.basePriceCents / 100,
      category: p.category?.name || 'Sneakers',
      imageUrl
    };
  };

  const featured = featuredRaw.map(mapProduct);
  const bestSellers = bestSellersRaw.map(mapProduct);

  return (
    <div className="bg-black min-h-screen">
      {/* HERO SECTION */}
      <div className="relative overflow-hidden bg-[#0a0a0a] border-b border-[#1a1a1a]">
        <div className="max-w-7xl mx-auto">
          <div className="relative z-10 pb-8 sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32 pt-20">
            <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 lg:px-8 xl:mt-28">
              <div className="sm:text-center lg:text-left">
                <h1 className="text-4xl tracking-tight font-extrabold text-white sm:text-5xl md:text-6xl font-heading uppercase">
                  <span className="block xl:inline">Eleva tu estilo con</span>{" "}
                  <span className="block text-primary xl:inline">sneakers exclusivos</span>
                </h1>
                <p className="mt-3 text-base text-gray-400 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                  Descubre nuestra colección premium de sneakers. Calidad inigualable, confort y la seguridad que necesitas gracias a nuestra tecnología RFID.
                </p>
                <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start">
                  <div className="rounded-md shadow">
                    <Link href="/catalog" className="btn-primary w-full flex items-center justify-center md:text-lg px-8 py-3 hover:scale-105 transition-transform">
                      Ver Catálogo <ArrowRight className="ml-2 w-5 h-5" />
                    </Link>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
        <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2">
          <img
            className="h-56 w-full object-cover sm:h-72 md:h-96 lg:w-full lg:h-full opacity-60 mix-blend-lighten"
            src="/images/urbiko-hero-new.jpg"
            alt="Sneakers Banner"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent lg:via-transparent"></div>
        </div>
      </div>

      {/* 1. PRODUCTOS DESTACADOS */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-[#1a1a1a]">
          <div className="flex items-center mb-8">
            <Star className="w-8 h-8 text-[#44c2cf] mr-3" />
            <h2 className="text-3xl font-bold font-heading uppercase text-white tracking-wider">Destacados</h2>
          </div>
          <CarouselClient>
            {featured.map((p, idx) => (
              <div key={p.id} className="w-[85vw] sm:w-72 shrink-0 snap-start">
                <ProductCard id={p.id} name={p.name} price={p.price} category={p.category} imageUrl={p.imageUrl} index={idx} initialIsWished={wishlistIds.includes(p.id)} />
              </div>
            ))}
          </CarouselClient>
        </section>
      )}

      {/* 2. CATEGORÍAS */}
      {categoriesRaw.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-[#1a1a1a]">
          <div className="flex items-center mb-8">
            <Layers className="w-8 h-8 text-[#44c2cf] mr-3" />
            <h2 className="text-3xl font-bold font-heading uppercase text-white tracking-wider">Categorías</h2>
          </div>
          <CarouselClient>
            {categoriesRaw.map((cat: any) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`} className="w-[70vw] sm:w-64 shrink-0 snap-start group relative rounded-2xl overflow-hidden aspect-[4/3] border border-[#222]">
                <img
                  src={cat.imagePath && cat.imagePath.startsWith('/') ? cat.imagePath : (cat.imagePath ? `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${cat.imagePath}` : "/images/tech-pattern.png")}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 opacity-60 mix-blend-luminosity pointer-events-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex items-end p-6 pointer-events-none">
                  <h3 className="text-2xl font-bold text-white group-hover:text-[#44c2cf] transition-colors">{cat.name}</h3>
                </div>
              </Link>
            ))}
          </CarouselClient>
        </section>
      )}

      {/* 3. MÁS VENDIDOS */}
      {bestSellers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-center mb-8">
            <Flame className="w-8 h-8 text-[#44c2cf] mr-3" />
            <h2 className="text-3xl font-bold font-heading uppercase text-white tracking-wider">Más Vendidos</h2>
          </div>
          <CarouselClient>
            {bestSellers.map((p, idx) => (
              <div key={p.id} className="w-[85vw] sm:w-72 shrink-0 snap-start">
                <ProductCard id={p.id} name={p.name} price={p.price} category={p.category} imageUrl={p.imageUrl} index={idx} initialIsWished={wishlistIds.includes(p.id)} />
              </div>
            ))}
          </CarouselClient>
        </section>
      )}
    </div>
  );
}
