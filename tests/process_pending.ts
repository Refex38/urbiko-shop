import { db } from "../src/prisma/db";

async function run() {
  const sessions = await db.orm.public.CheckoutSessions.where({ status: 'open' }).all();
  console.log(`Encontradas ${sessions.length} sesiones pendientes. Procesando...`);
  
  for (const checkoutSession of sessions) {
    try {
      console.log(`Procesando sesión: ${checkoutSession.id}`);
      
      const order = await db.orm.public.Orders.create({
        id: checkoutSession.id,
        userId: checkoutSession.userId,
        customerEmail: 'pending_recovery@urbiko.com',
        subtotalCents: checkoutSession.subtotalCents,
        shippingCents: checkoutSession.shippingCents,
        taxCents: 0,
        discountCents: checkoutSession.discountCents ?? 0,
        totalCents: checkoutSession.totalCents,
        status: 'ready_for_pickup',
        paymentStatus: 'paid',
        fulfillmentStatus: 'unfulfilled',
      });
      
      await db.orm.public.Payments.create({
        orderId: order.id,
        idempotencyKey: 'recovery_' + checkoutSession.id,
        amountCents: checkoutSession.totalCents,
        provider: 'stripe',
        methodType: 'card',
        status: 'succeeded',
        providerPaymentId: 'pi_recovery_' + checkoutSession.id,
      });

      if (checkoutSession.cartId) {
        const cart = await db.orm.public.Carts.where({ id: checkoutSession.cartId })
          .include('cartItems', q => q.include('variant', v => v.include('product')))
          .first();
          
        if (cart && cart.cartItems) {
          for (const item of cart.cartItems as any[]) {
            const unitPriceCents = item.unitPriceCents ?? item.variant.priceCents ?? item.variant.product.basePriceCents;
            await db.orm.public.OrderItems.create({
              orderId: order.id,
              variantId: item.variantId,
              productName: item.variant.product.name,
              sku: item.variant.sku,
              colorName: item.variant.colorName,
              sizeUs: item.variant.sizeUs,
              unitPriceCents: unitPriceCents,
              quantity: item.quantity,
              totalCents: unitPriceCents * item.quantity,
            });
            
            // Descontar inventario (onHand)
            let qtyToDeduct = item.quantity;
            const levels = await db.orm.public.InventoryLevels
              .where((lvl: any) => lvl.variantId.eq(item.variantId))
              .all();
              
            for (const lvl of levels) {
              if (qtyToDeduct <= 0) break;
              const deduct = Math.min(lvl.onHand, qtyToDeduct);
              if (deduct > 0) {
                await db.orm.public.InventoryLevels
                  .where((l: any) => l.variantId.eq(lvl.variantId))
                  .where((l: any) => l.locationId.eq(lvl.locationId))
                  .update({ onHand: lvl.onHand - deduct });
                qtyToDeduct -= deduct;
              }
            }
          }
        }
        await db.orm.public.Carts.where({ id: checkoutSession.cartId }).update({ status: 'converted' });
      }
      
      await db.orm.public.CheckoutSessions.where({ id: checkoutSession.id }).update({ status: 'completed' });
      console.log(`✅ Sesión ${checkoutSession.id} recuperada exitosamente.`);
    } catch (e: any) {
      if (e.code === 'P2002' || e.message?.includes('Unique constraint')) {
        console.log(`⚠️ Sesión ${checkoutSession.id} ya había sido procesada.`);
      } else {
        console.error(`❌ Error procesando ${checkoutSession.id}:`, e);
      }
    }
  }
  
  console.log("¡Recuperación finalizada!");
}

run();
