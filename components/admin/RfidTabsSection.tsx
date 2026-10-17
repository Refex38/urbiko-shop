"use client";

import { useState } from "react";
import RfidScanner from "./RfidScanner";
import RfidVerifier from "./RfidVerifier";
import { PlusCircle, ShieldCheck, Cpu, Tag } from "lucide-react";

export default function RfidTabsSection({
  variants,
  sampleTags = []
}: {
  variants: any[];
  sampleTags?: any[];
}) {
  const [activeTab, setActiveTab] = useState<'register' | 'verify'>('register');

  return (
    <div className="space-y-4">
      {/* Modern Tab Selector Buttons */}
      <div className="flex p-1 bg-[#0f0f0f] border border-[#222] rounded-2xl gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'register'
              ? 'bg-[#44c2cf] text-black shadow-lg shadow-[#44c2cf]/20'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span className="truncate">Registrar Nuevo Par</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('verify')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'verify'
              ? 'bg-emerald-400 text-black shadow-lg shadow-emerald-400/20'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span className="truncate">Verificar Autenticidad</span>
        </button>
      </div>

      {/* Tab Descriptions */}
      {activeTab === 'register' ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Registrar Nuevo Par Físico</h2>
            <p className="text-xs sm:text-sm text-gray-400">
              Escanea el UID inmutable de fábrica (13.56 MHz) mediante tu smartphone o lector USB para asociarlo al inventario físico.
            </p>
          </div>
          <RfidScanner variants={variants} mode="assign" />
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Módulo Trade-In & Verificación</h2>
            <p className="text-xs sm:text-sm text-gray-400">
              Escáner inverso para validar la autenticidad de calzado devuelto o recomprado cruzando su UID contra la base de datos oficial.
            </p>
          </div>
          <RfidVerifier sampleTags={sampleTags} />
        </div>
      )}
    </div>
  );
}
