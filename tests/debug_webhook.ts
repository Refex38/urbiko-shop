import { db } from "../src/prisma/db";

async function run() {
  console.log("Fetching latest checkout session...");
  // OrderBy desc doesn't work, we'll fetch all and get the last one by length
  const sessions = await db.orm.public.CheckoutSessions.all();
  if (sessions.length === 0) {
    console.log("No checkout sessions found.");
    return;
  }
  
  // Sort by createdAt descending
  sessions.sort((a, b) => new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime());
  
  const checkoutSession = sessions[0];
  console.log("Found checkout session:", checkoutSession.id, "cartId:", checkoutSession.cartId);

  try {
    const orderId = checkoutSession.id;
    // Check if order already exists
    const existingOrder = await db.orm.public.Orders.where({ id: orderId }).first();
    if (existingOrder) {
      console.log("Order already exists! Deleting to test again...");
      await db.orm.public.Orders.where({ id: orderId }).delete();
    }

    console.log("1. Update checkout session...");
    await db.orm.public.CheckoutSessions.where({ id: checkoutSession.id }).update({ status: 'completed' });
    console.log("✅ Checkout updated");

    console.log("2. Create order...");
    const order = await db.orm.public.Orders.create({
      id: checkoutSession.id,
      userId: checkoutSession.userId,
      customerEmail: 'test2@urbiko.com',
      subtotalCents: checkoutSession.subtotalCents,
      shippingCents: checkoutSession.shippingCents,
      taxCents: 0,
      discountCents: checkoutSession.discountCents ?? 0,
      totalCents: checkoutSession.totalCents,
      status: 'ready_for_pickup',
      paymentStatus: 'paid',
      fulfillmentStatus: 'unfulfilled',
    });
    console.log("✅ Order created", order.id);

    console.log("3. Create payment...");
    const payment = await db.orm.public.Payments.create({
      orderId: order.id,
      idempotencyKey: 'test_evt_2_' + Date.now(),
      amountCents: checkoutSession.totalCents,
      provider: 'stripe',
      methodType: 'card',
      status: 'succeeded',
      providerPaymentId: 'pi_test_2_' + Date.now(),
    });
    console.log("✅ Payment created", payment.id);

    console.log("4. Fetch cart and create OrderItems...");
    if (checkoutSession.cartId) {
      const cart = await db.orm.public.Carts.where({ id: checkoutSession.cartId })
        .include('cartItems', q => q.include('variant', v => v.include('product')))
        .first();
        
      if (cart && cart.cartItems) {
        console.log(`Found ${cart.cartItems.length} items in cart!`);
        for (const item of cart.cartItems as any[]) {
          console.log(`Creating order item for variant ${item.variantId}...`);
          const unitPriceCents = item.unitPriceCents ?? item.variant.priceCents ?? item.variant.product.basePriceCents;
          
          await db.orm.public.OrderItems.create({
            orderId: order.id,
            variantId: item.variantId,
            productName: item.variant.product.name,
            sku: item.variant.sku,
            colorName: item.variant.colorName,
            sizeUs: item.variant.sizeUs,
            unitPriceCents: unitPriceCents,
            quantity: item.quantity,
            totalCents: unitPriceCents * item.quantity,
          });
          console.log(`✅ OrderItem created`);
        }
      }
      await db.orm.public.Carts.where({ id: checkoutSession.cartId }).update({ status: 'converted' });
      console.log("✅ Cart updated");
    }

    console.log("All steps passed successfully!");

  } catch (err: any) {
    console.error("❌ ERROR CAUGHT:");
    console.error(err);
    if (err.cause) console.error("CAUSE:", err.cause);
  }
}

run().catch(console.error);
