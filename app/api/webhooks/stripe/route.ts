import { db } from "@/src/prisma/db";
import { stripe } from "@/utils/stripe";
import { NextRequest, NextResponse } from "next/server";
import { getPgPool } from "@/utils/pg-pool";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature") as string;

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (error: any) {
    console.error("Webhook signature verification failed.", error.message);
    if (process.env.NODE_ENV !== 'production') {
      console.log("🛠️ Dev Mode: Saltando verificación de firma, usando body plano...");
      event = JSON.parse(body);
    } else {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
  }

  try {
    await db.orm.public.PaymentWebhookEvents.create({
      provider: 'stripe',
      eventId: event.id || 'unknown_event_id',
      eventType: event.type || 'unknown_event',
      signatureValid: true,
      payload: JSON.parse(body),
      status: 'received'
    });
  } catch (e: any) {
    console.error("Error al guardar el evento del webhook en DB:", e);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as any;
    const checkoutSessionId = session.client_reference_id;

    if (!checkoutSessionId) {
      await db.orm.public.PaymentWebhookEvents.where({ eventId: event.id }).update({ status: 'ignored' });
      return NextResponse.json({ message: "No client_reference_id provided" });
    }

    const checkoutSession = await db.orm.public.CheckoutSessions.where({ id: checkoutSessionId }).first();
    if (!checkoutSession) {
      return NextResponse.json({ error: "CheckoutSession not found" }, { status: 404 });
    }

    await db.orm.public.CheckoutSessions.where({ id: checkoutSessionId }).update({ status: 'completed' });

    const order = await db.orm.public.Orders.create({
      id: checkoutSessionId,
      userId: checkoutSession.userId,
      customerEmail: session.customer_details?.email ?? 'anon@urbiko.com',
      subtotalCents: checkoutSession.subtotalCents,
      shippingCents: checkoutSession.shippingCents,
      taxCents: 0,
      discountCents: checkoutSession.discountCents ?? 0,
      pointsRedeemed: (checkoutSession as any).pointsRedeemed ?? 0,
      pointsDiscountCents: (checkoutSession as any).pointsDiscountCents ?? 0,
      totalCents: checkoutSession.totalCents,
      status: 'ready_for_pickup',
      paymentStatus: 'paid',
      fulfillmentStatus: 'unfulfilled',
    });

    // If points were redeemed, deduct them atomically from the user's balance and record in ledger
    const pointsToDeduct = (checkoutSession as any).pointsRedeemed ?? 0;
    if (pointsToDeduct > 0 && checkoutSession.userId) {
      const pool = getPgPool();
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const userRes = await client.query(
          `SELECT points_balance FROM public.profiles WHERE id = $1 FOR UPDATE`,
          [checkoutSession.userId]
        );
        const currentBal = Number(userRes.rows[0]?.points_balance) || 0;
        const newBal = Math.max(0, currentBal - pointsToDeduct);

        await client.query(
          `UPDATE public.profiles SET points_balance = $1, updated_at = now() WHERE id = $2`,
          [newBal, checkoutSession.userId]
        );

        await client.query(
          `INSERT INTO public.loyalty_points_ledger 
            (user_id, amount, balance_after, transaction_type, order_id, reason, metadata)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            checkoutSession.userId,
            -pointsToDeduct,
            newBal,
            'PURCHASE_REDEEM',
            order.id,
            `Redención de puntos en Pedido #${String(order.orderNumber)}`,
            JSON.stringify({
              orderId: order.id,
              orderNumber: String(order.orderNumber),
              discountCents: (checkoutSession as any).pointsDiscountCents ?? 0,
              checkoutSessionId
            })
          ]
        );
        await client.query("COMMIT");
      } catch (ptsErr) {
        await client.query("ROLLBACK");
        console.error("Error al deducir puntos en webhook de Stripe:", ptsErr);
      } finally {
        client.release();
      }
    }

    await db.orm.public.Payments.create({
      orderId: order.id,
      idempotencyKey: event.id,
      amountCents: session.amount_total ?? checkoutSession.totalCents,
      provider: 'stripe',
      methodType: 'card',
      status: 'succeeded',
      providerPaymentId: session.payment_intent as string,
    });

    if (checkoutSession.cartId) {
      const cart = await db.orm.public.Carts.where({ id: checkoutSession.cartId })
        .include('cartItems', q => q.include('variant', v => v.include('product', p => p.include('productImages'))))
        .first();

      if (cart && cart.cartItems) {
        for (const item of cart.cartItems as any[]) {
          const primaryImg = item.variant?.product?.productImages?.find((img: any) => img.isPrimary) || item.variant?.product?.productImages?.[0];
          await db.orm.public.OrderItems.create({
            orderId: order.id,
            variantId: item.variantId,
            productName: item.variant.product.name,
            sku: item.variant.sku,
            colorName: item.variant.colorName,
            sizeUs: item.variant.sizeUs,
            imagePath: primaryImg?.storagePath || null,
            unitPriceCents: item.unitPriceCents ?? item.variant.priceCents ?? item.variant.product.basePriceCents,
            quantity: item.quantity,
            totalCents: (item.unitPriceCents ?? item.variant.priceCents ?? item.variant.product.basePriceCents) * item.quantity,
          });

          let qtyToDeduct = item.quantity;
          const levels = await db.orm.public.InventoryLevels
            .where((lvl: any) => lvl.variantId.eq(item.variantId))
            .all();

          for (const lvl of levels) {
            if (qtyToDeduct <= 0) break;
            const deduct = Math.min(lvl.onHand, qtyToDeduct);
            if (deduct > 0) {
              await db.orm.public.InventoryLevels
                .where((l: any) => l.variantId.eq(lvl.variantId))
                .where((l: any) => l.locationId.eq(lvl.locationId))
                .update({ onHand: lvl.onHand - deduct });
              qtyToDeduct -= deduct;
            }
          }
        }
      }
      await db.orm.public.Carts.where({ id: checkoutSession.cartId }).update({ status: 'converted' });
    }

    await db.orm.public.PaymentWebhookEvents.where({ eventId: event.id }).update({ status: 'processed' });
  } else {
    await db.orm.public.PaymentWebhookEvents.where({ eventId: event.id }).update({ status: 'ignored' });
  }

  return NextResponse.json({ received: true });
}
