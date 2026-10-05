import { db } from "@/src/prisma/db";
import CartClient from "@/components/CartClient";

export const dynamic = 'force-dynamic';

import { createClient } from '@/utils/supabase/server';

export default async function CartPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const params = await searchParams;
  const error = params.error;

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-white">
        <h1 className="text-2xl mb-4">No has iniciado sesión.</h1>
        <p className="text-gray-400">Por favor, inicia sesión o crea el usuario de prueba.</p>
      </div>
    );
  }

  let cart = await db.orm.public.Carts.where({ userId: user.id, status: 'active' })
    .include('cartItems', q => q.include('variant', v => v.include('product', p => p.include('category').include('productImages'))))
    .first();

  if (!cart) {
    const newCart = await db.orm.public.Carts.create({ userId: user.id, status: 'active' });
    cart = { ...newCart, cartItems: [] } as any;
  }

  // 1. Calculate available stock for each variant efficiently
  const variantIds = cart?.cartItems.map((item: any) => item.variant.id) || [];
  let inventoryMap: Record<string, number> = {};
  
  if (variantIds.length > 0) {
    const levels = await db.orm.public.InventoryLevels
      .where((lvl: any) => lvl.variantId.in(variantIds))
      .all();
    levels.forEach((lvl: any) => {
      const available = lvl.onHand - lvl.reserved;
      inventoryMap[lvl.variantId] = (inventoryMap[lvl.variantId] || 0) + available;
    });
  }

  const formattedItems = (cart?.cartItems || []).map((item: any) => {
    // Si la variante no tiene niveles, disponible es 0
    const available = Math.max(0, inventoryMap[item.variant.id] || 0);

    const productImages = item.variant.product.productImages || [];
    const primaryImg = productImages.find((i: any) => i.isPrimary) || productImages[0];
    const imageUrl = primaryImg 
      ? (primaryImg.storagePath.startsWith('/') ? primaryImg.storagePath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${primaryImg.storagePath}`)
      : '/images/sneaker-1.webp';

    return {
      id: item.id,
      quantity: item.quantity,
      available,
      product: {
        id: item.variant.product.id,
        name: `${item.variant.product.name} (Talla: ${item.variant.sizeUs})`,
        price: (item.unitPriceCents ?? item.variant.priceCents ?? item.variant.product.basePriceCents) / 100,
        imageUrl,
        category: { name: item.variant.product.category.name }
      }
    };
  });

  return <CartClient initialItems={formattedItems} error={error} />;
}
