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

  const wishlistItems = await db.orm.public.WishlistItems
    .where({ userId: user.id })
    .include('product', q => q.include('category').include('productImages'))
    .all();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
      <h1 className="text-2xl sm:text-4xl font-black text-white uppercase tracking-wider mb-8 sm:mb-10 flex items-center font-heading">
        <Heart className="w-6 h-6 sm:w-8 sm:h-8 mr-3 text-red-500 fill-current" />
        Mis Favoritos
      </h1>

      {wishlistItems.length === 0 ? (
        <div className="card-urbiko rounded-sm p-12 sm:p-16 text-center">
          <Heart className="w-12 h-12 mx-auto text-gray-600 mb-4" />
          <h2 className="text-lg font-bold text-white font-heading uppercase tracking-wider mb-2">No tienes favoritos aún</h2>
          <p className="text-xs sm:text-sm text-gray-400 mb-6 max-w-sm mx-auto">Explora nuestro catálogo y guarda los sneakers que más te gusten.</p>
          <Link
            href="/catalog"
            className="btn-primary inline-flex justify-center items-center text-xs font-heading uppercase tracking-wider px-6 py-3.5"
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

            const isTradeIn = product.metaTitle?.toUpperCase() === 'TRADE_IN' ||
              (typeof product.metaDescription === 'string' && product.metaDescription.includes('conditionGrade'));

            let conditionGrade: string | null = null;
            if (isTradeIn && product.metaDescription) {
              try {
                const parsed = JSON.parse(product.metaDescription);
                conditionGrade = parsed.conditionGrade || null;
              } catch {
                conditionGrade = product.metaDescription;
              }
            }

            const compareAtPrice = product.compareAtPriceCents
              ? product.compareAtPriceCents / 100
              : null;

            return (
              <ProductCard
                key={item.productId}
                id={product.id}
                name={product.name}
                price={product.basePriceCents / 100}
                compareAtPrice={compareAtPrice}
                imageUrl={imageUrl}
                category={product.category?.name || 'Categoría'}
                index={index}
                initialIsWished={true}
                isTradeIn={isTradeIn}
                conditionGrade={conditionGrade}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
