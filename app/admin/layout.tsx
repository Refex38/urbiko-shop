import Link from "next/link";
import { LayoutDashboard, Package, ShoppingCart, Tag, LogOut, Store } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Verificar si el usuario es administrador
  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (profile?.role !== 'admin') {
    redirect('/catalog');
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col md:flex-row pb-16 md:pb-0">
      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex w-64 bg-[#0a0a0a] border-r border-[#1a1a1a] flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-[#1a1a1a]">
          <h1 className="text-2xl font-bold font-heading tracking-wider">
            URBIKO <span className="text-[#44c2cf]">ADMIN</span>
          </h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <Link href="/admin" className="flex items-center px-4 py-3 text-gray-400 hover:text-white hover:bg-[#111] rounded-lg transition-colors">
            <LayoutDashboard className="w-5 h-5 mr-3" />
            Dashboard
          </Link>
          <Link href="/admin/orders" className="flex items-center px-4 py-3 text-gray-400 hover:text-white hover:bg-[#111] rounded-lg transition-colors">
            <ShoppingCart className="w-5 h-5 mr-3" />
            Pedidos
          </Link>
          <Link href="/admin/inventory" className="flex items-center px-4 py-3 text-gray-400 hover:text-white hover:bg-[#111] rounded-lg transition-colors">
            <Package className="w-5 h-5 mr-3" />
            Inventario
          </Link>
          <Link href="/admin/rfid" className="flex items-center px-4 py-3 text-gray-400 hover:text-white hover:bg-[#111] rounded-lg transition-colors">
            <Tag className="w-5 h-5 mr-3" />
            Control RFID
          </Link>
          <Link href="/admin/catalog" className="flex items-center px-4 py-3 text-gray-400 hover:text-white hover:bg-[#111] rounded-lg transition-colors">
            <Store className="w-5 h-5 mr-3" />
            Catálogo
          </Link>
          <Link href="/admin/users" className="flex items-center px-4 py-3 text-gray-400 hover:text-white hover:bg-[#111] rounded-lg transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-3"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Usuarios
          </Link>
        </nav>

        <div className="p-4 border-t border-[#1a1a1a]">
          <Link href="/" className="flex items-center px-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-950/30 rounded-lg transition-colors">
            <LogOut className="w-5 h-5 mr-3" />
            Salir
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto w-full">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0a0a0a] border-t border-[#222] flex items-center h-16 px-2 z-50 overflow-x-auto gap-2 hide-scrollbar">
        <Link href="/admin" className="flex flex-col items-center justify-center min-w-[64px] h-full text-gray-400 hover:text-[#44c2cf]">
          <LayoutDashboard className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Inicio</span>
        </Link>
        <Link href="/admin/orders" className="flex flex-col items-center justify-center min-w-[64px] h-full text-gray-400 hover:text-[#44c2cf]">
          <ShoppingCart className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Pedidos</span>
        </Link>
        <Link href="/admin/inventory" className="flex flex-col items-center justify-center min-w-[64px] h-full text-gray-400 hover:text-[#44c2cf]">
          <Package className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Stock</span>
        </Link>
        <Link href="/admin/rfid" className="flex flex-col items-center justify-center min-w-[64px] h-full text-gray-400 hover:text-[#44c2cf]">
          <Tag className="w-5 h-5 mb-1" />
          <span className="text-[10px]">RFID</span>
        </Link>
        <Link href="/admin/catalog" className="flex flex-col items-center justify-center min-w-[64px] h-full text-gray-400 hover:text-[#44c2cf]">
          <Store className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Catálogo</span>
        </Link>
        <Link href="/admin/users" className="flex flex-col items-center justify-center min-w-[64px] h-full text-gray-400 hover:text-[#44c2cf]">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mb-1"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          <span className="text-[10px]">Usuarios</span>
        </Link>
        <Link href="/" className="flex flex-col items-center justify-center min-w-[64px] h-full text-red-400 hover:text-red-300 ml-auto">
          <LogOut className="w-5 h-5 mb-1" />
          <span className="text-[10px]">Salir</span>
        </Link>
      </nav>
    </div>
  );
}
