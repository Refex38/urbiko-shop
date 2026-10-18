"use server";

import { db } from "@/src/prisma/db";
import { stripe } from "@/utils/stripe";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { randomUUID } from "crypto";
import { getPgPool } from "@/utils/pg-pool";

export async function createCheckoutSession(formData?: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  if (!user.email_confirmed_at) {
    redirect('/cart?error=unverified');
  }

  const cart = await db.orm.public.Carts
    .where({ userId: user.id, status: 'active' })
    .include('cartItems', q => q.include('variant', v => v.include('product')))
    .first();

  if (!cart || !cart.cartItems || cart.cartItems.length === 0) {
    throw new Error("El carrito está vacío");
  }

  let subtotalCents = 0;
  const lineItems = cart.cartItems.map((item: any) => {
    const unitPrice = item.unitPriceCents ?? item.variant.priceCents ?? item.variant.product.basePriceCents;
    subtotalCents += unitPrice * item.quantity;

    return {
      price_data: {
        currency: 'mxn',
        product_data: {
          name: `${item.variant.product.name} (Talla: ${item.variant.sizeUs})`,
        },
        unit_amount: unitPrice,
      },
      quantity: item.quantity,
    };
  });

  const shippingCents = 0;

  // Anti-tamper: Fetch verified points balance from database
  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  const verifiedPointsBalance = Math.max(0, profile?.pointsBalance ?? 0);

  const rawRequestedPoints = Number(formData?.get('pointsToRedeem') || 0);
  let pointsRedeemed = 0;

  if (rawRequestedPoints > 0) {
    // 1 Point = 100 cents ($1.00 MXN)
    // Max points cannot exceed customer balance and cannot exceed total subtotal in cents / 100
    const maxAllowedPoints = Math.min(verifiedPointsBalance, Math.floor(subtotalCents / 100));
    pointsRedeemed = Math.max(0, Math.min(Math.floor(rawRequestedPoints), maxAllowedPoints));
  }

  const pointsDiscountCents = pointsRedeemed * 100;
  const totalCents = Math.max(0, subtotalCents + shippingCents - pointsDiscountCents);

  const idempotencyKey = randomUUID();
  const checkoutSession = await db.orm.public.CheckoutSessions.create({
    cartId: cart.id,
    userId: user.id,
    subtotalCents: Math.round(subtotalCents),
    discountCents: Math.round(pointsDiscountCents),
    pointsRedeemed,
    pointsDiscountCents,
    shippingCents: Math.round(shippingCents),
    totalCents: Math.round(totalCents),
    status: 'open',
    idempotencyKey,
    requestHash: `cart-${cart.id}-${Date.now()}`
  });

  // CASE 1: 100% of order covered by Urbiko Points ($0.00 to pay via Stripe)
  if (totalCents === 0 && pointsRedeemed > 0) {
    const pool = getPgPool();
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Verify and lock user row
      const userLock = await client.query(
        `SELECT points_balance FROM public.profiles WHERE id = $1 FOR UPDATE`,
        [user.id]
      );
      const currentBal = Number(userLock.rows[0]?.points_balance) || 0;
      if (currentBal < pointsRedeemed) {
        throw new Error("Saldo de puntos insuficiente para completar la compra.");
      }

      const newBal = currentBal - pointsRedeemed;
      await client.query(
        `UPDATE public.profiles SET points_balance = $1, updated_at = now() WHERE id = $2`,
        [newBal, user.id]
      );

      // Create Order
      const order = await db.orm.public.Orders.create({
        id: checkoutSession.id,
        userId: user.id,
        customerEmail: user.email ?? 'anon@urbiko.com',
        subtotalCents: Math.round(subtotalCents),
        shippingCents: 0,
        taxCents: 0,
        discountCents: Math.round(pointsDiscountCents),
        pointsRedeemed,
        pointsDiscountCents,
        totalCents: 0,
        status: 'ready_for_pickup',
        paymentStatus: 'paid',
        fulfillmentStatus: 'unfulfilled',
      });

      // Record in Points Ledger for full traceability
      await client.query(
        `INSERT INTO public.loyalty_points_ledger 
          (user_id, amount, balance_after, transaction_type, order_id, reason, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          user.id,
          -pointsRedeemed,
          newBal,
          'PURCHASE_REDEEM',
          order.id,
          `Compra cubierta al 100% con Puntos Urbiko (Pedido ORD-${String(order.orderNumber)})`,
          JSON.stringify({
            orderId: order.id,
            orderNumber: String(order.orderNumber),
            discountCents: pointsDiscountCents,
            pointsUsed: pointsRedeemed
          })
        ]
      );

      // Record zero-cost internal payment
      await db.orm.public.Payments.create({
        orderId: order.id,
        idempotencyKey: idempotencyKey,
        amountCents: 0,
        provider: 'loyalty_points',
        methodType: 'points',
        status: 'succeeded',
        providerPaymentId: `pts-${idempotencyKey.slice(0, 8)}`,
      });

      // Create Order Items and deduct inventory
      const fullCart = await db.orm.public.Carts.where({ id: cart.id })
        .include('cartItems', q => q.include('variant', v => v.include('product', p => p.include('productImages'))))
        .first();

      if (fullCart && fullCart.cartItems) {
        for (const item of fullCart.cartItems as any[]) {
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

      await db.orm.public.Carts.where({ id: cart.id }).update({ status: 'converted' });
      await db.orm.public.CheckoutSessions.where({ id: checkoutSession.id }).update({ status: 'completed' });

      await client.query("COMMIT");
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Error al procesar compra con puntos:", err);
      throw new Error(err.message || "Error al completar el pedido con puntos");
    } finally {
      client.release();
    }

    redirect(`/checkout/success?session_id=${checkoutSession.id}`);
  }

  // CASE 2: Partial or zero points, remaining amount processed securely via Stripe
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

  const stripeParams: any = {
    line_items: lineItems,
    mode: 'payment',
    client_reference_id: checkoutSession.id,
    success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/cart`,
    customer_email: user.email,
  };

  // If points discount applies, generate a secure dynamic one-time Stripe coupon
  if (pointsDiscountCents > 0) {
    const coupon = await stripe.coupons.create({
      amount_off: pointsDiscountCents,
      currency: 'mxn',
      duration: 'once',
      name: `Descuento Puntos Urbiko (${pointsRedeemed} pts)`,
    });
    stripeParams.discounts = [{ coupon: coupon.id }];
  }

  const session = await stripe.checkout.sessions.create(stripeParams);

  if (!session.url) {
    throw new Error("Error al crear sesión de pago en Stripe");
  }

  redirect(session.url);
}
