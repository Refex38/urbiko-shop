"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Trash2, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { updateCartQuantity, removeFromCart } from "@/app/actions/cart";
import { createCheckoutSession } from "@/app/actions/checkout";

type CartItemWithProduct = {
  id: string;
  quantity: number;
  available: number;
  product: {
    id: string;
    name: string;
    price: number;
    imageUrl: string;
    category: { name: string };
  };
};

export default function CartClient({ initialItems, error }: { initialItems: CartItemWithProduct[], error?: string }) {
  const [items, setItems] = useState(initialItems);
  const [isPending, startTransition] = useTransition();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleUpdateQuantity = (cartItemId: string, quantity: number) => {
    // Optimistic update
    const previousItems = [...items];
    setItems(items.map(item => item.id === cartItemId ? { ...item, quantity } : item));
    
    startTransition(() => {
      updateCartQuantity(cartItemId, quantity).then((res) => {
        if (res && 'error' in res) {
          showToast(res.error);
          setItems(previousItems); // revert optimism
        }
      });
    });
  };

  const handleRemove = (cartItemId: string) => {
    // Optimistic update
    setItems(items.filter(item => item.id !== cartItemId));
    startTransition(() => {
      removeFromCart(cartItemId);
    });
  };

  const subtotal = items.reduce((acc, item) => {
    // Solo cobrar si está disponible
    if (item.available === 0) return acc;
    return acc + item.product.price * item.quantity;
  }, 0);
  const tax = 0; // Impuestos ya incluidos en el precio base
  const total = subtotal + tax;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
      <motion.h1 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-3xl font-extrabold text-white tracking-tight mb-10 flex items-center font-heading"
      >
        <ShoppingBag className="w-8 h-8 mr-3 text-[#44c2cf]" />
        Tu Carrito
      </motion.h1>

      {error === 'unverified' && (
        <div className="mb-8 bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-lg flex items-center">
          <svg className="w-5 h-5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <span>
            <strong>Acción denegada:</strong> Debes verificar tu correo electrónico para poder finalizar compras. Revisa tu bandeja de entrada o intenta registrarte de nuevo si hubo un error.
          </span>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-12 lg:gap-x-12 lg:items-start">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-7"
        >
          {items.length === 0 ? (
            <div className="text-center py-12 bg-[#0a0a0a] rounded-3xl border border-[#1a1a1a]">
              <p className="text-gray-400 mb-4">Tu carrito está vacío.</p>
              <Link href="/catalog" className="text-[#44c2cf] hover:text-[#5ce1ee] transition-colors">
                Ir al Catálogo
              </Link>
            </div>
          ) : (
            <ul role="list" className="border-t border-b border-[#222] divide-y divide-[#222]">
              {items.map((item, index) => {
                const isOutOfStock = item.available === 0;
                // Si la cantidad que tiene en carrito es mayor a la disponible, mostramos un error visual
                const hasWarning = item.quantity > item.available && !isOutOfStock;
                
                // Opciones del select limitadas a la cantidad disponible (máximo 10 por usabilidad)
                const maxOptions = Math.min(10, Math.max(1, item.available));
                const options = Array.from({ length: maxOptions }, (_, i) => i + 1);

                return (
                  <motion.li 
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + (index * 0.1) }}
                    className={`flex py-6 sm:py-10 ${isOutOfStock ? 'opacity-50 grayscale' : ''}`}
                  >
                    <div className="flex-shrink-0">
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        className="w-24 h-24 rounded-2xl object-cover object-center sm:w-32 sm:h-32 bg-[#0a0a0a] p-2 border border-[#1a1a1a] opacity-90 mix-blend-lighten"
                      />
                    </div>

                    <div className="ml-4 flex-1 flex flex-col justify-between sm:ml-6">
                      <div className="relative pr-9 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:pr-0">
                        <div>
                          <div className="flex justify-between">
                            <h3 className="text-lg">
                              <Link href={`/products/${item.product.id}`} className="font-semibold text-white hover:text-[#44c2cf] transition-colors">
                                {item.product.name}
                              </Link>
                            </h3>
                          </div>
                          <p className="mt-1 text-sm text-[#44c2cf] bg-[#44c2cf]/10 px-2 py-0.5 rounded-sm inline-block border border-[#44c2cf]/20">{item.product.category.name}</p>
                          <p className="mt-2 text-sm font-medium text-gray-200">${item.product.price.toFixed(2)}</p>
                          
                          {isOutOfStock && (
                            <p className="mt-2 text-sm text-red-500 font-bold">¡Agotado! Por favor elimínalo.</p>
                          )}
                          {hasWarning && (
                            <p className="mt-2 text-xs text-yellow-500">Solo quedan {item.available} unidades.</p>
                          )}
                        </div>

                        <div className="mt-4 sm:mt-0 sm:pr-9">
                          {!isOutOfStock ? (
                            <select
                              className={`max-w-full rounded-md border bg-[#0a0a0a] text-white py-1.5 text-base leading-5 font-medium shadow-sm focus:outline-none focus:ring-1 focus:ring-[#44c2cf] focus:border-[#44c2cf] sm:text-sm ${hasWarning ? 'border-yellow-500' : 'border-[#222]'}`}
                              value={Math.min(item.quantity, item.available)}
                              onChange={(e) => handleUpdateQuantity(item.id, Number(e.target.value))}
                              disabled={isPending}
                            >
                              {options.map((num) => (
                                <option key={num} value={num}>
                                  {num}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="text-red-500 text-sm font-bold bg-red-950/30 px-3 py-1 rounded inline-block border border-red-900/50">0</div>
                          )}

                        <div className="absolute top-0 right-0">
                          <button 
                            type="button" 
                            onClick={() => handleRemove(item.id)}
                            disabled={isPending}
                            className="-m-2 p-2 inline-flex text-gray-500 hover:text-red-500 transition-colors disabled:opacity-50"
                          >
                            <span className="sr-only">Eliminar</span>
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.li>
              );
            })}
            </ul>
          )}
        </motion.div>

        {/* Resumen de orden */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-16 bg-[#0a0a0a] rounded-3xl px-4 py-6 sm:p-6 lg:p-8 lg:mt-0 lg:col-span-5 border border-[#1a1a1a] shadow-[0_0_15px_rgba(68,194,207,0.1)] relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#44c2cf]/5 to-transparent pointer-events-none" />
          
          <h2 className="text-lg font-medium text-white relative z-10">Resumen de tu pedido</h2>
          
          <dl className="mt-6 space-y-4 text-sm text-gray-400 relative z-10">
            <div className="flex items-center justify-between">
              <dt>Subtotal</dt>
              <dd className="font-medium text-white">${subtotal.toFixed(2)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-[#222] pt-4">
              <dt className="flex items-center">Impuestos (IVA Incluido)</dt>
              <dd className="font-medium text-white">$0.00</dd>
            </div>
            <div className="flex items-center justify-between border-t border-[#222] pt-4">
              <dt className="text-base font-bold text-white">Total de la orden</dt>
              <dd className="text-base font-bold text-[#44c2cf]">${total.toFixed(2)}</dd>
            </div>
          </dl>

          <div className="mt-8 relative z-10">
            <form action={createCheckoutSession}>
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={items.length === 0}
                className="w-full bg-[#44c2cf] border border-transparent rounded-sm shadow-[0_0_15px_rgba(68,194,207,0.3)] py-4 px-4 text-base font-bold text-black hover:bg-[#5ce1ee] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-[#44c2cf] transition-all uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Proceder al Pago
              </motion.button>
            </form>
          </div>
        </motion.div>
      </div>

      {/* Error Toast */}
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 50 }}
          className="fixed bottom-8 right-8 bg-[#111] border border-red-500/50 text-white px-6 py-4 rounded-xl shadow-[0_0_15px_rgba(239,68,68,0.2)] z-50 flex items-center"
        >
          <div className="bg-red-500/20 p-2 rounded-full mr-3">
            <ShoppingBag className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <p className="font-bold text-red-500">Stock Insuficiente</p>
            <p className="text-sm text-gray-400">{toastMessage}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
