import { db } from "@/src/prisma/db";
import CatalogAdminClient from "@/components/admin/CatalogAdminClient";

export const dynamic = 'force-dynamic';

export default async function AdminCatalogPage() {
  const products = await db.orm.public.Products
    .include('category')
    .include('brand')
    .orderBy((p) => p.createdAt.desc())
    .all();

  const categories = await db.orm.public.Categories
    .orderBy((c) => c.createdAt.desc())
    .all();

  const brands = await db.orm.public.Brands
    .orderBy((b) => b.createdAt.desc())
    .all();

  const uiProducts = products.map((p: any) => ({
    id: p.id,
    name: p.name,
    sku: p.styleCode || p.sku || 'S/N',
    basePriceCents: p.basePriceCents,
    status: p.status,
    categoryId: p.categoryId,
    brandId: p.brandId,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    categoryName: p.category?.name || 'N/A',
    brandName: p.brand?.name || 'N/A',
  }));

  const uiCategories = categories.map((c: any) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    isActive: c.isActive,
  }));

  const uiBrands = brands.map((b: any) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    isActive: b.isActive,
  }));

  return (
    <div className="p-4 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-heading tracking-wider mb-2">GESTIÓN DEL CATÁLOGO</h1>
        <p className="text-gray-400">Administra tus productos, categorías y marcas de forma unificada.</p>
      </div>

      <CatalogAdminClient
        products={uiProducts}
        categories={uiCategories}
        brands={uiBrands}
      />
    </div>
  );
}
