import { getPassportData } from '../app/actions/passport';
import assert from 'node:assert';

async function verifyPassportModule() {
  console.log("=== Comprobación de Integridad: Módulo de Pasaporte Digital NFC ===");

  // 1. Valid Trade-In Tag (2 orders)
  console.log("\n1. Verificando tag activo con historial Trade-In (EA9E9F07A17AAFA77D57D7C8)...");
  const resTradeIn = await getPassportData('EA9E9F07A17AAFA77D57D7C8');
  assert.strictEqual(resTradeIn.found, true, "El tag debe ser encontrado");
  assert.strictEqual(resTradeIn.status, 'valid', "El status debe ser valid");
  assert.strictEqual(resTradeIn.product?.name, 'Air Max Pro', "El producto debe ser Air Max Pro");
  assert(resTradeIn.product.images.length > 0, "Debe tener fotos de catálogo");
  assert.strictEqual(resTradeIn.traceability?.condition, 'TRADE_IN', "Debe clasificarse como TRADE_IN");
  assert.strictEqual(resTradeIn.traceability?.transferCount, 2, "Debe registrar 2 transferencias");
  assert.strictEqual(resTradeIn.traceability?.currentOrderFolio, 'ORD-100003', "Debe ligarse a la última orden ORD-100003");
  assert(resTradeIn.traceability.history.length >= 2, "Debe tener historial de eventos");
  console.log("✅ OK: Pasaporte Trade-In verificado correctamente con fotos y trazabilidad de 2 pedidos.");

  // 2. Valid New Tag (1 order)
  console.log("\n2. Verificando tag de calzado Nuevo (10C089A7A831BCCC0926238E)...");
  const resNew = await getPassportData('10C089A7A831BCCC0926238E');
  assert.strictEqual(resNew.found, true, "El tag debe ser encontrado");
  assert.strictEqual(resNew.status, 'valid', "El status debe ser valid");
  assert.strictEqual(resNew.traceability?.condition, 'NEW_SEALED', "Debe clasificarse como NEW_SEALED");
  assert.strictEqual(resNew.traceability?.transferCount, 1, "Debe registrar 1 transferencia");
  console.log("✅ OK: Pasaporte de par Nuevo verificado correctamente.");

  // 3. Blacklisted / Revoked Tag
  console.log("\n3. Verificando tag revocado en lista negra (3D1A9F4F1A0AC5A1EF9CF7BE)...");
  const resRevoked = await getPassportData('3D1A9F4F1A0AC5A1EF9CF7BE');
  assert.strictEqual(resRevoked.found, true, "El tag debe existir");
  assert.strictEqual(resRevoked.status, 'revoked', "El status debe ser revoked");
  assert(resRevoked.message.includes('REVOCADO'), "El mensaje debe alertar sobre revocación");
  console.log("✅ OK: Alerta antifraude por revocación verificada correctamente.");

  // 4. Counterfeit / Unregistered Tag
  console.log("\n4. Verificando tag desconocido/falso (FFFFFFFFFFFFFFFFFFFFFFFF)...");
  const resFake = await getPassportData('FFFFFFFFFFFFFFFFFFFFFFFF');
  assert.strictEqual(resFake.found, false, "El tag no debe existir");
  assert.strictEqual(resFake.status, 'not_found', "El status debe ser not_found");
  console.log("✅ OK: Alerta de tag no registrado / apócrifo verificada correctamente.");

  // 5. Privacy Leak Check
  console.log("\n5. Verificando que NO se filtre información personal ni sensible...");
  const rawJson = JSON.stringify(resTradeIn);
  assert(!rawJson.includes("password"), "No debe contener contraseñas");
  assert(!rawJson.includes("creditCard"), "No debe contener datos bancarios");
  assert(!rawJson.includes("@example.com") && !rawJson.includes("email"), "No debe exponer correos electrónicos");
  console.log("✅ OK: Privacidad blindada garantizada.");

  console.log("\n🎉 Todas las comprobaciones de integridad pasaron al 100%.");
}

verifyPassportModule().catch((err) => {
  console.error("❌ Error en comprobación:", err);
  process.exit(1);
});
