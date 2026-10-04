import { db } from "../src/prisma/db";

async function run() {
  const categories = await db.orm.public.Categories.where({ isActive: true }).all();
  console.log(JSON.stringify(categories, null, 2));
  await db.close();
}

run();  
