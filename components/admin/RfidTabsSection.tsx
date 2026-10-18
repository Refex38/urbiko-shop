"use client";

import { useState } from "react";
import RfidScanner from "./RfidScanner";
import RfidVerifier from "./RfidVerifier";
import { PlusCircle, ShieldCheck, Cpu, Tag } from "lucide-react";

export default function RfidTabsSection({
  variants,
  pendingOrderItems = [],
  sampleTags = []
}: {
  variants: any[];
  pendingOrderItems?: any[];
  sampleTags?: any[];
}) {
  const [activeTab, setActiveTab] = useState<'register' | 'verify'>('register');

  return (
    <div className="space-y-6">
      {/* Brutalist Tab Selector Buttons */}
      <div className="flex p-1 card-urbiko rounded-sm gap-1 w-full max-w-full min-w-0">
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 sm:px-3 rounded-sm text-[11px] sm:text-xs font-mono uppercase tracking-wider transition-all min-w-0 ${activeTab === 'register'
            ? 'bg-[#44c2cf] text-black font-bold shadow-[0_0_15px_rgba(68,194,207,0.3)]'
            : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
        >
          <Tag className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Registrar Par</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('verify')}
          className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 sm:px-3 rounded-sm text-[11px] sm:text-xs font-mono uppercase tracking-wider transition-all min-w-0 ${activeTab === 'verify'
            ? 'bg-emerald-400 text-black font-bold shadow-[0_0_15px_rgba(52,211,153,0.3)]'
            : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Verificar Tag</span>
        </button>
      </div>

      {/* Tab Descriptions */}
      {activeTab === 'register' ? (
        <div className="space-y-4">
          <div className="border-b border-[#262626] pb-3">
            <h2 className="text-lg sm:text-xl font-heading font-extrabold text-white uppercase tracking-wider mb-1">Registrar Nuevo Par Físico</h2>
            <p className="text-xs font-mono text-gray-400">
              Escanea el UID inmutable de fábrica mediante tu smartphone o lector USB para asociarlo al inventario físico.
            </p>
          </div>
          <RfidScanner variants={variants} pendingOrderItems={pendingOrderItems} mode="assign" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="border-b border-[#262626] pb-3">
            <h2 className="text-lg sm:text-xl font-heading font-extrabold text-white uppercase tracking-wider mb-1">Módulo Trade-In & Verificación</h2>
            <p className="text-xs font-mono text-gray-400">
              Escáner inverso para validar la autenticidad de calzado devuelto o recomprado cruzando su UID contra la base de datos oficial.
            </p>
          </div>
          <RfidVerifier sampleTags={sampleTags} />
        </div>
      )}
    </div>
  );
}
