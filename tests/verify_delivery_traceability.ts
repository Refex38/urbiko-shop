import { db } from '../src/prisma/db';
import {
  getAvailableUnitsForVariant,
  assignUnitToOrderItem,
  unassignUnitFromOrderItem,
  verifyAndDeliverOrderWithNfc,
  revertDelivery
} from '../app/actions/admin';
import assert from 'node:assert';

async function verifyDeliveryTraceability() {
  console.log("=== Comprobación de Integridad: Flujo de Bodega, Custodia NFC y Entrega en Mostrador ===");

  // 1. Localizar orden #100015 (New Balance 550)
  const order = await db.orm.public.Orders
    .where({ orderNumber: BigInt(100015) })
    .include('orderItems', q => q
      .include('variant')
      .include('orderItemUnits', u => u.include('unit', un => un.include('rfidTags')))
    )
    .first();

  assert(order, "La orden #100015 debe existir");
  assert(order.orderItems.length === 1, "La orden #100015 debe tener 1 artículo");
  const orderItem: any = order.orderItems[0];
  console.log(`\n1. Orden seleccionada: Folio #${order.orderNumber} - ${orderItem.productName} (Talla: ${orderItem.sizeUs})`);

  // Asegurar estado inicial listo para entrega
  await db.orm.public.Orders.where({ id: order.id }).update({ status: 'ready_for_pickup' });

  // 2. Comprobar o preparar una unidad física en bodega con tag NFC activo
  const variantUnits = await db.orm.public.InventoryUnits
    .where({ variantId: String(orderItem.variantId) })
    .include('rfidTags')
    .all();

  assert(variantUnits.length > 0, "Debe haber unidades físicas para la variante");
  const targetUnit: any = variantUnits[0];

  const TEST_UID = "A1B2C3D4E5F6010203040506";
  let existingTag = await db.orm.public.RfidTags.where({ epc: TEST_UID }).first();
  if (!existingTag) {
    existingTag = await db.orm.public.RfidTags.create({
      epc: TEST_UID,
      status: 'active',
      unitId: targetUnit.id
    });
  } else {
    await db.orm.public.RfidTags.where({ id: existingTag.id }).update({
      unitId: targetUnit.id,
      status: 'active'
    });
  }
  console.log(`   ✅ Unidad física S/N ${targetUnit.serialNumber} vinculada con UID: ${TEST_UID}`);

  // 3. Probar getAvailableUnitsForVariant (Vista de Bodega)
  const available = await getAvailableUnitsForVariant(String(orderItem.variantId));
  const foundTaggedUnit = available.find(u => u.id === targetUnit.id);
  assert(foundTaggedUnit, "La unidad vinculada debe aparecer en inventario disponible de bodega");
  assert.strictEqual(foundTaggedUnit.hasActiveTag, true, "La unidad debe reportar tag activo");
  console.log("   ✅ Bodega OK: 'getAvailableUnitsForVariant' detecta la unidad con tag NFC lista para picking.");

  // 4. Asignar unidad física al pedido (Picking en Bodega)
  const assignRes = await assignUnitToOrderItem(String(orderItem.id), String(targetUnit.id));
  assert(assignRes.success, `La asignación debe tener éxito: ${assignRes.error}`);
  console.log(`   ✅ Picking OK: Par S/N ${assignRes.unit?.serialNumber} asignado formalmente al pedido.`);

  // 5. Simular intento de entrega con tarjeta errónea o apócrifa (Antifraude en Mostrador)
  console.log("\n5. Simulando intento de entrega con tarjeta errónea en mostrador...");
  const fakeRes = await verifyAndDeliverOrderWithNfc(order.id, [
    { orderItemId: String(orderItem.id), scannedUid: "DEADBEEF0011223344556677" }
  ]);
  assert.strictEqual(fakeRes.success, false, "Debe rechazar la tarjeta errónea");
  assert(fakeRes.error?.includes("DISCREPANCIA"), `Debe advertir discrepancia: ${fakeRes.error}`);
  console.log(`   ✅ Antifraude Mostrador OK: Rechazó tarjeta con error -> "${fakeRes.error}"`);

  // 6. Confirmar entrega con el UID físico correcto en mostrador frente al cliente
  console.log("\n6. Confirmando entrega frente al cliente con UID escaneado válido...");
  const validRes = await verifyAndDeliverOrderWithNfc(order.id, [
    { orderItemId: String(orderItem.id), scannedUid: TEST_UID }
  ]);
  assert.strictEqual(validRes.success, true, `La entrega con UID válido debe proceder: ${validRes.error}`);
  console.log("   ✅ Entrega Mostrador OK: Verificación física validada y custodia transferida.");

  // 7. Verificar cambio de estados y bitácora de auditoría
  const deliveredOrder = await db.orm.public.Orders.where({ id: order.id }).first();
  assert.strictEqual(deliveredOrder?.status, 'delivered', "El pedido debe pasar a estatus 'delivered'");

  const deliveredUnit = await db.orm.public.InventoryUnits.where({ id: targetUnit.id }).first();
  assert.strictEqual(deliveredUnit?.status, 'delivered', "La unidad debe pasar a 'delivered'");
  assert(deliveredUnit?.soldAt !== null, "Debe registrar fecha de venta soldAt");

  const auditLog = await db.orm.public.AuditLogs
    .where({ entityId: order.id, action: 'ORDER_DELIVERED_NFC_VERIFIED' })
    .first();
  assert(auditLog, "Debe existir registro en AuditLogs con acción ORDER_DELIVERED_NFC_VERIFIED");
  console.log("   ✅ Auditoría OK: Bitácora registrada con sello de tiempo y UIDs verificados.");

  // 8. Revertir y limpiar estado del pedido para dejarlo listo
  await revertDelivery(order.id);
  await unassignUnitFromOrderItem(String(orderItem.id), String(targetUnit.id));
  console.log("\n8. Limpieza de prueba: Pedido revertido y unidad desvinculada para mantener estado limpio.");

  console.log("\n🎉 TODAS LAS PRUEBAS DE TRAZABILIDAD Y ENTREGA NFC EN MOSTRADOR PASARON AL 100%!");
}

verifyDeliveryTraceability().catch(err => {
  console.error("❌ Falló la prueba de trazabilidad:", err);
  process.exit(1);
});
