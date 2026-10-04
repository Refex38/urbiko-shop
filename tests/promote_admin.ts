import { db } from "../src/prisma/db";

async function run() {
  const users = await db.orm.public.Profiles.all();
  if (users.length === 0) {
    console.log("No hay usuarios registrados en la base de datos.");
    return;
  }
  
  const userToPromote = users[0]; // Promovemos al primer usuario (el tuyo)
  
  await db.orm.public.Profiles.where({ id: userToPromote.id }).update({ role: 'admin' });
  console.log(`✅ Usuario ${userToPromote.email} ha sido promovido a ADMIN.`);
}

run();
