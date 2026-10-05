"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";

export async function toggleWishlist(productId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'No_Session', message: 'Inicia sesión para guardar favoritos.' };
  }

  try {
    // Check if it already exists
    const existing = await db.orm.public.WishlistItems.where({
      userId: user.id,
      productId: productId
    }).first();

    if (existing) {
      // Remove
      await db.orm.public.WishlistItems.where({ userId: user.id, productId: productId }).delete();
    } else {
      // Add
      await db.orm.public.WishlistItems.create({
        userId: user.id,
        productId: productId
      });
    }

    revalidatePath("/catalog");
    revalidatePath("/wishlist");
    revalidatePath("/");
    
    return { success: true, isWished: !existing };
  } catch (error: any) {
    console.error("Error toggling wishlist:", error);
    return { error: 'Error', message: error.message };
  }
}
