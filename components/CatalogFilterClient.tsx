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
  const currentType = searchParams.get('type');

  const [isOpen, setIsOpen] = useState(false);

  const applyFilter = (type: 'category' | 'brand' | 'type', slug: string | null) => {
    const params = new URLSearchParams(searchParams.toString());

    if (slug) {
      if (params.get(type) === slug) {
        params.delete(type);
      } else {
        params.set(type, slug);
      }
    } else {
      params.delete(type);
    }

    router.push(`/catalog?${params.toString()}`);
  };

  const activeFiltersCount = (currentCategory ? 1 : 0) + (currentBrand ? 1 : 0) + (currentType ? 1 : 0);

  return (
    <div className="mb-8">
      <div className="flex justify-between items-center lg:hidden">
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 bg-[#121212] text-white border border-[#262626] px-4 py-2.5 rounded-sm font-heading uppercase text-xs tracking-wider hover:border-[#44c2cf] hover:text-[#44c2cf] transition-colors"
        >
          <Filter className="w-4 h-4" />
          <span>Filtros {activeFiltersCount > 0 && `(${activeFiltersCount})`}</span>
        </button>
      </div>

      <div className="hidden lg:block w-64 flex-shrink-0">
        <div className="card-urbiko rounded-sm p-6 sticky top-24">
          <h2 className="text-lg font-bold text-white mb-6 flex items-center font-heading uppercase tracking-wider">
            <Filter className="w-4 h-4 mr-2 text-[#44c2cf]" />
            Filtros
          </h2>

          <div className="space-y-8">
            <div>
              <h3 className="text-white font-bold mb-4 flex items-center text-sm uppercase tracking-wider">
                <span className="w-1.5 h-1.5 bg-amber-400 mr-2" />
                Modalidad
              </h3>
              <div className="flex flex-col space-y-2">
                <button
                  onClick={() => applyFilter('type', null)}
                  className={`text-left text-sm transition-colors py-1 ${!currentType ? 'text-[#44c2cf] font-bold' : 'text-gray-400 hover:text-white'}`}
                >
                  Todos los sneakers
                </button>
                <button
                  onClick={() => applyFilter('type', 'new')}
                  className={`text-left text-sm transition-colors py-1 ${currentType === 'new' ? 'text-[#44c2cf] font-bold' : 'text-gray-400 hover:text-white'}`}
                >
                  Nuevos Sellados
                </button>
                <button
                  onClick={() => applyFilter('type', 'tradein')}
                  className={`text-left text-sm transition-colors py-1 flex items-center justify-between ${currentType === 'tradein' ? 'text-amber-400 font-bold' : 'text-gray-400 hover:text-white'}`}
                >
                  <span>Trade-In Certificado</span>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-white font-bold mb-4 flex items-center text-sm uppercase tracking-wider">
                <span className="w-1.5 h-1.5 bg-[#44c2cf] mr-2" />
                Categorías
              </h3>
              <div className="flex flex-col space-y-2">
                {categories.map((c) => {
                  const isActive = currentCategory === c.slug;
                  return (
                    <button
                      key={c.id}
                      onClick={() => applyFilter('category', c.slug)}
                      className={`text-left text-sm transition-colors py-1 ${isActive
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

            <div>
              <h3 className="text-white font-bold mb-4 flex items-center text-sm uppercase tracking-wider">
                <span className="w-1.5 h-1.5 bg-purple-500 mr-2" />
                Marcas
              </h3>
              <div className="flex flex-col space-y-2">
                {brands.map((b) => {
                  const isActive = currentBrand === b.slug;
                  return (
                    <button
                      key={b.id}
                      onClick={() => applyFilter('brand', b.slug)}
                      className={`text-left text-sm transition-colors py-1 ${isActive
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
              <div className="flex items-center justify-between p-4 border-b border-[#262626] bg-[#0a0a0a]">
                <h2 className="text-lg font-bold text-white flex items-center font-heading uppercase tracking-wider">
                  <Filter className="w-4 h-4 mr-2 text-[#44c2cf]" />
                  Filtros
                </h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-white rounded-sm transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                <div>
                  <h3 className="text-white font-bold mb-4 flex items-center text-sm font-heading uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 bg-amber-400 mr-2" />
                    Modalidad
                  </h3>
                  <div className="space-y-2">
                    <button
                      onClick={() => applyFilter('type', null)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-sm text-left transition-all text-xs font-mono uppercase tracking-wider ${
                        !currentType
                          ? 'bg-[#44c2cf]/10 border border-[#44c2cf] text-[#44c2cf] font-bold'
                          : 'bg-[#121212] border border-[#262626] text-gray-400 hover:border-[#44c2cf]/40 hover:text-gray-200'
                      }`}
                    >
                      <span>Todos los sneakers</span>
                      {!currentType && <Check className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => applyFilter('type', 'new')}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-sm text-left transition-all text-xs font-mono uppercase tracking-wider ${
                        currentType === 'new'
                          ? 'bg-[#44c2cf]/10 border border-[#44c2cf] text-[#44c2cf] font-bold'
                          : 'bg-[#121212] border border-[#262626] text-gray-400 hover:border-[#44c2cf]/40 hover:text-gray-200'
                      }`}
                    >
                      <span>Nuevos Sellados</span>
                      {currentType === 'new' && <Check className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => applyFilter('type', 'tradein')}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-sm text-left transition-all text-xs font-mono uppercase tracking-wider ${
                        currentType === 'tradein'
                          ? 'bg-amber-500/15 border border-amber-500 text-amber-400 font-bold'
                          : 'bg-[#121212] border border-[#262626] text-gray-400 hover:border-amber-500/40 hover:text-gray-200'
                      }`}
                    >
                      <span>Trade-In Certificado</span>
                      {currentType === 'tradein' && <Check className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-4 flex items-center text-sm font-heading uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 bg-[#44c2cf] mr-2" />
                    Categorías
                  </h3>
                  <div className="space-y-2">
                    {categories.map((c) => {
                      const isActive = currentCategory === c.slug;
                      return (
                        <button
                          key={c.id}
                          onClick={() => applyFilter('category', c.slug)}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-sm text-left transition-all text-xs font-mono uppercase tracking-wider ${isActive
                              ? 'bg-[#44c2cf]/10 border border-[#44c2cf] text-[#44c2cf] font-bold'
                              : 'bg-[#121212] border border-[#262626] text-gray-400 hover:border-[#44c2cf]/40 hover:text-gray-200'
                            }`}
                        >
                          <span>{c.name}</span>
                          {isActive && <Check className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-white font-bold mb-4 flex items-center text-sm font-heading uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 bg-purple-500 mr-2" />
                    Marcas
                  </h3>
                  <div className="space-y-2">
                    {brands.map((b) => {
                      const isActive = currentBrand === b.slug;
                      return (
                        <button
                          key={b.id}
                          onClick={() => applyFilter('brand', b.slug)}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-sm text-left transition-all text-xs font-mono uppercase tracking-wider ${isActive
                              ? 'bg-purple-500/10 border border-purple-500 text-purple-400 font-bold'
                              : 'bg-[#121212] border border-[#262626] text-gray-400 hover:border-purple-500/40 hover:text-gray-200'
                            }`}
                        >
                          <span>{b.name}</span>
                          {isActive && <Check className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-[#262626] bg-[#0a0a0a] space-y-2">
                <button
                  onClick={() => setIsOpen(false)}
                  className="btn-primary w-full text-xs font-heading uppercase tracking-wider py-3"
                >
                  Ver Resultados
                </button>
                {activeFiltersCount > 0 && (
                  <button
                    onClick={() => {
                      router.push('/catalog');
                      setIsOpen(false);
                    }}
                    className="btn-secondary w-full text-xs font-heading uppercase tracking-wider py-3"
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
