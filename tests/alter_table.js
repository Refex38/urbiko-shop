import pg from 'pg';

const { Client } = pg;

async function run() {
  const client = new Client({
    connectionString: "postgresql://postgres:qd2sqHFdvx7mJ2gb@db.jdteyrwoauxyixnmyeet.supabase.co:5432/postgres"
  });
  await client.connect();
  console.log("Conectado. Ejecutando ALTER TABLE...");
  try {
    await client.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pickup_date date;");
    console.log("✅ Columna pickup_date añadida a public.orders");
  } catch (e) {
    console.error("Error", e);
  } finally {
    await client.end();
  }
}

run();
