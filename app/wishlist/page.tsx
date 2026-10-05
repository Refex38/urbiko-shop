import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import { Heart } from "lucide-react";
import Link from "next/link";

export default async function WishlistPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get wishlist items with their products
  const wishlistItems = await db.orm.public.WishlistItems
    .where({ userId: user.id })
    .include('product', q => q.include('category').include('productImages'))
    .all();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
      <h1 className="text-3xl font-extrabold text-white tracking-tight mb-10 flex items-center font-heading">
        <Heart className="w-8 h-8 mr-3 text-red-500 fill-current" />
        Mis Favoritos
      </h1>

      {wishlistItems.length === 0 ? (
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-12 text-center">
          <Heart className="w-16 h-16 mx-auto text-gray-600 mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">No tienes favoritos aún</h2>
          <p className="text-gray-400 mb-6">Explora nuestro catálogo y guarda los productos que más te gusten.</p>
          <Link 
            href="/catalog"
            className="inline-flex justify-center items-center rounded-md border border-transparent bg-[#44c2cf] px-6 py-3 text-base font-bold text-black hover:bg-[#5ce1ee] transition-all"
          >
            Explorar Catálogo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {wishlistItems.map((item, index) => {
            const product = item.product as any;
            if (!product) return null;

            const img = product.productImages?.find((i: any) => i.isPrimary) || product.productImages?.[0];
            const imageUrl = img ? `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${img.storagePath}` : '/images/sneaker-1.webp';

            return (
              <ProductCard
                key={item.productId}
                id={product.id}
                name={product.name}
                price={product.basePriceCents / 100}
                imageUrl={imageUrl}
                category={product.category?.name || 'Categoría'}
                index={index}
                initialIsWished={true}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
