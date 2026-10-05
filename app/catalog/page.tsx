import ProductCard from "@/components/ProductCard";
import CatalogHeader from "@/components/CatalogHeader";
import CatalogFilterClient from "@/components/CatalogFilterClient";
import { db } from "@/src/prisma/db";
import { createClient } from "@/utils/supabase/server";

// Force dynamic ensures we fetch live data on every request
export const dynamic = 'force-dynamic';

export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; brand?: string }>;
}) {
  const { category, brand } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let wishlistIds: string[] = [];
  if (user) {
    const wishItems = await db.orm.public.WishlistItems.where({ userId: user.id }).all();
    wishlistIds = wishItems.map(w => w.productId);
  }

  // 1. Fetch available Categories and Brands for the filter UI
  const categoriesRaw = await db.orm.public.Categories.where({ isActive: true }).all();
  const brandsRaw = await db.orm.public.Brands.where({ isActive: true }).all();

  // 2. Build the Product query
  let productsQuery = db.orm.public.Products.where({ status: 'active' });

  // 3. Apply filters if they exist in searchParams
  if (category) {
    const categoryRecord = categoriesRaw.find(c => c.slug === category);
    if (categoryRecord) productsQuery = productsQuery.where({ categoryId: categoryRecord.id });
  }
  
  if (brand) {
    const brandRecord = brandsRaw.find(b => b.slug === brand);
    if (brandRecord) productsQuery = productsQuery.where({ brandId: brandRecord.id });
  }

  // 4. Execute the query
  const productsRaw = await productsQuery
    .include('category')
    .include('brand')
    .include('productImages')
    .all();

  // 5. Map data for the UI
  const products = productsRaw.map((p: any) => {
    const img = p.productImages?.find((i: any) => i.isPrimary) || p.productImages?.[0];
    const imageUrl = img ? `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${img.storagePath}` : '/images/sneaker-1.webp';
    return {
      id: p.id,
      name: p.name,
      price: p.basePriceCents / 100,
      category: { name: p.category?.name },
      imageUrl
    };
  });

  // Filter out non-plain objects (Temporal.Instant) for Client Components
  const uiCategories = categoriesRaw.map(c => ({ id: c.id, name: c.name, slug: c.slug }));
  const uiBrands = brandsRaw.map(b => ({ id: b.id, name: b.name, slug: b.slug }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <CatalogHeader />

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filter Sidebar Component (Mobile Drawer / Desktop Sidebar) */}
        <CatalogFilterClient categories={uiCategories} brands={uiBrands} />

        {/* Product Grid */}
        <div className="flex-1">
          {products.length === 0 ? (
            <div className="text-center py-20 bg-[#0a0a0a] rounded-3xl border border-[#1a1a1a] shadow-lg">
              <p className="text-gray-400 text-lg mb-4">No encontramos tenis que coincidan con estos filtros.</p>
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
