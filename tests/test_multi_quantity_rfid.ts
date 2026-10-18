import { db } from '../src/prisma/db';
import { assignNewRfidTag } from '../app/actions/rfid';
import { verifyAndDeliverOrderWithNfc, revertDelivery } from '../app/actions/admin';
import assert from 'node:assert';
import { Temporal } from 'temporal-polyfill';

process.env.INTEGRITY_TEST = 'true';

async function runMultiQuantityTest() {
  console.log("=== Comprobación: Manejo de Múltiples Unidades (quantity > 1) y Asignación de Tarjetas RFID ===");

  // 1. Obtener una variante de prueba existente en la base de datos
  const variant = await db.orm.public.ProductVariants.first();
  assert(variant, "Debe existir al menos una variante en el catálogo");
  console.log(`Variante de prueba: ID ${variant.id} (Talla ${variant.sizeUs})`);

  // 2. Crear una orden de prueba temporal con quantity = 2
  const dummyOrderNumber = BigInt(999901);
  await db.orm.public.Orders.where({ orderNumber: dummyOrderNumber }).delete();

  const testOrder = await db.orm.public.Orders.create({
    orderNumber: dummyOrderNumber,
    customerEmail: "cliente.multi@urbiko.test",
    shippingAddress: { city: "León", state: "Guanajuato" },
    subtotalCents: 500000,
    totalCents: 500000,
    status: 'ready_for_pickup',
    paymentStatus: 'paid',
    placedAt: Temporal.Now.instant()
  });

  const testOrderItem = await db.orm.public.OrderItems.create({
    orderId: testOrder.id,
    variantId: variant.id,
    sku: "TEST-SKU-001",
    productName: "Air Jordan Test Multi",
    colorName: "Black/Red",
    sizeUs: String(variant.sizeUs),
    quantity: 2,
    unitPriceCents: 250000,
    totalCents: 500000
  });

  console.log(`✅ Orden creada: Folio #${testOrder.orderNumber} con artículo ${testOrderItem.productName} (Cantidad: 2 pares físicos)`);

  // 3. Simular asignación de Tarjeta 1 (Par 1 de 2)
  const UID_PAR_1 = "E1A2B3C4D501020304050601";
  const UID_PAR_2 = "E1A2B3C4D501020304050602";

  // Limpiar UIDs previos si existieran
  await db.orm.public.RfidTags.where({ epc: UID_PAR_1 }).delete();
  await db.orm.public.RfidTags.where({ epc: UID_PAR_2 }).delete();

  const res1 = await assignNewRfidTag(variant.id, UID_PAR_1, testOrderItem.id);
  assert(res1.success, `Debe asignar exitosamente la primera tarjeta: ${res1.error}`);
  console.log(`✅ Par 1 de 2 asignado con UID: ${UID_PAR_1}`);

  // Verificar que el artículo tiene 1 unidad asignada
  let itemUnits = await db.orm.public.OrderItemUnits.where({ orderItemId: testOrderItem.id }).all();
  assert.strictEqual(itemUnits.length, 1, "Debe haber exactamente 1 unidad asignada tras el primer escaneo");

  // 4. Simular asignación de Tarjeta 2 (Par 2 de 2)
  const res2 = await assignNewRfidTag(variant.id, UID_PAR_2, testOrderItem.id);
  assert(res2.success, `Debe asignar exitosamente la segunda tarjeta: ${res2.error}`);
  console.log(`✅ Par 2 de 2 asignado con UID: ${UID_PAR_2}`);

  // Verificar que el artículo ahora tiene 2 unidades asignadas
  itemUnits = await db.orm.public.OrderItemUnits.where({ orderItemId: testOrderItem.id }).all();
  assert.strictEqual(itemUnits.length, 2, "Debe haber exactamente 2 unidades físicas asignadas al artículo");
  console.log(`✅ Integridad confirmada: 2 unidades físicas independientes vinculadas al mismo OrderItem`);

  // 5. Test Antifraude: Intento de entrega con sólo 1 tarjeta escaneada para un pedido de 2 pares
  console.log("\n--- Prueba Antifraude: Entrega Incompleta ---");
  const incompleteScans = [
    { orderItemId: testOrderItem.id, scannedUid: UID_PAR_1, pieceIndex: 0 }
  ];
  const incompleteRes = await verifyAndDeliverOrderWithNfc(testOrder.id, incompleteScans);
  assert.strictEqual(incompleteRes.success, false, "Debe rechazar la entrega si falta escanear la segunda tarjeta");
  console.log(`   ✅ Bloqueo correcto por faltante: "${incompleteRes.error}"`);

  // 6. Test Antifraude: Intento de usar la MISMA tarjeta para ambos pares (Duplicado)
  console.log("\n--- Prueba Antifraude: Tarjeta Duplicada ---");
  const duplicateScans = [
    { orderItemId: testOrderItem.id, scannedUid: UID_PAR_1, pieceIndex: 0 },
    { orderItemId: testOrderItem.id, scannedUid: UID_PAR_1, pieceIndex: 1 }
  ];
  const duplicateRes = await verifyAndDeliverOrderWithNfc(testOrder.id, duplicateScans);
  assert.strictEqual(duplicateRes.success, false, "Debe rechazar el uso de la misma tarjeta para 2 pares");
  console.log(`   ✅ Bloqueo correcto por duplicado: "${duplicateRes.error}"`);

  // 7. Entrega Válida con 2 tarjetas distintas y auténticas
  console.log("\n--- Prueba de Entrega Exitosa ---");
  const validScans = [
    { orderItemId: testOrderItem.id, scannedUid: UID_PAR_1, pieceIndex: 0 },
    { orderItemId: testOrderItem.id, scannedUid: UID_PAR_2, pieceIndex: 1 }
  ];
  const deliverRes = await verifyAndDeliverOrderWithNfc(testOrder.id, validScans);
  assert(deliverRes.success, `La entrega de 2 piezas debe ser exitosa: ${deliverRes.error}`);
  console.log("   ✅ Entrega confirmada y verificada exitosamente frente al cliente");

  // 8. Verificar que ambas unidades pasaron a estatus 'delivered'
  const finalUnits = await db.orm.public.InventoryUnits
    .where(q => q.id.in(itemUnits.map(u => u.unitId)))
    .all();
  assert.strictEqual(finalUnits.length, 2);
  assert(finalUnits.every(u => u.status === 'delivered'), "Todas las unidades físicas del pedido deben marcarse como 'delivered'");
  console.log("   ✅ Todas las unidades físicas actualizadas a 'delivered'");

  // 9. Limpieza de datos de prueba
  await db.orm.public.Orders.where({ id: testOrder.id }).delete();
  console.log("\n=== Todas las comprobaciones de multi-cantidad pasaron al 100% ===");
}

runMultiQuantityTest()
  .then(() => process.exit(0))
  .catch(err => {
    console.error("❌ Fallo en comprobación:", err);
    process.exit(1);
  });
