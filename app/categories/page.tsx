import Link from "next/link";
import { db } from "@/src/prisma/db";

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const categories = await db.orm.public.Categories.where({ isActive: true }).all();

  return (
    <div className="min-h-screen bg-black">
      {/* Hero Section */}
      <div className="relative py-24 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[#44c2cf]/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 text-center px-4">
          <h1 className="text-5xl md:text-6xl font-extrabold text-white mb-6 tracking-tight">
            Nuestras <span className="text-[#44c2cf]">Categorías</span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto">
            Explora todas nuestras líneas de sneakers y encuentra el par perfecto para tu estilo y rendimiento.
          </p>
        </div>
      </div>

      {/* Grid Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((category: any) => {
            const imageUrl = category.imagePath 
              ? (category.imagePath.startsWith('/') 
                  ? category.imagePath 
                  : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${category.imagePath}`)
              : '/images/sneaker-1.jpg'; // fallback image

            return (
              <Link 
                href={`/catalog?category=${category.slug}`} 
                key={category.id}
                className="group relative h-80 rounded-3xl overflow-hidden border border-[#222] bg-[#0a0a0a] transition-all duration-500 hover:border-[#44c2cf] hover:shadow-[0_0_30px_rgba(68,194,207,0.2)] block"
              >
                {/* Background Image */}
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110 opacity-50 group-hover:opacity-70 mix-blend-lighten"
                  style={{ backgroundImage: `url(${imageUrl})` }}
                />
                
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
                
                {/* Content */}
                <div className="absolute inset-0 p-8 flex flex-col justify-end">
                  <div className="translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                    <h2 className="text-3xl font-bold text-white mb-2">{category.name}</h2>
                    <p className="text-gray-400 line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                      {category.description || "Explora los mejores modelos de esta categoría."}
                    </p>
                    
                    <div className="mt-4 flex items-center text-[#44c2cf] font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-200">
                      <span>Ver modelos</span>
                      <svg className="w-5 h-5 ml-2 transform group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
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
