import { db } from "@/src/prisma/db";
import RfidScanner from "@/components/admin/RfidScanner";
import ActiveTagsList from "@/components/admin/ActiveTagsList";
import { Tag } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function AdminRfidPage() {
  const rawVariants = await db.orm.public.ProductVariants.include('product').all();
  
  const variants = rawVariants.map((v: any) => ({
    id: v.id,
    colorName: v.colorName,
    sizeUs: String(v.sizeUs),
    product: { name: v.product?.name }
  }));

  const rawTags = await db.orm.public.RfidTags
    .include('unit', q => q.include('variant', v => v.include('product')))
    .all();

  // Serializar fechas y datos problemáticos (Temporal.Instant)
  const tags = rawTags.map((t: any) => ({
    id: t.id,
    epc: t.epc,
    status: t.status,
    unit: t.unit ? {
      variant: t.unit.variant ? {
        sizeUs: String(t.unit.variant.sizeUs),
        colorName: t.unit.variant.colorName,
        product: {
          name: t.unit.variant.product?.name
        }
      } : null
    } : null
  }));

  const activeTags = tags.filter(t => t.status === 'active');
  const lostTags = tags.filter(t => t.status === 'lost');

  return (
    <div className="p-4 sm:p-8">
      <div className="flex items-center mb-6 sm:mb-8">
        <Tag className="w-8 h-8 text-[#44c2cf] mr-3" />
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Control RFID / NFC</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Panel Izquierdo: Escáner Nuevo Registro */}
        <div className="lg:col-span-1">
          <h2 className="text-xl font-bold text-white mb-4">Registrar Nuevo Par Físico</h2>
          <p className="text-sm text-gray-400 mb-6">
            Usa tu celular Android para escanear una nueva etiqueta NFC y asignarla a un par de sneakers recién llegado al almacén.
          </p>
          <RfidScanner variants={variants} mode="assign" />
        </div>

        {/* Panel Derecho: Listas */}
        <div className="lg:col-span-2 space-y-6 sm:space-y-8">
          
          <ActiveTagsList activeTags={activeTags} />

          {/* Historial de Perdidos */}
          {lostTags.length > 0 && (
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-lg opacity-60">
              <div className="bg-[#111] px-6 py-4 border-b border-[#222]">
                <h2 className="text-lg font-bold text-white">Historial de Etiquetas Dadas de Baja</h2>
              </div>
              <div className="p-0 max-h-[30vh] overflow-y-auto">
                <ul className="divide-y divide-[#222]">
                  {lostTags.map((tag: any) => (
                    <li key={tag.id} className="p-4 flex justify-between items-center text-sm">
                      <span className="text-gray-400 font-mono line-through">{tag.epc}</span>
                      <span className="text-red-500">Baja / Reemplazada</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
