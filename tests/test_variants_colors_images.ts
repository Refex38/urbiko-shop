import { db } from '../src/prisma/db';
import { saveProduct } from '../app/actions/catalog-products';
import assert from 'node:assert';

process.env.INTEGRITY_TEST = 'true';

async function runVariantsColorsImagesTest() {
  console.log("=== Comprobación: Variantes, Validación Antiduplicados y Asociación de Imágenes por Color ===");

  const category = await db.orm.public.Categories.first();
  const brand = await db.orm.public.Brands.first();
  assert(category && brand, "Debe existir categoría y marca de prueba");

  const testSlug = `test-sneaker-colorways-${Date.now()}`;

  // 1. Probar validación: Variante con color y talla duplicada
  console.log("\n1. Probando bloqueo de variantes duplicadas (mismo Color y misma Talla)...");
  const duplicateColorSizePayload = {
    name: "Sneaker Test Duplicate Color Size",
    slug: testSlug,
    styleCode: "TEST-BASE-SKU-001",
    description: "Zapato de prueba",
    basePrice: "2000.00",
    categoryId: category.id,
    brandId: brand.id,
    status: "draft",
    images: [{ url: "/images/shoe-placeholder.png", isPrimary: true, colorName: "Panda" }],
    variants: [
      { sku: "SKU-PANDA-6", sizeUs: "6.0", colorName: "Panda", price: "2000.00" },
      { sku: "SKU-PANDA-6-DUP", sizeUs: "6.0", colorName: "Panda", price: "2000.00" } // Duplicado!
    ]
  };

  const dupRes = await saveProduct(duplicateColorSizePayload);
  assert(dupRes.error, "Debe rechazar la combinación duplicada de color y talla");
  console.log(`   ✅ Bloqueo correcto por color+talla repetida: "${dupRes.error}"`);

  // 2. Probar validación: SKU duplicado
  console.log("\n2. Probando bloqueo de SKU duplicado...");
  const duplicateSkuPayload = {
    ...duplicateColorSizePayload,
    variants: [
      { sku: "SAME-SKU-123", sizeUs: "6.0", colorName: "Panda", price: "2000.00" },
      { sku: "SAME-SKU-123", sizeUs: "7.0", colorName: "Chicago", price: "2000.00" } // Mismo SKU!
    ]
  };

  const dupSkuRes = await saveProduct(duplicateSkuPayload);
  assert(dupSkuRes.error, "Debe rechazar SKU duplicado");
  console.log(`   ✅ Bloqueo correcto por SKU repetido: "${dupSkuRes.error}"`);

  // 3. Probar guardado exitoso con múltiples colores e imágenes asignadas por color
  console.log("\n3. Probando guardado exitoso con múltiples colorways e imágenes asignadas...");
  const validPayload = {
    name: "Sneaker Test Multi Colors",
    slug: testSlug,
    styleCode: `SKU-${Date.now()}`,
    description: "Sneaker de prueba con múltiples colores e imágenes independientes.",
    basePrice: "2499.00",
    categoryId: category.id,
    brandId: brand.id,
    status: "draft",
    images: [
      { url: "test-panda-1.png", isPrimary: true, colorName: "Panda" },
      { url: "test-panda-2.png", isPrimary: false, colorName: "Panda" },
      { url: "test-chicago-1.png", isPrimary: false, colorName: "Chicago" }
    ],
    variants: [
      { sku: `TEST-PANDA-6-${Date.now()}`, sizeUs: "6.0", colorName: "Panda", price: "2499.00" },
      { sku: `TEST-PANDA-7-${Date.now()}`, sizeUs: "7.0", colorName: "Panda", price: "2499.00" },
      { sku: `TEST-CHICAGO-6-${Date.now()}`, sizeUs: "6.0", colorName: "Chicago", price: "2499.00" }
    ]
  };

  const saveRes = await saveProduct(validPayload);
  assert(saveRes.success, `Debe guardar el producto correctamente: ${saveRes.error}`);
  console.log("   ✅ Producto creado exitosamente con múltiples colorways");

  // 4. Verificar persistencia de colorName en ProductImages
  const createdProduct = await db.orm.public.Products
    .where({ slug: testSlug })
    .include('productImages')
    .include('productVariants')
    .first();

  assert(createdProduct, "El producto creado debe existir en la base de datos");
  assert.strictEqual(createdProduct.productVariants.length, 3, "Debe tener 3 variantes");
  assert.strictEqual(createdProduct.productImages.length, 3, "Debe tener 3 imágenes");

  const pandaImgs = createdProduct.productImages.filter(img => img.colorName === "Panda");
  const chicagoImgs = createdProduct.productImages.filter(img => img.colorName === "Chicago");

  assert.strictEqual(pandaImgs.length, 2, "El color Panda debe tener exactamente 2 fotos asociadas");
  assert.strictEqual(chicagoImgs.length, 1, "El color Chicago debe tener exactamente 1 foto asociada");
  console.log(`   ✅ Trazabilidad fotográfica confirmada: Panda (${pandaImgs.length} fotos), Chicago (${chicagoImgs.length} fotos)`);

  // 5. Limpieza de datos de prueba
  await db.orm.public.Products.where({ id: createdProduct.id }).delete();
  console.log("   ✅ Datos de prueba limpiados correctamente");

  console.log("\n=== Todas las comprobaciones de variantes, colores e imágenes pasaron al 100% ===");
}

runVariantsColorsImagesTest()
  .then(() => process.exit(0))
  .catch(err => {
    console.error("❌ Fallo en comprobación:", err);
    process.exit(1);
  });
