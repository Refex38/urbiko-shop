"use client";

import { useState, useTransition } from "react";
import { 
  Coins, 
  Search, 
  UserCheck, 
  ArrowUpRight, 
  ArrowDownRight, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Filter, 
  Calendar, 
  FileText, 
  ShieldCheck, 
  User, 
  ChevronLeft, 
  ChevronRight,
  ExternalLink,
  PlusCircle,
  MinusCircle
} from "lucide-react";
import Link from "next/link";
import { 
  adminAdjustPoints, 
  searchCustomersForPoints, 
  getAdminPointsLedger,
  type PointsLedgerItem,
  type LoyaltyTransactionType 
} from "@/app/actions/points";

interface PointsAdminClientProps {
  initialLedger: {
    metrics: {
      totalInCirculation: number;
      totalGranted: number;
      totalRedeemed: number;
      totalTransactions: number;
    };
    items: PointsLedgerItem[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  initialCustomers: Array<{
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    phone: string | null;
    role: string;
    pointsBalance: number;
  }>;
}

export default function PointsAdminClient({ initialLedger, initialCustomers }: PointsAdminClientProps) {
  // Ledger state
  const [ledgerData, setLedgerData] = useState(initialLedger);
  const [searchFilter, setSearchFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLedgerLoading, startLedgerTransition] = useTransition();

  // Customer selection & assignment state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(initialCustomers.slice(0, 8));
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<typeof initialCustomers[0] | null>(null);

  // Form state
  const [operationType, setOperationType] = useState<"GRANT" | "DEDUCT">("GRANT");
  const [pointsAmount, setPointsAmount] = useState<number | "">("");
  const [reasonCategory, setReasonCategory] = useState("Bonificación por Trade-In de Calzado");
  const [customReason, setCustomReason] = useState("");
  const [orderFolio, setOrderFolio] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmitting, startSubmitTransition] = useTransition();
  const [feedbackToast, setFeedbackToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setFeedbackToast({ type, message });
    setTimeout(() => setFeedbackToast(null), 5000);
  };

  // Search customers handler
  const handleSearchCustomers = async (val: string) => {
    setSearchQuery(val);
    if (!val.trim()) {
      setSearchResults(initialCustomers.slice(0, 8));
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchCustomersForPoints(val);
      setSearchResults(results as any);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSearching(false);
    }
  };

  // Refetch ledger data when filters or pagination change
  const refreshLedger = (page: number, search: string, type: string) => {
    startLedgerTransition(async () => {
      try {
        const res = await getAdminPointsLedger({
          page,
          pageSize: 15,
          search: search || undefined,
          type: type !== "ALL" ? type : undefined,
        });
        setLedgerData(res);
        setCurrentPage(page);
      } catch (err: any) {
        showToast("error", err.message || "Error al actualizar auditoría");
      }
    });
  };

  // Submit point adjustment
  const handleConfirmAdjustment = () => {
    if (!selectedCustomer) {
      showToast("error", "Selecciona un cliente");
      return;
    }
    const amountNum = Number(pointsAmount);
    if (!amountNum || amountNum <= 0) {
      showToast("error", "Ingresa una cantidad de puntos válida");
      return;
    }

    const signedAmount = operationType === "GRANT" ? amountNum : -amountNum;
    const finalReason = reasonCategory === "Otro (personalizado)" 
      ? customReason.trim() 
      : (customReason.trim() ? `${reasonCategory}: ${customReason.trim()}` : reasonCategory);

    if (!finalReason || finalReason.length < 4) {
      showToast("error", "Debes especificar una justificación válida");
      return;
    }

    startSubmitTransition(async () => {
      const res = await adminAdjustPoints({
        userId: selectedCustomer.id,
        amount: signedAmount,
        reason: finalReason,
        orderFolio: orderFolio.trim() || undefined,
      });

      if (res.success) {
        showToast(
          "success", 
          `Puntos asignados exitosamente a ${res.customerEmail}. Nuevo saldo: ${res.newBalance} pts.`
        );
        setShowConfirmModal(false);
        setPointsAmount("");
        setCustomReason("");
        setOrderFolio("");
        // Update local selected customer balance
        setSelectedCustomer({
          ...selectedCustomer,
          pointsBalance: res.newBalance ?? selectedCustomer.pointsBalance,
        });
        // Refresh ledger table
        refreshLedger(1, searchFilter, typeFilter);
      } else {
        showToast("error", res.error || "Ocurrió un error al asignar puntos");
      }
    });
  };

  const calculatedNewBalance = selectedCustomer 
    ? selectedCustomer.pointsBalance + (operationType === "GRANT" ? Number(pointsAmount || 0) : -Number(pointsAmount || 0))
    : 0;

  return (
    <div className="space-y-8">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3.5 rounded-sm shadow-2xl flex items-center gap-3 border font-mono text-xs max-w-md ${
          feedbackToast.type === "success" 
            ? "bg-[#0b1b13] border-emerald-500/50 text-emerald-300" 
            : "bg-[#1f0b0b] border-red-500/50 text-red-300"
        }`}>
          {feedbackToast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          )}
          <span>{feedbackToast.message}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-urbiko p-5 rounded-sm relative overflow-hidden border border-[#262626]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400">En Circulación</span>
            <Coins className="w-4 h-4 text-[#44c2cf]" />
          </div>
          <p className="mt-2 text-2xl font-black font-mono text-white">
            {ledgerData.metrics.totalInCirculation.toLocaleString()} <span className="text-xs font-normal text-gray-400">pts</span>
          </p>
          <p className="text-[10px] font-mono text-[#44c2cf] mt-1">
            ${ledgerData.metrics.totalInCirculation.toFixed(2)} MXN equivalentes
          </p>
        </div>

        <div className="card-urbiko p-5 rounded-sm relative overflow-hidden border border-[#262626]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400">Total Otorgados</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-black font-mono text-emerald-400">
            +{ledgerData.metrics.totalGranted.toLocaleString()} <span className="text-xs font-normal text-gray-400">pts</span>
          </p>
          <p className="text-[10px] font-mono text-gray-500 mt-1">Créditos y bonos emitidos</p>
        </div>

        <div className="card-urbiko p-5 rounded-sm relative overflow-hidden border border-[#262626]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400">Total Canjeados</span>
            <ArrowDownRight className="w-4 h-4 text-[#44c2cf]" />
          </div>
          <p className="mt-2 text-2xl font-black font-mono text-[#44c2cf]">
            -{ledgerData.metrics.totalRedeemed.toLocaleString()} <span className="text-xs font-normal text-gray-400">pts</span>
          </p>
          <p className="text-[10px] font-mono text-gray-500 mt-1">Descuentos aplicados en compras</p>
        </div>

        <div className="card-urbiko p-5 rounded-sm relative overflow-hidden border border-[#262626]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400">Eventos en Ledger</span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-black font-mono text-amber-400">
            {ledgerData.metrics.totalTransactions.toLocaleString()}
          </p>
          <p className="text-[10px] font-mono text-gray-500 mt-1">Transacciones auditadas</p>
        </div>
      </div>

      {/* SECTION 1: Customer Selection & Points Assignment Module */}
      <div className="card-urbiko rounded-sm border border-[#262626] overflow-hidden">
        <div className="bg-[#0a0a0a] px-6 py-4 border-b border-[#262626] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#44c2cf]" />
            <h2 className="text-sm font-bold font-heading uppercase tracking-wider text-white">
              Asignación Directa y Ajuste de Puntos
            </h2>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-sm bg-[#44c2cf]/10 text-[#44c2cf] border border-[#44c2cf]/30 uppercase">
            Protocolo Anti-Fraude
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Customer Search Column */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
                1. Buscar Cliente (Email, Nombre o Teléfono)
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchCustomers(e.target.value)}
                  placeholder="Ej: rafael@urbiko.com o 444..."
                  className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white pl-9 pr-4 py-2.5 text-xs font-mono rounded-sm outline-none transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {isSearching ? (
                <div className="p-4 text-center text-xs font-mono text-gray-500">Buscando clientes...</div>
              ) : searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs font-mono text-gray-500">No se encontraron clientes</div>
              ) : (
                searchResults.map((cust) => {
                  const isSelected = selectedCustomer?.id === cust.id;
                  const fullName = `${cust.firstName || ''} ${cust.lastName || ''}`.trim() || 'Cliente Sin Nombre';
                  return (
                    <button
                      key={cust.id}
                      type="button"
                      onClick={() => setSelectedCustomer(cust)}
                      className={`w-full text-left p-3 rounded-sm border transition-all flex items-center justify-between gap-2 font-mono text-xs ${
                        isSelected 
                          ? "bg-[#101920] border-[#44c2cf] text-white shadow-sm" 
                          : "bg-[#0f0f0f] border-[#222] hover:border-[#333] text-gray-300"
                      }`}
                    >
                      <div className="truncate">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                          <span className="font-bold truncate text-white">{fullName}</span>
                        </div>
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">{cust.email}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-[#44c2cf]">{cust.pointsBalance} pts</span>
                        <p className="text-[9px] text-gray-500">${cust.pointsBalance}.00 MXN</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Points Adjustment Form Column */}
          <div className="lg:col-span-7 bg-[#0c0c0c] p-5 sm:p-6 rounded-sm border border-[#222] space-y-5">
            {selectedCustomer ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#222]">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500">Cliente Seleccionado</span>
                    <h3 className="text-sm font-bold font-heading text-white mt-0.5">
                      {`${selectedCustomer.firstName || ''} ${selectedCustomer.lastName || ''}`.trim() || selectedCustomer.email}
                    </h3>
                    <p className="text-xs font-mono text-gray-400">{selectedCustomer.email}</p>
                  </div>
                  <div className="bg-[#141414] px-4 py-2 rounded-sm border border-[#262626] text-right font-mono">
                    <span className="text-[10px] uppercase text-gray-500 block">Saldo Actual</span>
                    <span className="text-base font-bold text-[#44c2cf]">{selectedCustomer.pointsBalance} PTS</span>
                  </div>
                </div>

                {/* Operation Toggle */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
                    Tipo de Operación
                  </label>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => setOperationType("GRANT")}
                      className={`py-2 px-3 rounded-sm border flex items-center justify-center gap-2 transition-colors ${
                        operationType === "GRANT" 
                          ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-400 font-bold" 
                          : "bg-[#141414] border-[#262626] text-gray-400 hover:text-white"
                      }`}
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Otorgar Puntos (+)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOperationType("DEDUCT")}
                      className={`py-2 px-3 rounded-sm border flex items-center justify-center gap-2 transition-colors ${
                        operationType === "DEDUCT" 
                          ? "bg-red-950/40 border-red-500/50 text-red-400 font-bold" 
                          : "bg-[#141414] border-[#262626] text-gray-400 hover:text-white"
                      }`}
                    >
                      <MinusCircle className="w-4 h-4" />
                      <span>Descontar Puntos (-)</span>
                    </button>
                  </div>
                </div>

                {/* Amount and Concept Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
                      Cantidad de Puntos
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={pointsAmount}
                        onChange={(e) => setPointsAmount(e.target.value === "" ? "" : Math.abs(parseInt(e.target.value)) || 0)}
                        placeholder="Ej: 500"
                        className="w-full bg-[#141414] border border-[#262626] focus:border-[#44c2cf] text-white px-3 py-2 text-xs font-mono rounded-sm outline-none"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-500">
                        PTS
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
                      Concepto / Motivo
                    </label>
                    <select
                      value={reasonCategory}
                      onChange={(e) => setReasonCategory(e.target.value)}
                      className="w-full bg-[#141414] border border-[#262626] focus:border-[#44c2cf] text-white px-3 py-2 text-xs font-mono rounded-sm outline-none cursor-pointer"
                    >
                      <option value="Bonificación por Trade-In de Calzado">Bonificación por Trade-In de Calzado</option>
                      <option value="Ajuste manual de bienvenida / Fidelización">Ajuste manual de bienvenida / Fidelización</option>
                      <option value="Cortesía de atención al cliente">Cortesía de atención al cliente</option>
                      <option value="Promoción especial de temporada">Promoción especial de temporada</option>
                      <option value="Corrección de saldo">Corrección de saldo</option>
                      <option value="Otro (personalizado)">Otro (personalizado)</option>
                    </select>
                  </div>
                </div>

                {/* Custom Reason & Reference */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
                      Detalle Adicional / Justificación
                    </label>
                    <input
                      type="text"
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="Ej: Par Jordan 4 Retro inspeccionado en sucursal"
                      className="w-full bg-[#141414] border border-[#262626] focus:border-[#44c2cf] text-white px-3 py-2 text-xs font-mono rounded-sm outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
                      Folio / Referencia (Opcional)
                    </label>
                    <input
                      type="text"
                      value={orderFolio}
                      onChange={(e) => setOrderFolio(e.target.value)}
                      placeholder="Ej: ORD-1049 o TR-SLP-01"
                      className="w-full bg-[#141414] border border-[#262626] focus:border-[#44c2cf] text-white px-3 py-2 text-xs font-mono rounded-sm outline-none"
                    />
                  </div>
                </div>

                {/* Balance Preview */}
                {Number(pointsAmount) > 0 && (
                  <div className="p-3.5 bg-[#141414] border border-[#262626] rounded-sm flex items-center justify-between font-mono text-xs">
                    <span className="text-gray-400">Balance Resultante:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">{selectedCustomer.pointsBalance}</span>
                      <span className="text-gray-600">→</span>
                      <span className={`font-bold ${calculatedNewBalance < 0 ? "text-red-400" : "text-[#44c2cf]"}`}>
                        {calculatedNewBalance} PTS (${calculatedNewBalance}.00 MXN)
                      </span>
                    </div>
                  </div>
                )}

                {calculatedNewBalance < 0 && (
                  <p className="text-xs font-mono text-red-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    El saldo no puede ser negativo. El cliente solo tiene {selectedCustomer.pointsBalance} pts.
                  </p>
                )}

                <button
                  type="button"
                  disabled={!pointsAmount || Number(pointsAmount) <= 0 || calculatedNewBalance < 0}
                  onClick={() => setShowConfirmModal(true)}
                  className="btn-primary w-full py-3 text-xs font-heading uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continuar a Confirmación
                </button>
              </>
            ) : (
              <div className="text-center py-12 text-gray-500 font-mono text-xs">
                <UserCheck className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <span>Selecciona un cliente del listado de la izquierda para comenzar el ajuste.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card-urbiko max-w-lg w-full p-6 sm:p-8 rounded-sm border border-[#333] space-y-6">
            <div className="flex items-center gap-3 border-b border-[#262626] pb-4">
              <ShieldCheck className="w-6 h-6 text-[#44c2cf]" />
              <div>
                <h3 className="text-base font-bold font-heading uppercase tracking-wider text-white">
                  Confirmar Asignación de Puntos
                </h3>
                <p className="text-xs font-mono text-gray-400">Verifica los datos antes de aplicar el movimiento.</p>
              </div>
            </div>

            <div className="space-y-3 font-mono text-xs bg-[#0e0e0e] p-4 rounded-sm border border-[#222]">
              <div className="flex justify-between">
                <span className="text-gray-500">Cliente:</span>
                <span className="text-white font-bold">{selectedCustomer.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Operación:</span>
                <span className={operationType === "GRANT" ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                  {operationType === "GRANT" ? `+${pointsAmount} PUNTOS (CRÉDITO)` : `-${pointsAmount} PUNTOS (DÉBITO)`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Saldo Nuevo:</span>
                <span className="text-[#44c2cf] font-bold">{calculatedNewBalance} PTS</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Concepto:</span>
                <span className="text-white">{reasonCategory}</span>
              </div>
              {customReason && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Detalle:</span>
                  <span className="text-gray-300">{customReason}</span>
                </div>
              )}
              {orderFolio && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Referencia:</span>
                  <span className="text-[#44c2cf]">{orderFolio}</span>
                </div>
              )}
            </div>

            <p className="text-[11px] font-mono text-gray-500">
              Esta acción quedará criptográficamente sellada en el libro mayor de auditoría y no se podrá eliminar.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowConfirmModal(false)}
                className="btn-secondary flex-1 py-3 text-xs font-heading uppercase tracking-wider"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmAdjustment}
                className="btn-primary flex-1 py-3 text-xs font-heading uppercase tracking-wider"
              >
                {isSubmitting ? "Aplicando..." : "Confirmar y Aplicar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Complete Audit Ledger Table */}
      <div className="card-urbiko rounded-sm border border-[#262626] overflow-hidden">
        <div className="bg-[#0a0a0a] px-6 py-4 border-b border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold font-heading uppercase tracking-wider text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#44c2cf]" />
              Libro Mayor y Trazabilidad Completa
            </h2>
            <p className="text-xs font-mono text-gray-400 mt-0.5">
              Historial inmutable de créditos, débitos y redenciones de puntos.
            </p>
          </div>

          {/* Filter Type Pills */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            {[
              { id: "ALL", label: "Todos" },
              { id: "ADMIN_GRANT", label: "Crédito Admin" },
              { id: "ADMIN_DEDUCT", label: "Ajuste Débito" },
              { id: "TRADE_IN_BONUS", label: "Trade-In" },
              { id: "PURCHASE_REDEEM", label: "Canje en Compras" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTypeFilter(tab.id);
                  refreshLedger(1, searchFilter, tab.id);
                }}
                className={`px-2.5 py-1 rounded-sm border transition-colors ${
                  typeFilter === tab.id
                    ? "bg-[#44c2cf]/10 border-[#44c2cf]/40 text-[#44c2cf] font-bold"
                    : "bg-[#141414] border-[#262626] text-gray-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar for Ledger */}
        <div className="p-4 border-b border-[#262626] bg-[#0c0c0c] flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  refreshLedger(1, searchFilter, typeFilter);
                }
              }}
              placeholder="Buscar por correo de cliente, motivo o número de pedido (Enter para filtrar)..."
              className="w-full bg-[#141414] border border-[#262626] focus:border-[#44c2cf] text-white pl-9 pr-4 py-2 text-xs font-mono rounded-sm outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => refreshLedger(1, searchFilter, typeFilter)}
            className="btn-secondary px-4 py-2 text-xs font-mono uppercase whitespace-nowrap"
          >
            Filtrar
          </button>
        </div>

        {/* Ledger Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#262626] bg-[#0a0a0a] text-gray-400 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Fecha / Hora</th>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4 text-right">Movimiento</th>
                <th className="py-3 px-4 text-right">Saldo Final</th>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Motivo / Justificación</th>
                <th className="py-3 px-4">Pedido</th>
                <th className="py-3 px-4">Autorizado Por</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1f1f]">
              {isLedgerLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500 font-mono">
                    Cargando movimientos del libro mayor...
                  </td>
                </tr>
              ) : ledgerData.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500 font-mono">
                    No hay registros de puntos que coincidan con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                ledgerData.items.map((item) => {
                  const isPositive = item.amount > 0;
                  return (
                    <tr key={item.id} className="hover:bg-[#121212] transition-colors">
                      <td className="py-3 px-4 text-gray-400 whitespace-nowrap text-[11px]">
                        {new Date(item.createdAt).toLocaleString("es-MX", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <div className="truncate max-w-[180px]">
                          <p className="text-white font-bold truncate">{item.userName || item.userEmail}</p>
                          <p className="text-[10px] text-gray-500 truncate">{item.userEmail}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-xs font-bold ${
                          isPositive 
                            ? "bg-emerald-950/40 text-emerald-400 border border-emerald-800/40" 
                            : "bg-red-950/40 text-red-400 border border-red-800/40"
                        }`}>
                          {isPositive ? `+${item.amount}` : item.amount} pts
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-gray-300 font-bold whitespace-nowrap">
                        {item.balanceAfter} pts
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-[10px] uppercase px-2 py-0.5 rounded-sm border ${
                          item.transactionType === "TRADE_IN_BONUS"
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                            : item.transactionType === "PURCHASE_REDEEM"
                            ? "bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30"
                            : item.transactionType === "ADMIN_GRANT"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : "bg-[#181818] text-gray-400 border-[#333]"
                        }`}>
                          {item.transactionType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-300 max-w-xs truncate text-[11px]">
                        {item.reason}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {item.orderId ? (
                          <Link
                            href={`/admin/orders/${item.orderId}`}
                            className="inline-flex items-center gap-1 text-[#44c2cf] hover:underline"
                          >
                            <span>#{item.orderNumber || 'Ver'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-gray-600">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-400 text-[11px] whitespace-nowrap">
                        {item.adminName || item.adminId ? (
                          <span className="text-gray-300">{item.adminName || "Admin"}</span>
                        ) : (
                          <span className="text-gray-600">Sistema</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="bg-[#0a0a0a] px-6 py-4 border-t border-[#262626] flex items-center justify-between font-mono text-xs">
          <span className="text-gray-400 text-[11px]">
            Mostrando {ledgerData.items.length} de {ledgerData.totalCount} movimientos
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={ledgerData.page <= 1 || isLedgerLoading}
              onClick={() => refreshLedger(ledgerData.page - 1, searchFilter, typeFilter)}
              className="p-1.5 rounded-sm border border-[#262626] bg-[#141414] text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-gray-300 text-[11px]">
              Página {ledgerData.page} de {ledgerData.totalPages || 1}
            </span>
            <button
              type="button"
              disabled={ledgerData.page >= ledgerData.totalPages || isLedgerLoading}
              onClick={() => refreshLedger(ledgerData.page + 1, searchFilter, typeFilter)}
              className="p-1.5 rounded-sm border border-[#262626] bg-[#141414] text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
