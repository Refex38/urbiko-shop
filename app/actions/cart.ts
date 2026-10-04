"use server";

import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

async function getCart() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }
  
  let cart = await db.orm.public.Carts.where({ userId: user.id, status: 'active' }).first();
  if (!cart) {
    cart = await db.orm.public.Carts.create({ userId: user.id, status: 'active' });
  }
  return cart;
}

async function getAvailableStock(variantId: string) {
  const levels = await db.orm.public.InventoryLevels.where({ variantId }).all();
  const totalOnHand = levels.reduce((acc, curr) => acc + curr.onHand, 0);
  const totalReserved = levels.reduce((acc, curr) => acc + curr.reserved, 0);
  return Math.max(0, totalOnHand - totalReserved);
}

export async function addToCart(variantId: string, quantity: number = 1) {
  const cart = await getCart();
  
  const variant = await db.orm.public.ProductVariants.where({ id: variantId }).first();
  if (!variant) return { error: "Variante no encontrada" };

  const available = await getAvailableStock(variantId);

  const existingItem = await db.orm.public.CartItems.where({
    cartId: cart.id,
    variantId: variant.id
  }).first();

  const newTotalQuantity = existingItem ? existingItem.quantity + quantity : quantity;

  if (newTotalQuantity > available) {
    return { error: `Solo quedan ${available} unidades disponibles de esta talla.` };
  }

  if (existingItem) {
    await db.orm.public.CartItems.where({ id: existingItem.id }).update({
      quantity: newTotalQuantity
    });
  } else {
    // Obtenemos el precio base del producto para el snapshot del precio unitario
    const product = await db.orm.public.Products.where({ id: variant.productId }).first();
    await db.orm.public.CartItems.create({
      cartId: cart.id,
      variantId: variant.id,
      quantity,
      unitPriceCents: variant.priceCents ?? product?.basePriceCents ?? 0
    });
  }
  
  revalidatePath("/cart");
  revalidatePath("/products/[id]", "page");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function removeFromCart(cartItemId: string) {
  await db.orm.public.CartItems.where({ id: cartItemId }).delete();
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateCartQuantity(cartItemId: string, quantity: number) {
  if (quantity <= 0) {
    return await removeFromCart(cartItemId);
  }
  
  const cartItem = await db.orm.public.CartItems.where({ id: cartItemId }).first();
  if (!cartItem) return { error: "Item no encontrado" };

  const available = await getAvailableStock(cartItem.variantId);
  
  if (quantity > available) {
    return { error: `Solo quedan ${available} unidades disponibles de esta talla.` };
  }

  await db.orm.public.CartItems.where({ id: cartItemId }).update({ quantity });
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { success: true };
}

