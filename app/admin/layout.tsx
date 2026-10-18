import Link from "next/link";
import { LayoutDashboard, Package, ShoppingCart, Tag, LogOut, Store, Coins } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (profile?.role !== 'admin') {
    redirect('/catalog');
  }

  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col md:flex-row pb-20 md:pb-0">
      <aside className="hidden md:flex w-64 bg-[#0a0a0a] border-r border-[#262626] flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-[#262626]">
          <h1 className="text-xl font-bold font-heading tracking-wider uppercase text-white">
            URBIKO <span className="text-[#44c2cf] font-mono text-[10px] ml-1.5 px-1.5 py-0.5 rounded-sm bg-[#44c2cf]/10 border border-[#44c2cf]/20 font-bold">ADMIN</span>
          </h1>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto font-mono text-xs uppercase tracking-wider">
          <Link href="/admin" className="flex items-center px-3.5 py-2.5 text-gray-400 hover:text-white hover:bg-[#141414] rounded-sm transition-colors border border-transparent hover:border-[#262626]">
            <LayoutDashboard className="w-4 h-4 mr-3 text-[#44c2cf]" />
            Dashboard
          </Link>
          <Link href="/admin/orders" className="flex items-center px-3.5 py-2.5 text-gray-400 hover:text-white hover:bg-[#141414] rounded-sm transition-colors border border-transparent hover:border-[#262626]">
            <ShoppingCart className="w-4 h-4 mr-3 text-[#44c2cf]" />
            Pedidos
          </Link>
          <Link href="/admin/inventory" className="flex items-center px-3.5 py-2.5 text-gray-400 hover:text-white hover:bg-[#141414] rounded-sm transition-colors border border-transparent hover:border-[#262626]">
            <Package className="w-4 h-4 mr-3 text-[#44c2cf]" />
            Inventario
          </Link>
          <Link href="/admin/rfid" className="flex items-center px-3.5 py-2.5 text-gray-400 hover:text-white hover:bg-[#141414] rounded-sm transition-colors border border-transparent hover:border-[#262626]">
            <Tag className="w-4 h-4 mr-3 text-[#44c2cf]" />
            Control RFID
          </Link>
          <Link href="/admin/catalog" className="flex items-center px-3.5 py-2.5 text-gray-400 hover:text-white hover:bg-[#141414] rounded-sm transition-colors border border-transparent hover:border-[#262626]">
            <Store className="w-4 h-4 mr-3 text-[#44c2cf]" />
            Catálogo
          </Link>
          <Link href="/admin/points" className="flex items-center px-3.5 py-2.5 text-gray-400 hover:text-white hover:bg-[#141414] rounded-sm transition-colors border border-transparent hover:border-[#262626]">
            <Coins className="w-4 h-4 mr-3 text-[#44c2cf]" />
            Puntos Urbiko
          </Link>
          <Link href="/admin/users" className="flex items-center px-3.5 py-2.5 text-gray-400 hover:text-white hover:bg-[#141414] rounded-sm transition-colors border border-transparent hover:border-[#262626]">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-3 text-[#44c2cf]"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
            Usuarios
          </Link>
        </nav>

        <div className="p-3 border-t border-[#262626]">
          <Link href="/" className="flex items-center px-3.5 py-2 text-red-400 hover:text-red-300 hover:bg-red-950/20 rounded-sm transition-colors font-mono text-xs uppercase tracking-wider border border-transparent hover:border-red-900/30">
            <LogOut className="w-4 h-4 mr-3" />
            Salir a Tienda
          </Link>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto w-full">
        {children}
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0a0a0a]/95 backdrop-blur-md border-t border-[#262626] flex items-center h-16 px-2 z-50 overflow-x-auto gap-1 hide-scrollbar">
        <Link href="/admin" className="flex flex-col items-center justify-center min-w-[60px] h-full text-gray-400 hover:text-[#44c2cf] transition-colors">
          <LayoutDashboard className="w-4 h-4 mb-1" />
          <span className="text-[10px] font-mono uppercase tracking-wider">Inicio</span>
        </Link>
        <Link href="/admin/orders" className="flex flex-col items-center justify-center min-w-[60px] h-full text-gray-400 hover:text-[#44c2cf] transition-colors">
          <ShoppingCart className="w-4 h-4 mb-1" />
          <span className="text-[10px] font-mono uppercase tracking-wider">Pedidos</span>
        </Link>
        <Link href="/admin/inventory" className="flex flex-col items-center justify-center min-w-[60px] h-full text-gray-400 hover:text-[#44c2cf] transition-colors">
          <Package className="w-4 h-4 mb-1" />
          <span className="text-[10px] font-mono uppercase tracking-wider">Stock</span>
        </Link>
        <Link href="/admin/rfid" className="flex flex-col items-center justify-center min-w-[60px] h-full text-gray-400 hover:text-[#44c2cf] transition-colors">
          <Tag className="w-4 h-4 mb-1" />
          <span className="text-[10px] font-mono uppercase tracking-wider">RFID</span>
        </Link>
        <Link href="/admin/catalog" className="flex flex-col items-center justify-center min-w-[60px] h-full text-gray-400 hover:text-[#44c2cf] transition-colors">
          <Store className="w-4 h-4 mb-1" />
          <span className="text-[10px] font-mono uppercase tracking-wider">Catálogo</span>
        </Link>
        <Link href="/admin/points" className="flex flex-col items-center justify-center min-w-[60px] h-full text-gray-400 hover:text-[#44c2cf] transition-colors">
          <Coins className="w-4 h-4 mb-1" />
          <span className="text-[10px] font-mono uppercase tracking-wider">Puntos</span>
        </Link>
        <Link href="/admin/users" className="flex flex-col items-center justify-center min-w-[60px] h-full text-gray-400 hover:text-[#44c2cf] transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mb-1"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
          <span className="text-[10px] font-mono uppercase tracking-wider">Usuarios</span>
        </Link>
        <Link href="/" className="flex flex-col items-center justify-center min-w-[60px] h-full text-red-400 hover:text-red-300 ml-auto transition-colors">
          <LogOut className="w-4 h-4 mb-1" />
          <span className="text-[10px] font-mono uppercase tracking-wider">Salir</span>
        </Link>
      </nav>
    </div>
  );
}
