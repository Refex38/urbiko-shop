import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { db } from "@/src/prisma/db";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Urbiko",
  description: "Plataforma B2C de calzado urbano con integración RFID.",
};

import { createClient } from '@/utils/supabase/server';

async function getCartCount(userId: string) {
  try {
    const cart = await db.orm.public.Carts.where({ userId, status: 'active' }).include('cartItems').first();
    if (!cart || !cart.cartItems) return 0;

    return cart.cartItems.reduce((acc: number, item: any) => acc + item.quantity, 0);
  } catch (e) {
    return 0;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let cartCount = 0;
  let isAdmin = false;

  if (user) {
    cartCount = await getCartCount(user.id);
    try {
      const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
      if (profile && profile.role === 'admin') {
        isAdmin = true;
      }
    } catch (e) {
      console.error("Error fetching profile role:", e);
    }
  }

  return (
    <html lang="es">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} antialiased bg-black text-white`}
      >
        <Navbar cartCount={cartCount} user={user} isAdmin={isAdmin} />
        <main className="min-h-screen">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
