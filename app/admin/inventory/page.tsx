import { db } from "@/src/prisma/db";
import { Package } from "lucide-react";
import InventoryTable from "@/components/admin/InventoryTable";

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  let location = await db.orm.public.Locations.where({ code: 'ALM-01' }).first();
  if (!location) {
    const locations = await db.orm.public.Locations.all();
    location = locations[0];
  }

  const rawVariants = await db.orm.public.ProductVariants
    .include('product')
    .include('inventoryLevels')
    .all();

  const inventoryItems = rawVariants.map((v: any) => {
    const level = v.inventoryLevels?.find((l: any) => l.locationId === location?.id);

    return {
      variantId: v.id,
      productName: v.product?.name || 'Desconocido',
      sku: v.sku,
      color: v.colorName,
      sizeUs: String(v.sizeUs),
      onHand: level?.onHand || 0,
      reserved: level?.reserved || 0
    };
  });

  inventoryItems.sort((a, b) => a.productName.localeCompare(b.productName));

  return (
    <div className="p-4 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
        <div className="flex items-center">
          <Package className="w-8 h-8 text-[#44c2cf] mr-3" />
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Inventario General</h1>
        </div>
      </div>

      <InventoryTable items={inventoryItems} locationId={location?.id || ''} />
    </div>
  );
}
