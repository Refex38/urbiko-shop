import { db } from '../src/prisma/db';
import { saveProduct } from '../app/actions/catalog-products';
import assert from 'node:assert';

process.env.INTEGRITY_TEST = 'true';

async function runTradeInTest() {
  console.log("=== Comprobación Integral: Módulo Trade-In (Catálogo, Mostrador RFID & Frontend) ===");

  const category = await db.orm.public.Categories.first();
  const brand = await db.orm.public.Brands.first();
  assert(category && brand, "Debe existir categoría y marca de prueba");

  const testSlug = `test-tradein-sneaker-${Date.now()}`;

  // 1. Guardar un producto clasificado como Trade-In Certificado
  console.log("\n1. Probando creación de producto Trade-In con metadatos...");
  const tradeInPayload = {
    name: "Air Jordan 1 High Lost & Found (Trade-In Certificado)",
    slug: testSlug,
    styleCode: "TRD-LOST-FOUND-001",
    description: "Par físico auténtico recibido vía Trade-In. Inspección física aprobada y chip NFC verificado.",
    basePrice: "4800.00",
    compareAtPrice: "6500.00",
    categoryId: category.id,
    brandId: brand.id,
    status: "active",
    isTradeIn: true,
    tradeInData: {
      conditionGrade: "9.5/10 - Casi Impecable",
      boxCondition: "original_box",
      includedAccessories: "Caja especial, papel vintage, ticket de compra original, Pasaporte NFC Urbiko",
      verifiedEpc: "EA9E9F07A17AAFA77D57D7C8"
    },
    images: [
      { url: "test-lost-found.png", isPrimary: true, colorName: "Chicago" }
    ],
    variants: [
      { sku: `TRD-AJ1-85-${Date.now()}`, sizeUs: "8.5", colorName: "Chicago", price: "4800.00" }
    ]
  };

  const res = await saveProduct(tradeInPayload);
  assert(res.success, `Debe guardar el producto de Trade-In correctamente: ${res.error}`);
  console.log("   ✅ Producto Trade-In guardado exitosamente en base de datos.");

  // 2. Verificar que se persistió correctamente en PostgreSQL
  console.log("\n2. Verificando campos y metadatos persistidos en DB...");
  const saved = await db.orm.public.Products
    .where({ slug: testSlug })
    .include('productImages')
    .include('productVariants')
    .first();

  assert(saved, "El producto debe existir en la base de datos");
  assert.strictEqual(saved.metaTitle, "TRADE_IN", "metaTitle debe ser TRADE_IN");
  assert(saved.metaDescription, "metaDescription debe contener JSON con datos de Trade-In");
  assert.strictEqual(saved.basePriceCents, 480000, "basePriceCents debe ser 480000 ($4,800 MXN)");
  assert.strictEqual(saved.compareAtPriceCents, 650000, "compareAtPriceCents debe ser 650000 ($6,500 MXN)");

  const parsedMeta = JSON.parse(saved.metaDescription);
  assert.strictEqual(parsedMeta.conditionGrade, "9.5/10 - Casi Impecable", "La calificación estética debe coincidir");
  assert.strictEqual(parsedMeta.boxCondition, "original_box", "La condición de caja debe coincidir");
  assert.strictEqual(parsedMeta.verifiedEpc, "EA9E9F07A17AAFA77D57D7C8", "El chip NFC verificado debe coincidir");
  console.log("   ✅ Metadatos de Trade-In verificados correctamente en DB.");

  // 3. Probar consulta de filtrado por Trade-In
  console.log("\n3. Verificando consulta de catálogo para Trade-In...");
  const catalogTradeIn = await db.orm.public.Products
    .where({ status: 'active', metaTitle: 'TRADE_IN' })
    .all();

  const foundInCatalog = catalogTradeIn.some(p => p.id === saved.id);
  assert(foundInCatalog, "El producto debe ser encontrado en la consulta de Trade-In del catálogo");
  console.log(`   ✅ Filtrado en catálogo exitoso (Total Trade-In en tienda: ${catalogTradeIn.length})`);

  // 4. Limpieza de datos
  await db.orm.public.Products.where({ id: saved.id }).delete();
  console.log("\n4. Limpieza de registros de prueba completada.");

  console.log("\n=== Todas las comprobaciones de Trade-In pasaron al 100% ===");
}

runTradeInTest()
  .then(() => process.exit(0))
  .catch(err => {
    console.error("❌ Fallo en comprobación Trade-In:", err);
    process.exit(1);
  });
