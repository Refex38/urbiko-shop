import Link from "next/link";
import { db } from "@/src/prisma/db";
import { ArrowRight, Layers } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const categories = await db.orm.public.Categories.where({ isActive: true }).all();

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      {/* Header */}
      <div className="py-12 sm:py-20 text-center px-4 max-w-7xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#121212] border border-[#262626] rounded-sm text-xs font-mono font-semibold text-[#44c2cf] uppercase tracking-wider">
          <Layers className="w-3.5 h-3.5 text-[#44c2cf]" />
          <span>Líneas Oficiales Urbiko</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white font-heading uppercase tracking-wider">
          Nuestras <span className="text-[#44c2cf]">Categorías</span>
        </h1>
        <p className="text-sm sm:text-base text-gray-400 max-w-xl mx-auto">
          Explora todas nuestras líneas de calzado urbano y encuentra la silueta perfecta con certificación RFID.
        </p>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {categories.map((category: any) => {
            const imageUrl = category.imagePath
              ? (category.imagePath.startsWith('/')
                ? category.imagePath
                : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${category.imagePath}`)
              : '/images/sneaker-1.webp';

            return (
              <Link
                href={`/catalog?category=${category.slug}`}
                key={category.id}
                className="group relative h-80 rounded-sm card-urbiko overflow-hidden border border-[#262626] block"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105 opacity-50 group-hover:opacity-70 mix-blend-lighten"
                  style={{ backgroundImage: `url(${imageUrl})` }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />

                <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end">
                  <div className="translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                    <h2 className="text-xl sm:text-2xl font-bold text-white font-heading uppercase tracking-wider mb-1">
                      {category.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-400 line-clamp-2 opacity-90 group-hover:opacity-100 transition-opacity">
                      {category.description || "Explora los mejores modelos de esta categoría certificada."}
                    </p>

                    <div className="mt-3 flex items-center text-xs font-heading uppercase tracking-wider text-[#44c2cf] font-bold">
                      <span>Ver modelos</span>
                      <ArrowRight className="w-4 h-4 ml-1.5 transform group-hover:translate-x-1.5 transition-transform" />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
