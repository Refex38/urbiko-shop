process.env.INTEGRITY_TEST = 'true';
import { db } from '../src/prisma/db';
import { assignNewRfidTag } from '../app/actions/rfid';
import assert from 'node:assert';

async function testAutoLinkScenario() {
  console.log("=== Comprobación: Asignación de Tag en RFID y Auto-Vinculación con Pedido Pendiente ===");

  // 1. Tomar una variante existente
  const variant = await db.orm.public.ProductVariants.first();
  assert(variant, "Debe existir al menos una variante");

  // 2. Localizar o usar una orden activa en ready_for_pickup
  const order = await db.orm.public.Orders
    .where({ status: 'ready_for_pickup' })
    .include('orderItems')
    .first();

  assert(order && order.orderItems.length > 0, "Debe haber una orden con items");
  const testItem = order.orderItems[0];

  // Desvincular temporalmente cualquier unidad que tenga para simular que no tenía tarjeta
  await db.orm.public.OrderItemUnits.where({ orderItemId: testItem.id }).delete();
  await db.orm.public.OrderItems.where({ id: testItem.id }).update({ variantId: variant.id });

  console.log(`\n1. Simulación iniciada: Pedido #${order.orderNumber} esperando par para variante ${variant.id}`);
  const beforeUnits = await db.orm.public.OrderItemUnits.where({ orderItemId: testItem.id }).all();
  assert.strictEqual(beforeUnits.length, 0, "El pedido no debe tener unidad física asignada al inicio");
  console.log("   ✅ Pedido verificado: No tiene par ni tag asignado inicialmente.");

  // 3. El administrador registra una nueva tarjeta NFC en el módulo RFID para este producto
  // UID hexadecimal válido (24 caracteres hex)
  const TEST_AUTO_UID = `E1E2E3E4E5E6E7E8E9E0${Math.floor(1000 + Math.random() * 9000).toString(16).toUpperCase()}`.padEnd(24, '0');
  console.log(`\n2. Registrando nueva tarjeta NFC (${TEST_AUTO_UID}) para el sneaker en Control RFID...`);
  
  const rfidRes = await assignNewRfidTag(variant.id, TEST_AUTO_UID);
  assert.strictEqual(rfidRes.success, true, `El registro en RFID debe ser exitoso: ${rfidRes.error}`);
  console.log("   ✅ Tarjeta registrada exitosamente en /admin/rfid.");

  // 4. Comprobar que se vinculó automáticamente al pedido que estaba esperando
  console.log("\n3. Verificando que el pedido ahora tiene la unidad y tag asignados automáticamente...");
  const afterUnits = await db.orm.public.OrderItemUnits
    .where({ orderItemId: testItem.id })
    .include('unit', q => q.include('rfidTags'))
    .all();

  assert.strictEqual(afterUnits.length, 1, "El pedido debe haber recibido la unidad automáticamente");
  const linkedTag = afterUnits[0].unit.rfidTags.find((t: any) => t.status === 'active');
  assert.strictEqual(linkedTag?.epc, TEST_AUTO_UID, "El tag vinculado al pedido debe ser el que acabamos de registrar");
  console.log(`   ✅ AUTO-VINCULACIÓN EXITOSA: El pedido ahora tiene asignado S/N: ${afterUnits[0].unit.serialNumber} con UID: ${linkedTag?.epc}`);

  // 5. Limpieza
  await db.orm.public.OrderItemUnits.where({ orderItemId: testItem.id }).delete();
  await db.orm.public.RfidTags.where({ epc: TEST_AUTO_UID }).delete();
  await db.orm.public.InventoryUnits.where({ id: afterUnits[0].unit.id }).delete();
  console.log("\n4. Limpieza de prueba ejecutada.");

  console.log("\n🎉 COMPROBACIÓN COMPLETADA: Cero discrepancias entre Control RFID y Entrega de Pedidos!");
  process.exit(0);
}

testAutoLinkScenario().catch(err => {
  console.error("❌ Falló la prueba de auto-vinculación:", err);
  process.exit(1);
});
