"use server";

import { db } from "@/src/prisma/db";
import { stripe } from "@/utils/stripe";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { randomUUID } from "crypto";

export async function createCheckoutSession() {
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
  const totalCents = subtotalCents + shippingCents;

  const idempotencyKey = randomUUID();
  const checkoutSession = await db.orm.public.CheckoutSessions.create({
    cartId: cart.id,
    userId: user.id,
    subtotalCents: Math.round(subtotalCents),
    shippingCents: Math.round(shippingCents),
    totalCents: Math.round(totalCents),
    status: 'open',
    idempotencyKey,
    requestHash: `cart-${cart.id}-${Date.now()}`
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

  const session = await stripe.checkout.sessions.create({
    line_items: lineItems,
    mode: 'payment',
    client_reference_id: checkoutSession.id,
    success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/cart`,
    customer_email: user.email,
  });

  if (!session.url) {
    throw new Error("Error al crear sesión de pago en Stripe");
  }

  redirect(session.url);
}
