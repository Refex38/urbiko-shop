import { db } from "../src/prisma/db";

async function run() {
  const categories = await db.orm.public.Categories.all();
  
  for (const cat of categories) {
    const newPath = `/images/categories/${cat.slug}.jpg`;
    await db.orm.public.Categories.where({ id: cat.id }).update({ imagePath: newPath });
    console.log(`Updated ${cat.name} with imagePath ${newPath}`);
  }
  
  await db.close();
}

run().catch(console.error);
