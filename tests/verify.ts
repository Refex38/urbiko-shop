import { db } from '../src/prisma/db'
import assert from 'node:assert'

async function runTests() {
  console.log("Iniciando pruebas de módulos...\n")

  try {
    // 1. Catálogo de Productos
    process.stdout.write("Prueba: Obtener productos del catálogo... ")
    const products = await db.orm.public.Products.where({ status: 'active' }).all()
    assert(products.length > 0, "No se encontraron productos activos")
    console.log("✅ OK")

    // 2. Inventario y Variantes
    process.stdout.write("Prueba: Validar variantes e inventario... ")
    const variant = await db.orm.public.ProductVariants.first()
    assert(variant, "No se encontraron variantes de producto")
    console.log("✅ OK")

    // 3. Usuarios (Auth schema sync)
    process.stdout.write("Prueba: Verificar acceso a perfiles de usuarios... ")
    const users = await db.orm.public.Profiles.all()
    assert(Array.isArray(users), "Error al acceder a perfiles")
    console.log("✅ OK")

    // 4. Carritos y Pedidos
    process.stdout.write("Prueba: Acceso a estructura de carritos... ")
    const carts = await db.orm.public.Carts.all()
    assert(Array.isArray(carts), "Error al acceder a carritos")
    console.log("✅ OK")

    console.log("\nTodas las pruebas de base de datos y esquemas pasaron correctamente 🎉")
    process.exit(0)
  } catch (err: any) {
    console.error("❌ FAILED")
    console.error(err.message)
    process.exit(1)
  }
}

runTests()
