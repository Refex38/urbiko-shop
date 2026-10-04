import { db } from "../src/prisma/db";

async function run() {
  const sessions = await db.orm.public.CheckoutSessions.all();
  console.log("Totales:", sessions.length);
  const openSessions = sessions.filter(s => s.status === 'open');
  console.log("Abiertas (Pendientes de Webhook):", openSessions.length);
  for (const s of openSessions) {
    console.log(`- Sesión ${s.id} (creada: ${s.createdAt})`);
  }
}
run();
