"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingCart, Menu, X, User, Heart, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { logout } from "@/app/actions/auth";

export default function Navbar({ cartCount = 0, user, isAdmin = false }: { cartCount?: number, user?: any, isAdmin?: boolean }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <nav className="sticky top-0 z-50 w-full glass-nav shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2">
            <button onClick={toggleMenu} className="md:hidden p-1 text-white hover:text-[#44c2cf] focus:outline-none">
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <Link href="/" onClick={closeMenu}>
              <motion.span
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
                className="flex items-center"
              >
                <Image
                  src="/logos/SVG/Logo_only_name_sinfondo.svg"
                  alt="Urbiko Logo"
                  width={120}
                  height={40}
                  className="object-contain"
                />
              </motion.span>
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            <Link href="/catalog" className="text-gray-200 hover:text-[#44c2cf] font-medium transition-colors">
              Catálogo
            </Link>
            <Link href="/categories" className="text-gray-200 hover:text-[#44c2cf] font-medium transition-colors">
              Categorías
            </Link>
            <Link href="/passport" className="text-[#44c2cf] hover:text-cyan-300 font-semibold transition-colors flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Pasaporte Digital</span>
            </Link>
            <Link href="/about" className="text-gray-200 hover:text-[#44c2cf] font-medium transition-colors">
              Nosotros
            </Link>
            {isAdmin && (
              <Link href="/admin" className="text-gray-200 hover:text-[#44c2cf] font-medium transition-colors">
                Administración
              </Link>
            )}
          </div>

          <div className="flex items-center space-x-4 text-white">
            {user ? (
              <div className="hidden sm:flex items-center space-x-4">
                <Link href="/wishlist">
                  <Heart className="h-5 w-5 cursor-pointer hover:text-red-500 transition-colors" />
                </Link>
                <Link href="/profile">
                  <User className="h-5 w-5 cursor-pointer hover:text-[#44c2cf] transition-colors" />
                </Link>
                <form action={logout}>
                  <button type="submit" className="text-sm font-medium hover:text-[#44c2cf] transition-colors">
                    Salir
                  </button>
                </form>
              </div>
            ) : (
              <Link href="/login" className="hidden sm:block">
                <User className="h-5 w-5 cursor-pointer hover:text-[#44c2cf] transition-colors" />
              </Link>
            )}
            <Link href="/cart" onClick={closeMenu}>
              <div className="relative">
                <ShoppingCart className="h-5 w-5 cursor-pointer hover:text-[#44c2cf] transition-colors" />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#44c2cf] text-black text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </div>
            </Link>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden bg-[#0a0a0a] border-t border-[#1a1a1a]"
          >
            <div className="px-4 pt-2 pb-6 space-y-2 flex flex-col">
              <Link href="/catalog" onClick={closeMenu} className="block px-3 py-3 text-white hover:text-[#44c2cf] hover:bg-[#111] rounded-md text-base font-medium transition-colors">
                Catálogo
              </Link>
              <Link href="/categories" onClick={closeMenu} className="block px-3 py-3 text-white hover:text-[#44c2cf] hover:bg-[#111] rounded-md text-base font-medium transition-colors">
                Categorías
              </Link>
              <Link href="/passport" onClick={closeMenu} className="block px-3 py-3 text-[#44c2cf] hover:bg-[#111] rounded-md text-base font-medium transition-colors flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#44c2cf]" />
                <span>Pasaporte Digital NFC</span>
              </Link>
              <Link href="/about" onClick={closeMenu} className="block px-3 py-3 text-white hover:text-[#44c2cf] hover:bg-[#111] rounded-md text-base font-medium transition-colors">
                Nosotros
              </Link>

              <div className="border-t border-[#222] my-2 pt-2"></div>

              {user ? (
                <>
                  <Link href="/wishlist" onClick={closeMenu} className="block px-3 py-3 text-white hover:text-red-500 hover:bg-[#111] rounded-md text-base font-medium transition-colors">
                    Mis Favoritos
                  </Link>
                  <Link href="/profile" onClick={closeMenu} className="block px-3 py-3 text-white hover:text-[#44c2cf] hover:bg-[#111] rounded-md text-base font-medium transition-colors">
                    Mi Perfil / Mis Compras
                  </Link>
                  {isAdmin && (
                    <Link href="/admin" onClick={closeMenu} className="block px-3 py-3 text-[#44c2cf] font-bold hover:bg-[#111] rounded-md text-base transition-colors">
                      Panel de Administración
                    </Link>
                  )}
                  <form action={logout}>
                    <button type="submit" onClick={closeMenu} className="w-full text-left block px-3 py-3 text-white hover:text-[#44c2cf] hover:bg-[#111] rounded-md text-base font-medium transition-colors">
                      Cerrar Sesión
                    </button>
                  </form>
                </>
              ) : (
                <Link href="/login" onClick={closeMenu} className="block px-3 py-3 text-[#44c2cf] font-bold hover:bg-[#111] rounded-md text-base transition-colors">
                  Iniciar Sesión / Registrarse
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
