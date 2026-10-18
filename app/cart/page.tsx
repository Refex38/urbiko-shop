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
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-white">
        <div className="card-urbiko rounded-sm p-8 sm:p-12 space-y-6">
          <div className="w-12 h-12 rounded-sm bg-[#141414] border border-[#262626] flex items-center justify-center mx-auto text-[#44c2cf]">
            <span className="font-mono text-lg font-bold">!</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-heading uppercase tracking-wider">Sesión Requerida</h1>
          <p className="text-gray-400 text-xs sm:text-sm font-mono max-w-md mx-auto">
            Para ver tu carrito y continuar con tu compra, por favor inicia sesión o crea una cuenta.
          </p>
          <div className="pt-2">
            <a href="/login" className="btn-primary inline-flex items-center justify-center px-6 py-3 text-xs uppercase tracking-wider font-bold">
              Iniciar Sesión
            </a>
          </div>
        </div>
      </div>
    );
  }

  const userProfile = await db.orm.public.Profiles.where({ id: user.id }).first();
  const userPointsBalance = Math.max(0, userProfile?.pointsBalance ?? 0);

  let cart = await db.orm.public.Carts.where({ userId: user.id, status: 'active' })
    .include('cartItems', q => q.include('variant', v => v.include('product', p => p.include('category').include('productImages'))))
    .first();

  if (!cart) {
    const newCart = await db.orm.public.Carts.create({ userId: user.id, status: 'active' });
    cart = { ...newCart, cartItems: [] } as any;
  }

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

  return <CartClient initialItems={formattedItems} error={error} userPointsBalance={userPointsBalance} />;
}
