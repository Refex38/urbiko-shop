"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, Menu, X, User, Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { logout } from "@/app/actions/auth";

export default function Navbar({
  cartCount = 0,
  user,
  isAdmin = false
}: {
  cartCount?: number;
  user?: any;
  isAdmin?: boolean;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const toggleMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMenu = () => setIsMobileMenuOpen(false);

  const navLinks = [
    { href: "/catalog", label: "Catálogo" },
    { href: "/categories", label: "Categorías" },
    { href: "/trade-in", label: "Trade-In" },
    { href: "/passport", label: "Pasaporte Digital" },
    { href: "/about", label: "Nosotros" },
    ...(isAdmin ? [{ href: "/admin", label: "Administración" }] : []),
  ];

  const isLinkActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav className="sticky top-0 z-50 w-full glass-nav shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleMenu}
              className="md:hidden p-1.5 text-gray-300 hover:text-[#44c2cf] focus:outline-none transition-colors"
              aria-label="Abrir menú"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <Link href="/" onClick={closeMenu} className="flex items-center">
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                className="flex items-center"
              >
                <Image
                  src="/logos/SVG/Logo_only_name_sinfondo.svg"
                  alt="Urbiko Logo"
                  width={115}
                  height={38}
                  className="object-contain"
                  priority
                />
              </motion.span>
            </Link>
          </div>

          {/* Center Navigation Links: Unified, Symmetrical & Technical */}
          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative py-1 font-heading text-xs tracking-wider uppercase transition-colors duration-200 ${
                    active
                      ? "text-[#44c2cf] font-semibold"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  <span>{link.label}</span>
                  {active && (
                    <motion.div
                      layoutId="nav-active-indicator"
                      className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#44c2cf] shadow-[0_0_8px_#44c2cf]"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center space-x-5 text-gray-300">
            {user ? (
              <div className="hidden sm:flex items-center space-x-5">
                <Link
                  href="/wishlist"
                  title="Favoritos"
                  className="hover:text-red-400 transition-colors"
                >
                  <Heart className="h-5 w-5" />
                </Link>
                <Link
                  href="/profile"
                  title="Mi Cuenta"
                  className="hover:text-[#44c2cf] transition-colors"
                >
                  <User className="h-5 w-5" />
                </Link>
                <form action={logout}>
                  <button
                    type="submit"
                    className="text-xs font-heading uppercase tracking-wider text-gray-400 hover:text-[#44c2cf] transition-colors"
                  >
                    Salir
                  </button>
                </form>
              </div>
            ) : (
              <Link
                href="/login"
                title="Iniciar Sesión"
                className="hidden sm:flex items-center gap-1.5 text-xs font-heading uppercase tracking-wider text-gray-300 hover:text-[#44c2cf] transition-colors"
              >
                <User className="h-4 w-4" />
                <span>Acceder</span>
              </Link>
            )}

            <Link
              href="/cart"
              onClick={closeMenu}
              className="relative p-1 hover:text-[#44c2cf] transition-colors"
              aria-label="Carrito de compras"
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#44c2cf] text-black text-[10px] font-bold h-4 w-4 rounded-sm flex items-center justify-center font-mono">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-[#262626]"
          >
            <div className="px-4 py-4 space-y-1 flex flex-col">
              {navLinks.map((link) => {
                const active = isLinkActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={closeMenu}
                    className={`block px-3 py-2.5 font-heading text-xs tracking-wider uppercase rounded-sm transition-colors ${
                      active
                        ? "bg-[#141414] text-[#44c2cf] font-semibold border-l-2 border-[#44c2cf]"
                        : "text-gray-300 hover:text-white hover:bg-[#121212]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <div className="border-t border-[#222] my-2 pt-2"></div>

              {user ? (
                <>
                  <Link
                    href="/wishlist"
                    onClick={closeMenu}
                    className="block px-3 py-2 text-xs font-heading uppercase tracking-wider text-gray-300 hover:text-red-400 rounded-sm transition-colors"
                  >
                    Mis Favoritos
                  </Link>
                  <Link
                    href="/profile"
                    onClick={closeMenu}
                    className="block px-3 py-2 text-xs font-heading uppercase tracking-wider text-gray-300 hover:text-[#44c2cf] rounded-sm transition-colors"
                  >
                    Mi Perfil / Mis Compras
                  </Link>
                  <form action={logout}>
                    <button
                      type="submit"
                      onClick={closeMenu}
                      className="w-full text-left block px-3 py-2 text-xs font-heading uppercase tracking-wider text-red-400 hover:text-red-300 rounded-sm transition-colors"
                    >
                      Cerrar Sesión
                    </button>
                  </form>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="block px-3 py-2 text-xs font-heading uppercase tracking-wider text-[#44c2cf] font-bold rounded-sm hover:bg-[#121212] transition-colors"
                >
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
