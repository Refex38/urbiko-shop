import { db } from '../src/prisma/db';
import { assignUnitToOrderItem, verifyAndDeliverOrderWithNfc, unassignUnitFromOrderItem } from '../app/actions/admin';
import assert from 'node:assert';

async function testConcurrencyAndDoubleBooking() {
  console.log("=== Comprobación de Concurrencia y Conflicto de Pares Idénticos ===");

  // 1. Obtener 2 órdenes distintas
  const orders = await db.orm.public.Orders
    .where({ status: 'ready_for_pickup' })
    .include('orderItems')
    .all();

  assert(orders.length >= 2, "Se requieren al menos 2 órdenes en ready_for_pickup para simular concurrencia");

  const orderA = orders[0];
  const orderB = orders[1];
  const itemA = orderA.orderItems[0];
  const itemB = orderB.orderItems[0];

  console.log(`\n1. Simulando Pedido A (#${orderA.orderNumber}) y Pedido B (#${orderB.orderNumber})`);

  // Limpiar residuos previos en estos items
  await db.orm.public.OrderItemUnits.where({ orderItemId: itemA.id }).delete();
  await db.orm.public.OrderItemUnits.where({ orderItemId: itemB.id }).delete();

  // 2. Buscar o preparar una unidad física con tag activo
  let taggedUnit = await db.orm.public.InventoryUnits
    .where({ status: 'in_stock' })
    .include('rfidTags')
    .include('orderItemUnits')
    .all()
    .then(units => units.find(u => (!u.orderItemUnits || u.orderItemUnits.length === 0) && u.rfidTags?.some((t: any) => t.status === 'active')));

  if (!taggedUnit) {
    const candidate = await db.orm.public.InventoryUnits
      .include('rfidTags')
      .all()
      .then(units => units.find(u => u.rfidTags?.some((t: any) => t.status === 'active')));
    if (candidate) {
      await db.orm.public.OrderItemUnits.where({ unitId: candidate.id }).delete();
      await db.orm.public.InventoryUnits.where({ id: candidate.id }).update({ status: 'in_stock' });
      taggedUnit = candidate;
    }
  }

  assert(taggedUnit, "Debe existir una unidad con tag activo");
  const activeTag = taggedUnit.rfidTags.find((t: any) => t.status === 'active')!;

  console.log(`\n2. Par físico en disputa: S/N ${taggedUnit.serialNumber} (UID: ${activeTag.epc})`);

  try {
    // 3. El Pedido A aparta el par en bodega
    console.log("\n3. Pedido A aparta el par...");
    await db.orm.public.OrderItems.where({ id: itemA.id }).update({ variantId: taggedUnit.variantId });
    await db.orm.public.OrderItems.where({ id: itemB.id }).update({ variantId: taggedUnit.variantId });

    const resA = await assignUnitToOrderItem(itemA.id, taggedUnit.id);
    assert.strictEqual(resA.success, true, "Pedido A debe apartar con éxito");
    console.log("   ✅ Pedido A apartó el par con éxito. El estatus del par cambió a 'reserved'.");

    // 4. El Pedido B (abierto al mismo tiempo en otra pestaña) intenta apartar el MISMO par
    console.log("\n4. Pedido B intenta apartar el mismo par que ya fue reservado...");
    const resB = await assignUnitToOrderItem(itemB.id, taggedUnit.id);
    assert.strictEqual(resB.success, false, "Pedido B NO debe poder apartar un par ya reservado");
    assert(resB.error?.includes("ya no está disponible") || resB.error?.includes("ya fue apartada"), `Mensaje esperado de bloqueo: ${resB.error}`);
    console.log(`   ✅ Bloqueo de concurrencia exitoso: "${resB.error}"`);

    // 5. En mostrador: El encargado abre el Pedido B e intenta escanear la tarjeta del Pedido A
    console.log("\n5. En mostrador, se intenta escanear la tarjeta del Pedido A en el Pedido B...");
    const freshOrderB = await db.orm.public.Orders.where({ id: orderB.id }).include('orderItems').first();
    const scansForB = (freshOrderB?.orderItems || []).map((it: any) => ({
      orderItemId: it.id,
      scannedUid: it.id === itemB.id ? activeTag.epc : "10C089A7A831BCCC0926238E"
    }));

    const deliverResB = await verifyAndDeliverOrderWithNfc(orderB.id, scansForB);
    assert.strictEqual(deliverResB.success, false, "Mostrador debe rechazar entregar una tarjeta apartada por otro pedido");
    assert(deliverResB.error?.includes("CONFLICTO DE CUSTODIA") || deliverResB.error?.includes("INCONSISTENCIA"), `Mensaje esperado de conflicto: ${deliverResB.error}`);
    console.log(`   ✅ Antifraude en mostrador exitoso: "${deliverResB.error}"`);
  } finally {
    // 6. Limpieza: desvincular y restaurar par
    await unassignUnitFromOrderItem(itemA.id, taggedUnit.id);
    console.log("\n6. Limpieza completada. Par físico restaurado a 'in_stock'.");
  }

  console.log("\n🎉 TODAS LAS PRUEBAS DE CONCURRENCIA Y BLINDAJE PASARON AL 100%!");
}

testConcurrencyAndDoubleBooking().catch(err => {
  console.error("❌ Falló la prueba:", err);
  process.exit(1);
});
