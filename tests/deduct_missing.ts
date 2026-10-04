import { db } from "../src/prisma/db";

async function run() {
  const orders = await db.orm.public.Orders.where({ paymentStatus: 'paid' }).all();
  
  for (const order of orders) {
    const items = await db.orm.public.OrderItems.where((item: any) => item.orderId.eq(order.id)).all();
    for (const item of items) {
      let qtyToDeduct = item.quantity;
      const levels = await db.orm.public.InventoryLevels
        .where((l: any) => l.variantId.eq(item.variantId))
        .all();
        
      for (const lvl of levels) {
        if (qtyToDeduct <= 0) break;
        const deduct = Math.min(lvl.onHand, qtyToDeduct);
        if (deduct > 0) {
          console.log(`Deduciendo ${deduct} unidades de ${item.variantId} en ubicación ${lvl.locationId}`);
          await db.orm.public.InventoryLevels
            .where({ variantId: lvl.variantId, locationId: lvl.locationId })
            .update({ onHand: lvl.onHand - deduct });
          qtyToDeduct -= deduct;
        }
      }
    }
  }
  
  console.log("Inventario corregido.");
  await db.close();
}

run();
