"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Filter, X, Check } from "lucide-react";

export default function CatalogFilterClient({ 
  categories, 
  brands 
}: { 
  categories: any[]; 
  brands: any[]; 
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const currentCategory = searchParams.get('category');
  const currentBrand = searchParams.get('brand');

  const [isOpen, setIsOpen] = useState(false);

  const applyFilter = (type: 'category' | 'brand', slug: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (slug) {
      if (params.get(type) === slug) {
        params.delete(type); // toggle off
      } else {
        params.set(type, slug);
      }
    } else {
      params.delete(type);
    }
    
    router.push(`/catalog?${params.toString()}`);
  };

  const activeFiltersCount = (currentCategory ? 1 : 0) + (currentBrand ? 1 : 0);

  return (
    <div className="mb-8">
      {/* Mobile Filter Button */}
      <div className="flex justify-between items-center lg:hidden">
        <button 
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 bg-[#111] text-white border border-[#222] px-4 py-2 rounded-lg font-medium hover:border-[#44c2cf] hover:text-[#44c2cf] transition-colors shadow-lg"
        >
          <Filter className="w-5 h-5" />
          <span>Filtros {activeFiltersCount > 0 && `(${activeFiltersCount})`}</span>
        </button>
      </div>

      {/* Desktop Filters (Sidebar Style) */}
      <div className="hidden lg:block w-64 flex-shrink-0">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 shadow-xl sticky top-24">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center font-heading">
            <Filter className="w-5 h-5 mr-2 text-[#44c2cf]" />
            Filtros
          </h2>

          <div className="space-y-8">
            {/* Categories */}
            <div>
              <h3 className="text-white font-bold mb-4 flex items-center text-sm uppercase tracking-wider">
                <span className="w-1.5 h-1.5 bg-[#44c2cf] rounded-full mr-2" />
                Categorías
              </h3>
              <div className="flex flex-col space-y-2">
                {categories.map((c) => {
                  const isActive = currentCategory === c.slug;
                  return (
                    <button
                      key={c.id}
                      onClick={() => applyFilter('category', c.slug)}
                      className={`text-left text-sm transition-colors py-1 ${
                        isActive 
                          ? 'text-[#44c2cf] font-bold' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brands */}
            <div>
              <h3 className="text-white font-bold mb-4 flex items-center text-sm uppercase tracking-wider">
                <span className="w-1.5 h-1.5 bg-purple-500 rounded-full mr-2" />
                Marcas
              </h3>
              <div className="flex flex-col space-y-2">
                {brands.map((b) => {
                  const isActive = currentBrand === b.slug;
                  return (
                    <button
                      key={b.id}
                      onClick={() => applyFilter('brand', b.slug)}
                      className={`text-left text-sm transition-colors py-1 ${
                        isActive 
                          ? 'text-purple-400 font-bold' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {b.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          
          {activeFiltersCount > 0 && (
            <div className="mt-8 pt-4 border-t border-[#222]">
              <button 
                onClick={() => router.push('/catalog')}
                className="text-sm text-gray-500 hover:text-red-500 transition-colors underline underline-offset-4 w-full text-left"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.div 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              className="fixed inset-y-0 left-0 w-4/5 max-w-sm bg-[#0a0a0a] border-r border-[#222] z-50 flex flex-col lg:hidden overflow-hidden"
            >
              <div className="flex items-center justify-between p-4 border-b border-[#222] bg-[#111]">
                <h2 className="text-xl font-bold text-white flex items-center font-heading">
                  <Filter className="w-5 h-5 mr-2 text-[#44c2cf]" />
                  Filtros
                </h2>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-[#222] rounded-full transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Categories */}
                <div>
                  <h3 className="text-white font-bold mb-4 flex items-center text-lg">
                    <span className="w-2 h-2 bg-[#44c2cf] rounded-full mr-2" />
                    Categorías
                  </h3>
                  <div className="space-y-2">
                    {categories.map((c) => {
                      const isActive = currentCategory === c.slug;
                      return (
                        <button
                          key={c.id}
                          onClick={() => applyFilter('category', c.slug)}
                          className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all ${
                            isActive 
                              ? 'bg-[#44c2cf]/10 border border-[#44c2cf]/50 text-[#44c2cf] font-bold' 
                              : 'bg-[#111] border border-[#222] text-gray-400 hover:border-[#44c2cf]/30 hover:text-gray-200'
                          }`}
                        >
                          <span>{c.name}</span>
                          {isActive && <Check className="w-5 h-5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Brands */}
                <div>
                  <h3 className="text-white font-bold mb-4 flex items-center text-lg">
                    <span className="w-2 h-2 bg-purple-500 rounded-full mr-2" />
                    Marcas
                  </h3>
                  <div className="space-y-2">
                    {brands.map((b) => {
                      const isActive = currentBrand === b.slug;
                      return (
                        <button
                          key={b.id}
                          onClick={() => applyFilter('brand', b.slug)}
                          className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all ${
                            isActive 
                              ? 'bg-purple-500/10 border border-purple-500/50 text-purple-400 font-bold' 
                              : 'bg-[#111] border border-[#222] text-gray-400 hover:border-purple-500/30 hover:text-gray-200'
                          }`}
                        >
                          <span>{b.name}</span>
                          {isActive && <Check className="w-5 h-5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Mobile Footer */}
              <div className="p-4 border-t border-[#222] bg-[#111] space-y-3">
                <button 
                  onClick={() => setIsOpen(false)}
                  className="w-full bg-[#44c2cf] text-black font-bold py-3 px-4 rounded-xl shadow-[0_0_15px_rgba(68,194,207,0.3)] hover:bg-[#5ce1ee] transition-colors"
                >
                  Ver Resultados
                </button>
                {activeFiltersCount > 0 && (
                  <button 
                    onClick={() => {
                      router.push('/catalog');
                      setIsOpen(false);
                    }}
                    className="w-full bg-transparent text-gray-400 font-medium py-3 px-4 rounded-xl border border-[#333] hover:text-white hover:border-red-500 transition-colors"
                  >
                    Limpiar todo
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
