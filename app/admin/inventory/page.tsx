import { db } from "@/src/prisma/db";
import { Package } from "lucide-react";
import InventoryTable from "@/components/admin/InventoryTable";

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  // 1. Obtener la ubicación principal (Almacén)
  let location = await db.orm.public.Locations.where({ code: 'ALM-01' }).first();
  if (!location) {
    const locations = await db.orm.public.Locations.all();
    location = locations[0];
  }

  // 2. Obtener todas las variantes de producto con sus niveles de inventario
  const rawVariants = await db.orm.public.ProductVariants
    .include('product')
    .include('inventoryLevels')
    .all();

  // 3. Mapear y serializar los datos para el Client Component
  const inventoryItems = rawVariants.map((v: any) => {
    // Buscar el nivel de inventario para esta ubicación específica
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

  // Ordenar alfabéticamente
  inventoryItems.sort((a, b) => a.productName.localeCompare(b.productName));

  return (
    <div className="p-4 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
        <div className="flex items-center">
          <Package className="w-8 h-8 text-[#44c2cf] mr-3" />
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Inventario General</h1>
        </div>
        
        {location && (
          <div className="bg-[#111] px-4 py-2 rounded-lg border border-[#222]">
            <span className="text-sm text-gray-400">Ubicación Actual:</span>
            <span className="ml-2 font-bold text-[#44c2cf]">{location.name}</span>
          </div>
        )}
      </div>

      <InventoryTable items={inventoryItems} locationId={location?.id || ''} />
    </div>
  );
}
