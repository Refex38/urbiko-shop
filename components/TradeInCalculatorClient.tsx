"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  RefreshCw, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2, 
  ArrowRight, 
  DollarSign, 
  Store, 
  SmartphoneNfc, 
  Box, 
  Info,
  Calendar,
  X,
  Copy,
  Check,
  MapPin,
  AlertTriangle
} from "lucide-react";

interface PopularModel {
  name: string;
  brand: string;
  baseMarketPrice: number;
}

const POPULAR_MODELS: PopularModel[] = [
  { brand: "Nike", name: "Dunk Low Retro (Panda / Monochrome)", baseMarketPrice: 2800 },
  { brand: "Nike", name: "Air Force 1 '07 All White", baseMarketPrice: 2400 },
  { brand: "Nike", name: "Air Max 1 '86 OG Big Bubble", baseMarketPrice: 3400 },
  { brand: "Jordan", name: "Air Jordan 1 Retro High OG", baseMarketPrice: 4200 },
  { brand: "Jordan", name: "Air Jordan 4 Retro (Military Black / Industrial)", baseMarketPrice: 5800 },
  { brand: "Jordan", name: "Air Jordan 3 Retro Reimagined", baseMarketPrice: 4600 },
  { brand: "Adidas", name: "Samba OG (Cloud White / Core Black)", baseMarketPrice: 2200 },
  { brand: "Adidas", name: "Campus 00s Core Black", baseMarketPrice: 2100 },
  { brand: "Adidas", name: "Yeezy Boost 350 V2 (Bone / Onyx)", baseMarketPrice: 4900 },
  { brand: "New Balance", name: "New Balance 550 White Grey", baseMarketPrice: 2600 },
  { brand: "New Balance", name: "New Balance 9060 Sea Salt", baseMarketPrice: 3800 },
  { brand: "New Balance", name: "New Balance 1906R Silver Metallic", baseMarketPrice: 3600 },
];

export default function TradeInCalculatorClient() {
  const [selectedBrand, setSelectedBrand] = useState<string>("Nike");
  const [selectedModel, setSelectedModel] = useState<string>(POPULAR_MODELS[0].name);
  const [customModel, setCustomModel] = useState<string>("");
  const [sizeUs, setSizeUs] = useState<string>("8.5");
  const [condition, setCondition] = useState<string>("9.5");
  const [boxState, setBoxState] = useState<string>("original");
  const [hasUrbikoNfc, setHasUrbikoNfc] = useState<boolean>(true);

  // Form states for submitting trade-in
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [generatedFolio, setGeneratedFolio] = useState<string | null>(null);
  const [copiedFolio, setCopiedFolio] = useState(false);

  // Filter models by selected brand
  const filteredModels = useMemo(() => {
    return POPULAR_MODELS.filter(m => m.brand === selectedBrand);
  }, [selectedBrand]);

  // Selected base price
  const estimatedMarketPrice = useMemo(() => {
    const match = POPULAR_MODELS.find(m => m.name === selectedModel);
    return match ? match.baseMarketPrice : 2600;
  }, [selectedModel]);

  // Calculation multipliers
  const conditionMultipliers: Record<string, number> = {
    "10.0": 0.72, // Deadstock / Nuevo
    "9.5": 0.62,  // Como nuevo
    "9.0": 0.52,  // Muy buen estado
    "8.5": 0.42,  // Buen estado
    "8.0": 0.32,  // Usado
  };

  const boxMultipliers: Record<string, number> = {
    "original": 1.0,
    "replacement": 0.92,
    "none": 0.82,
  };

  // Final valuation calculation
  const valuation = useMemo(() => {
    const baseMult = conditionMultipliers[condition] || 0.50;
    const boxMult = boxMultipliers[boxState] || 1.0;
    const nfcBonus = hasUrbikoNfc ? 1.05 : 1.0; // 5% extra credit for verified Urbiko pairs

    const rawCash = estimatedMarketPrice * baseMult * boxMult;
    const storeCredit = Math.round(rawCash * 1.15 * nfcBonus); // Store credit has +15% base advantage
    const cashPayout = Math.round(rawCash);

    return {
      marketRef: estimatedMarketPrice,
      storeCredit,
      cashPayout,
      bonusAmount: storeCredit - cashPayout
    };
  }, [estimatedMarketPrice, condition, boxState, hasUrbikoNfc]);

  const handleGenerateFolio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientPhone || !clientEmail) {
      alert("Por favor completa los datos de contacto.");
      return;
    }
    const randomHex = Math.floor(1000 + Math.random() * 9000);
    const folio = `TRD-${new Date().getFullYear()}-${randomHex}`;
    setGeneratedFolio(folio);
  };

  const handleCopyFolio = () => {
    if (!generatedFolio) return;
    navigator.clipboard.writeText(generatedFolio);
    setCopiedFolio(true);
    setTimeout(() => setCopiedFolio(false), 2000);
  };

  return (
    <div id="calculator" className="scroll-mt-24 space-y-8">
      {/* Cotizador Interactivo */}
      <div className="card-urbiko rounded-sm p-6 sm:p-8 border border-[#262626] bg-[#0c0c0c] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-amber-500/10 via-[#44c2cf]/5 to-transparent pointer-events-none rounded-bl-full" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#222] pb-6 mb-8 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-amber-400 rounded-sm" />
              <h2 className="text-xl sm:text-2xl font-bold font-heading uppercase tracking-wider text-white">
                Cotizador en Vivo Trade-In
              </h2>
            </div>
            <p className="text-xs font-mono text-gray-400 mt-1">
              Calcula el valor estimado de recompra o saldo a favor para tus sneakers en tiempo real.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono bg-amber-500/10 border border-amber-500/30 text-amber-300 px-3 py-1.5 rounded-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Valuación transparente garantizada</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
          {/* Columna Izquierda: Parámetros del Calzado */}
          <div className="lg:col-span-7 space-y-6">
            {/* Paso 1: Marca */}
            <div>
              <label className="block text-xs font-mono uppercase text-gray-400 mb-2">
                1. Marca del Calzado
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {["Nike", "Jordan", "Adidas", "New Balance"].map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => {
                      setSelectedBrand(brand);
                      const firstOfBrand = POPULAR_MODELS.find(m => m.brand === brand);
                      if (firstOfBrand) setSelectedModel(firstOfBrand.name);
                    }}
                    className={`py-2 px-3 text-xs font-mono font-bold rounded-sm border uppercase tracking-wider transition-all ${
                      selectedBrand === brand
                        ? 'bg-[#44c2cf] text-black border-[#44c2cf] shadow-[0_0_12px_rgba(68,194,207,0.25)]'
                        : 'bg-[#141414] text-gray-400 border-[#262626] hover:text-white hover:border-[#333]'
                    }`}
                  >
                    {brand}
                  </button>
                ))}
              </div>
            </div>

            {/* Paso 2: Modelo */}
            <div>
              <label className="block text-xs font-mono uppercase text-gray-400 mb-2">
                2. Modelo o Silueta
              </label>
              <select
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value)}
                className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-3 text-white text-xs font-mono outline-none"
              >
                {filteredModels.map(m => (
                  <option key={m.name} value={m.name}>{m.name}</option>
                ))}
              </select>
            </div>

            {/* Paso 3: Talla y Condición */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-2">
                  Talla (US)
                </label>
                <select
                  value={sizeUs}
                  onChange={e => setSizeUs(e.target.value)}
                  className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-3 text-white text-xs font-mono outline-none"
                >
                  {["6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0", "9.5", "10.0", "10.5", "11.0", "11.5", "12.0"].map(sz => (
                    <option key={sz} value={sz}>{sz} US</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-2">
                  Condición Estética
                </label>
                <select
                  value={condition}
                  onChange={e => setCondition(e.target.value)}
                  className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-3 text-white text-xs font-mono outline-none"
                >
                  <option value="10.0">10/10 - Deadstock (Sin estrenar / Sellado)</option>
                  <option value="9.5">9.5/10 - Casi Impecable (1-2 usos limpios)</option>
                  <option value="9.0">9.0/10 - Muy Buen Estado (Uso cuidadoso)</option>
                  <option value="8.5">8.5/10 - Buen Estado (Desgaste natural)</option>
                  <option value="8.0">8.0/10 - Usado (Detalles visibles)</option>
                </select>
              </div>
            </div>

            {/* Paso 4: Estado de la Caja */}
            <div>
              <label className="block text-xs font-mono uppercase text-gray-400 mb-2">
                3. Estado del Empaque / Caja
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: "original", label: "Caja Original", desc: "100% integra" },
                  { id: "replacement", label: "Caja Dañada", desc: "O replacement box" },
                  { id: "none", label: "Sin Caja", desc: "Solo tenis" },
                ].map(b => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBoxState(b.id)}
                    className={`p-3 rounded-sm border text-left transition-all ${
                      boxState === b.id
                        ? 'bg-amber-500/10 border-amber-500 text-white'
                        : 'bg-[#141414] border-[#262626] text-gray-400 hover:text-white'
                    }`}
                  >
                    <span className="block font-mono text-xs font-bold">{b.label}</span>
                    <span className="block font-mono text-[10px] text-gray-500 mt-0.5">{b.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Paso 5: Bonus Pasaporte Urbiko NFC */}
            <div className="p-4 bg-gradient-to-r from-[#44c2cf]/10 via-[#121212] to-transparent border border-[#44c2cf]/30 rounded-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#44c2cf]/20 text-[#44c2cf] rounded-sm">
                  <SmartphoneNfc className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-mono font-bold uppercase text-white">
                    ¿Comprado en Urbiko con Pasaporte NFC?
                  </h4>
                  <p className="text-[11px] font-mono text-gray-400">
                    Ganas un +5% de bono adicional en Store Credit gracias a la verificación previa.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={hasUrbikoNfc}
                  onChange={e => setHasUrbikoNfc(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#262626] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#44c2cf]"></div>
              </label>
            </div>
          </div>

          {/* Columna Derecha: Tarjetas de Valuación */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <span className="text-xs font-mono uppercase text-gray-400 block tracking-wider">
                Valuación Estimada
              </span>

              {/* Opción 1: Crédito en Tienda Urbiko (Recomendado) */}
              <div className="p-5 rounded-sm border-2 border-amber-500 bg-gradient-to-br from-amber-500/15 via-[#141414] to-[#0d0d0d] relative shadow-[0_0_25px_rgba(245,158,11,0.15)]">
                <div className="absolute top-3 right-3 bg-amber-500 text-black font-mono font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-sm">
                  Mayor Valor
                </div>
                <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase mb-1">
                  <Store className="w-4 h-4" />
                  <span>Crédito en Tienda Urbiko</span>
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold font-mono text-white tracking-tight my-2">
                  ${valuation.storeCredit.toLocaleString()} <span className="text-sm font-normal text-gray-400">MXN</span>
                </div>
                <p className="text-xs font-mono text-emerald-400 flex items-center gap-1.5 mt-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Incluye +${valuation.bonusAmount.toLocaleString()} MXN extra vs pago en efectivo</span>
                </p>
                <span className="block text-[11px] font-mono text-gray-400 mt-2">
                  Canjeable inmediatamente en cualquier sneaker o accesorio del catálogo.
                </span>
              </div>

              {/* Opción 2: Pago en Efectivo / Transferencia */}
              <div className="p-4 rounded-sm border border-[#262626] bg-[#121212] relative">
                <div className="flex items-center gap-2 text-gray-300 text-xs font-mono font-bold uppercase mb-1">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span>Pago en Efectivo / SPEI</span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-gray-200 tracking-tight my-1">
                  ${valuation.cashPayout.toLocaleString()} <span className="text-sm font-normal text-gray-500">MXN</span>
                </div>
                <span className="block text-[11px] font-mono text-gray-400">
                  Transferencia bancaria instantánea tras verificación física en mostrador.
                </span>
              </div>
            </div>

            {/* Desglose de Referencia */}
            <div className="p-3.5 bg-[#0a0a0a] border border-[#222] rounded-sm text-[11px] font-mono space-y-1 text-gray-400">
              <div className="flex justify-between">
                <span>Precio Retail Referencia:</span>
                <span className="text-gray-200">${valuation.marketRef.toLocaleString()} MXN</span>
              </div>
              <div className="flex justify-between">
                <span>Condición declarada:</span>
                <span className="text-gray-200">{condition} / 10</span>
              </div>
              <div className="flex justify-between">
                <span>Bonus NFC Urbiko:</span>
                <span className={hasUrbikoNfc ? 'text-[#44c2cf]' : 'text-gray-500'}>
                  {hasUrbikoNfc ? 'Activo (+5%)' : 'Inactivo'}
                </span>
              </div>
            </div>

            {/* Cláusula de Valuación de Referencia */}
            <div className="p-3.5 bg-[#121212] border-l-2 border-amber-500 rounded-sm space-y-1.5">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold uppercase tracking-wider text-[11px] font-mono">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Cláusula de Valuación Informativa</span>
              </div>
              <p className="text-[11px] font-mono text-gray-400 leading-relaxed">
                Los valores y cotizaciones generados en este simulador son únicamente estimaciones de referencia. El valor final y definitivo puede variar tras realizar la inspección física, verificación de autenticidad, nivel de desgaste y tasación en el mostrador de nuestra tienda en San Luis Potosí.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Formulario de Cita / Generación de Folio */}
      <div className="card-urbiko rounded-sm p-6 sm:p-8 border border-[#262626] bg-[#0c0c0c]">
        <div className="border-b border-[#222] pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#44c2cf]" />
            <h3 className="text-lg font-bold font-heading uppercase tracking-wider text-white">
              Paso Final: Genera tu Folio de Presentación en Tienda
            </h3>
          </div>
          <p className="text-xs font-mono text-gray-400 mt-1">
            El Trade-In se realiza únicamente de forma presencial. Es indispensable presentar el par físico en nuestra tienda de San Luis Potosí.
          </p>
        </div>

        <form onSubmit={handleGenerateFolio} className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <div className="md:col-span-3 p-4 bg-[#141414] border border-[#262626] rounded-sm flex items-start gap-3">
            <MapPin className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs font-mono">
              <span className="text-white font-bold block uppercase tracking-wider">
                Única Tienda Física Autorizada — San Luis Potosí, S.L.P.
              </span>
              <span className="text-gray-300 block mt-0.5">
                Av. Venustiano Carranza #777, Col. Tequisquiapan, CP 78250, San Luis Potosí, S.L.P.
              </span>
              <span className="text-amber-400/90 text-[11px] block mt-1 font-semibold">
                * Importante: El proceso de Trade-In no se realiza por paquetería ni en otras ciudades. Debes presentar el calzado físicamente en mostrador para la autenticación NFC y tasación definitiva.
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Nombre Completo</label>
            <input
              required
              type="text"
              value={clientName}
              onChange={e => setClientName(e.target.value)}
              placeholder="Ej: Rafael García"
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-3 text-white text-xs font-mono outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">WhatsApp / Teléfono</label>
            <input
              required
              type="tel"
              value={clientPhone}
              onChange={e => setClientPhone(e.target.value)}
              placeholder="Ej: 444 123 4567"
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-3 text-white text-xs font-mono outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Correo Electrónico</label>
            <input
              required
              type="email"
              value={clientEmail}
              onChange={e => setClientEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-3 text-white text-xs font-mono outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Notas adicionales del calzado (Colorway, accesorios, detalles)</label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Ej: Incluye caja original y agujetas extras. Comprado originalmente en tienda."
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-3 text-white text-xs font-mono outline-none"
            />
          </div>

          <div className="md:col-span-3 pt-2">
            <button
              type="submit"
              className="btn-primary w-full py-4 text-xs font-mono uppercase font-bold tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(68,194,207,0.2)]"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Generar Folio de Presentación en Tienda</span>
            </button>
          </div>
        </form>
      </div>

      {/* Modal de Folio Generado */}
      <AnimatePresence>
        {generatedFolio && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="card-urbiko rounded-sm p-6 sm:p-8 max-w-lg w-full border-2 border-[#44c2cf] bg-[#0c0c0c] relative shadow-[0_0_30px_rgba(68,194,207,0.25)] space-y-6"
            >
              <button
                type="button"
                onClick={() => setGeneratedFolio(null)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-sm"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-[#44c2cf]/20 text-[#44c2cf] rounded-sm mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-heading font-extrabold uppercase text-white tracking-wider">
                  ¡Folio de Trade-In Generado!
                </h3>
                <p className="text-xs font-mono text-gray-400">
                  Presenta este folio en el mostrador de nuestra tienda para la lectura de chip y tasación física de tu calzado.
                </p>
              </div>

              {/* Folio Box */}
              <div className="p-4 bg-[#141414] border border-[#262626] rounded-sm text-center space-y-2">
                <span className="text-[10px] font-mono uppercase text-gray-400 tracking-wider">Folio de Autorización</span>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl sm:text-3xl font-mono font-extrabold text-[#44c2cf] tracking-wider">
                    {generatedFolio}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyFolio}
                    className="p-2 bg-[#222] hover:bg-[#333] text-gray-300 rounded-sm text-xs font-mono transition-colors"
                    title="Copiar folio"
                  >
                    {copiedFolio ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Resumen */}
              <div className="space-y-2 text-xs font-mono bg-[#101010] p-4 rounded-sm border border-[#222]">
                <div className="flex justify-between text-gray-400">
                  <span>Par a cotizar:</span>
                  <span className="text-white font-bold">{selectedModel} (Talla {sizeUs} US)</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Crédito Estimado en Tienda:</span>
                  <span className="text-amber-400 font-bold">${valuation.storeCredit.toLocaleString()} MXN</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Pago en Efectivo Estimado:</span>
                  <span className="text-emerald-400 font-bold">${valuation.cashPayout.toLocaleString()} MXN</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Punto de Recepción:</span>
                  <span className="text-white font-bold">Única Tienda SLP (Av. Carranza #777)</span>
                </div>
                <p className="text-[10px] font-mono text-gray-500 border-t border-[#1f1f1f] pt-2 italic leading-relaxed">
                  * Cláusula de tasación: El valor final puede variar tras la inspección física, comprobación de desgaste y escaneo NFC en el mostrador de nuestra tienda en San Luis Potosí.
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setGeneratedFolio(null)}
                  className="btn-primary flex-1 py-3 text-xs font-mono uppercase tracking-wider text-center"
                >
                  Entendido / Guardar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
