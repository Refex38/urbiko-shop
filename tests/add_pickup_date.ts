import { db } from "../src/prisma/db";

async function run() {
  console.log("Añadiendo columna pickup_date a la tabla orders...");
  try {
    const plan = db.raw.sql`ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pickup_date date;`.affectedCount().build();
    await db.runtime().execute(plan);
    console.log("✅ Columna añadida correctamente.");
  } catch (err) {
    console.error("Error al alterar la tabla:", err);
  }
}

run().catch(console.error);
