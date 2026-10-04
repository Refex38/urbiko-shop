import { db } from "../src/prisma/db";

async function run() {
  console.log("Fetching webhook events...");
  const events = await db.orm.public.PaymentWebhookEvents.all();
  
  if (events.length === 0) {
    console.log("No webhook events found in the database.");
  } else {
    for (const ev of events) {
      console.log(`Event: ${ev.eventId} | Status: ${ev.status} | Type: ${ev.eventType}`);
    }
  }
}

run().catch(console.error);
