import ProductCard from "@/components/ProductCard";
import CatalogHeader from "@/components/CatalogHeader";
import CatalogFilterClient from "@/components/CatalogFilterClient";
import { db } from "@/src/prisma/db";
import { createClient } from "@/utils/supabase/server";

export const dynamic = 'force-dynamic';

export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; brand?: string; type?: string }>;
}) {
  const { category, brand, type } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let wishlistIds: string[] = [];
  if (user) {
    const wishItems = await db.orm.public.WishlistItems.where({ userId: user.id }).all();
    wishlistIds = wishItems.map(w => w.productId);
  }

  const categoriesRaw = await db.orm.public.Categories.where({ isActive: true }).all();
  const brandsRaw = await db.orm.public.Brands.where({ isActive: true }).all();

  let productsQuery = db.orm.public.Products.where({ status: 'active' });

  if (category) {
    const categoryRecord = categoriesRaw.find(c => c.slug === category);
    if (categoryRecord) productsQuery = productsQuery.where({ categoryId: categoryRecord.id });
  }

  if (brand) {
    const brandRecord = brandsRaw.find(b => b.slug === brand);
    if (brandRecord) productsQuery = productsQuery.where({ brandId: brandRecord.id });
  }

  if (type === 'tradein') {
    productsQuery = productsQuery.where({ metaTitle: 'TRADE_IN' });
  }

  const productsRaw = await productsQuery
    .include('category')
    .include('brand')
    .include('productImages')
    .all();

  const isProductTradeIn = (p: any) =>
    p.metaTitle?.toUpperCase() === 'TRADE_IN' ||
    (typeof p.metaDescription === 'string' && p.metaDescription.includes('conditionGrade'));

  const filteredRaw = type === 'new' 
    ? productsRaw.filter((p: any) => !isProductTradeIn(p)) 
    : type === 'tradein'
    ? productsRaw.filter((p: any) => isProductTradeIn(p))
    : productsRaw;

  const products = filteredRaw.map((p: any) => {
    const img = p.productImages?.find((i: any) => i.isPrimary) || p.productImages?.[0];
    const imageUrl = img ? `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${img.storagePath}` : '/images/sneaker-1.webp';
    
    const isTradeIn = isProductTradeIn(p);
    let conditionGrade: string | null = null;
    if (isTradeIn && p.metaDescription) {
      try {
        const parsed = JSON.parse(p.metaDescription);
        conditionGrade = parsed.conditionGrade || null;
      } catch {
        conditionGrade = p.metaDescription;
      }
    }

    return {
      id: p.id,
      name: p.name,
      price: p.basePriceCents / 100,
      compareAtPrice: p.compareAtPriceCents ? p.compareAtPriceCents / 100 : null,
      isTradeIn,
      conditionGrade,
      category: { name: p.category?.name || 'Sneakers' },
      imageUrl
    };
  });

  const uiCategories = categoriesRaw.map(c => ({ id: c.id, name: c.name, slug: c.slug }));
  const uiBrands = brandsRaw.map(b => ({ id: b.id, name: b.name, slug: b.slug }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <CatalogHeader />

      <div className="flex flex-col lg:flex-row gap-8">
        <CatalogFilterClient categories={uiCategories} brands={uiBrands} />

        <div className="flex-1">
          {type === 'tradein' && (
            <div className="mb-6 p-4 rounded-sm bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-amber-400 font-bold uppercase tracking-wider">
                  Filtro activo: Sneakers Trade-In Certificados
                </span>
                <span className="text-gray-400">({products.length} encontrados)</span>
              </div>
              <a
                href="/catalog"
                className="text-gray-400 hover:text-white underline uppercase tracking-wider text-[11px]"
              >
                Ver todos los productos
              </a>
            </div>
          )}

          {products.length === 0 ? (
            <div className="text-center py-16 card-urbiko rounded-sm">
              <p className="text-gray-400 text-sm font-mono uppercase tracking-wider mb-2">Sin coincidencias</p>
              <p className="text-white text-base">No encontramos sneakers que coincidan con estos filtros.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  index={index}
                  id={product.id}
                  name={product.name}
                  price={product.price}
                  compareAtPrice={product.compareAtPrice}
                  isTradeIn={product.isTradeIn}
                  conditionGrade={product.conditionGrade}
                  category={product.category.name}
                  imageUrl={product.imageUrl}
                  initialIsWished={wishlistIds.includes(product.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
