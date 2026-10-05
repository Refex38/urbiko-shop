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

  // Verificar que el correo esté confirmado
  if (!user.email_confirmed_at) {
    throw new Error("Debes confirmar tu correo electrónico antes de realizar una compra.");
  }

  // 1. Obtener carrito activo y sus items
  const cart = await db.orm.public.Carts
    .where({ userId: user.id, status: 'active' })
    .include('cartItems', q => q.include('variant', v => v.include('product')))
    .first();

  if (!cart || !cart.cartItems || cart.cartItems.length === 0) {
    throw new Error("El carrito está vacío");
  }

  // 2. Calcular subtotales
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

  // Envío fijo mock (ejemplo) - Cambiado a $0 por Click & Collect
  const shippingCents = 0;
  const totalCents = subtotalCents + shippingCents;

  // 3. Crear Checkout Session en nuestra base de datos (para tracking de estado y idempotencia)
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

  // 4. Crear Stripe Checkout Session
  const session = await stripe.checkout.sessions.create({
    line_items: lineItems,
    mode: 'payment',
    client_reference_id: checkoutSession.id, // Enlazamos Stripe con nuestra tabla CheckoutSessions
    success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/cart`,
    customer_email: user.email,
  });

  if (!session.url) {
    throw new Error("Error al crear sesión de pago en Stripe");
  }

  // Guardar el id de sesión de stripe en la DB opcionalmente
  // redirigir
  redirect(session.url);
}
