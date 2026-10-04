import { db } from "../src/prisma/db";

async function run() {
  console.log("🛠️ Corrigiendo precios en la base de datos...");

  // 1. Obtener todas las órdenes que tengan shippingCents > 0 o que necesiten recálculo
  const orders = await db.orm.public.Orders.all();

  for (const order of orders) {
    if (order.shippingCents > 0 || order.totalCents !== (order.subtotalCents - order.discountCents)) {
      const newTotalCents = order.subtotalCents - order.discountCents;
      
      console.log(`Actualizando Orden ${order.id}...`);
      console.log(` - Antes: shippingCents=${order.shippingCents}, totalCents=${order.totalCents}`);
      console.log(` - Después: shippingCents=0, totalCents=${newTotalCents}`);

      await db.orm.public.Orders.where({ id: order.id }).update({
        shippingCents: 0,
        totalCents: newTotalCents,
      });
      
      // Actualizar también la tabla de pagos si existe para que coincida exactamente
      await db.orm.public.Payments.where({ orderId: order.id }).update({
        amountCents: newTotalCents
      });
    }
  }

  // 2. Corregir las sesiones de checkout previas para mantener la integridad de los datos
  const sessions = await db.orm.public.CheckoutSessions.all();
  for (const session of sessions) {
    if (session.shippingCents > 0 || session.totalCents !== (session.subtotalCents - (session.discountCents ?? 0))) {
      const newTotalCents = session.subtotalCents - (session.discountCents ?? 0);
      
      await db.orm.public.CheckoutSessions.where({ id: session.id }).update({
        shippingCents: 0,
        totalCents: newTotalCents,
      });
    }
  }

  console.log("✅ Base de datos actualizada y precios corregidos correctamente.");
}

run().catch(console.error);
