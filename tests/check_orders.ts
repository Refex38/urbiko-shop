import { db } from "../src/prisma/db";

async function run() {
  const orders = await db.orm.public.Orders.include('orderItems').all();
  console.log(`Total de órdenes en la BD: ${orders.length}`);
  
  for (const o of orders) {
    console.log(`Orden #${o.orderNumber} (ID: ${o.id}) - Status: ${o.status}`);
    console.log(`  - Creada: ${o.createdAt}`);
    console.log(`  - Items: ${o.orderItems?.length || 0}`);
  }
}
run();
