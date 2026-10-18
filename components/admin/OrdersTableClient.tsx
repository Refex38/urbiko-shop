"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  Package, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  AlertTriangle,
  ArrowRight,
  Sparkles
} from "lucide-react";
import AssignDateForm from "@/components/admin/AssignDateForm";
import TablePagination from "./TablePagination";

export interface AdminOrderItem {
  id: string;
  orderNumber: string;
  placedAt: string;
  customerEmail: string;
  totalCents: number;
  paymentStatus: string;
  status: string;
  itemsCount: number;
  preparedCount: number;
  isAllPrepared: boolean;
}

export default function OrdersTableClient({ 
  orders 
}: { 
  orders: AdminOrderItem[] 
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState("all");
  const [selectedCustody, setSelectedCustody] = useState("all");
  const [sortOrder, setSortOrder] = useState("date-desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filter and sort orders
  const filteredOrders = useMemo(() => {
    let result = orders.filter((order) => {
      const search = searchTerm.toLowerCase().trim();
      const matchSearch =
        !search ||
        order.orderNumber.toLowerCase().includes(search) ||
        order.customerEmail.toLowerCase().includes(search);

      const matchStatus = selectedStatus === "all" || order.status === selectedStatus;
      const matchPayment = selectedPayment === "all" || order.paymentStatus === selectedPayment;

      let matchCustody = true;
      if (selectedCustody === "prepared") matchCustody = order.isAllPrepared && order.status !== "delivered";
      else if (selectedCustody === "pending_warehouse") matchCustody = !order.isAllPrepared && order.status !== "delivered";
      else if (selectedCustody === "delivered") matchCustody = order.status === "delivered";

      return matchSearch && matchStatus && matchPayment && matchCustody;
    });

    result.sort((a, b) => {
      if (sortOrder === "date-desc") return new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime();
      if (sortOrder === "date-asc") return new Date(a.placedAt).getTime() - new Date(b.placedAt).getTime();
      if (sortOrder === "total-desc") return b.totalCents - a.totalCents;
      if (sortOrder === "total-asc") return a.totalCents - b.totalCents;
      if (sortOrder === "folio-asc") return Number(a.orderNumber) - Number(b.orderNumber);
      if (sortOrder === "folio-desc") return Number(b.orderNumber) - Number(a.orderNumber);
      return 0;
    });

    return result;
  }, [orders, searchTerm, selectedStatus, selectedPayment, selectedCustody, sortOrder]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  return (
    <div className="card-urbiko rounded-sm overflow-hidden space-y-0">
      {/* Search and Filters Toolbar */}
      <div className="p-3.5 sm:p-5 bg-[#0a0a0a] border-b border-[#262626] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          {/* Search Bar */}
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por Folio (#100012) o correo..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm pl-9 pr-3 py-2 outline-none"
            />
          </div>

          {/* Status Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="all">Estado: Todos</option>
              <option value="pending">Pendiente</option>
              <option value="ready_for_pickup">Aprobado / Listo</option>
              <option value="delivered">Entregado</option>
              <option value="cancelled">Cancelado</option>
            </select>
          </div>

          {/* Payment Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedPayment}
              onChange={(e) => {
                setSelectedPayment(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="all">Pago: Todos</option>
              <option value="paid">Pagado (Completado)</option>
              <option value="pending">Pago Pendiente</option>
            </select>
          </div>

          {/* NFC Custody Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedCustody}
              onChange={(e) => {
                setSelectedCustody(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="all">Custodia NFC: Todas</option>
              <option value="prepared">Tag Asignado</option>
              <option value="pending_warehouse">Pendiente Bodega</option>
              <option value="delivered">Entregado al Cliente</option>
            </select>
          </div>

          {/* Sort Filter */}
          <div className="lg:col-span-2">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="date-desc">Fecha: Más reciente</option>
              <option value="date-asc">Fecha: Más antiguo</option>
              <option value="total-desc">Total: Mayor a menor</option>
              <option value="total-asc">Total: Menor a mayor</option>
              <option value="folio-desc">Folio: Descendente</option>
              <option value="folio-asc">Folio: Ascendente</option>
            </select>
          </div>
        </div>

        {/* Filter Badges Info */}
        {(searchTerm || selectedStatus !== "all" || selectedPayment !== "all" || selectedCustody !== "all") && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1a1a1a] text-[11px] font-mono">
            <span className="text-gray-400">
              Coincidencias encontradas: <strong className="text-[#44c2cf]">{filteredOrders.length}</strong> de {orders.length} pedidos
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedStatus("all");
                setSelectedPayment("all");
                setSelectedCustody("all");
                setCurrentPage(1);
              }}
              className="text-amber-400 hover:text-amber-300 underline"
            >
              Restablecer filtros
            </button>
          </div>
        )}
      </div>

      {/* Responsive Table Container */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#1f1f1f]">
          <thead className="bg-[#0c0c0c] border-b border-[#262626]">
            <tr>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Folio
              </th>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider hidden sm:table-cell">
                Fecha
              </th>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Cliente
              </th>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Total
              </th>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider hidden md:table-cell">
                Pago
              </th>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider hidden lg:table-cell">
                Custodia NFC
              </th>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Estado
              </th>
              <th scope="col" className="px-4 sm:px-6 py-3.5 text-right text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Acción / Despacho
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f1f1f] bg-[#050505]">
            {paginatedOrders.map((order) => {
              const formattedDate = new Date(order.placedAt).toLocaleDateString('es-MX', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              });

              return (
                <tr key={order.id} className="hover:bg-[#141414] transition-colors">
                  {/* Folio */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                    <Link 
                      href={`/admin/orders/${order.id}`} 
                      className="text-[#44c2cf] hover:text-[#5ce1ee] font-mono font-bold text-xs sm:text-sm flex items-center gap-1 group"
                    >
                      <span>#{order.orderNumber}</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Link>
                    {/* Mobile date preview */}
                    <div className="text-[10px] font-mono text-gray-500 sm:hidden mt-0.5">
                      {formattedDate}
                    </div>
                  </td>

                  {/* Date (hidden on mobile, visible on sm+) */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-xs font-mono text-gray-400 hidden sm:table-cell">
                    {formattedDate}
                  </td>

                  {/* Customer Email & Items Count */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                    <div className="text-xs sm:text-sm text-white font-medium truncate max-w-[180px] sm:max-w-xs">
                      {order.customerEmail}
                    </div>
                    <div className="text-[11px] font-mono text-gray-500 flex items-center gap-1.5 mt-0.5">
                      <span>{order.itemsCount} artículo(s)</span>
                      {/* Mobile badges */}
                      <span className="md:hidden">•</span>
                      <span className={`md:hidden font-bold ${order.paymentStatus === 'paid' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {order.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'}
                      </span>
                    </div>
                  </td>

                  {/* Total */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm font-mono text-[#44c2cf] font-bold">
                    ${(order.totalCents / 100).toFixed(2)}
                  </td>

                  {/* Payment Status (Desktop/Tablet) */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap hidden md:table-cell">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${
                      order.paymentStatus === 'paid'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/30'
                    }`}>
                      {order.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'}
                    </span>
                  </td>

                  {/* NFC Custody Status */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                    {order.status === 'delivered' ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Entregado
                      </span>
                    ) : order.isAllPrepared ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono tracking-wider uppercase bg-[#44c2cf]/10 text-[#44c2cf] border border-[#44c2cf]/30 font-bold">
                        <ShieldCheck className="w-3 h-3 mr-1" /> Tag Asignado ({order.preparedCount}/{order.itemsCount})
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono tracking-wider uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        <Clock className="w-3 h-3 mr-1" /> Pendiente Bodega ({order.preparedCount}/{order.itemsCount})
                      </span>
                    )}
                  </td>

                  {/* Order Status */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${
                      order.status === 'delivered'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : order.status === 'cancelled'
                        ? 'bg-red-500/10 text-red-400 border-red-500/30'
                        : order.status === 'ready_for_pickup'
                        ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30 font-bold'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    }`}>
                      {order.status === 'delivered' 
                        ? 'Entregado' 
                        : order.status === 'cancelled' 
                        ? 'Cancelado' 
                        : order.status === 'ready_for_pickup' 
                        ? 'Aprobado' 
                        : 'Pendiente'}
                    </span>
                  </td>

                  {/* Action / Dispatch */}
                  <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      <AssignDateForm 
                        orderId={order.id} 
                        orderNumber={order.orderNumber} 
                        status={order.status} 
                      />
                    </div>
                  </td>
                </tr>
              );
            })}

            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center font-mono text-xs text-gray-500">
                  No se encontraron pedidos con los filtros seleccionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <TablePagination
        currentPage={currentPage}
        totalItems={filteredOrders.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        itemLabel="pedidos"
      />
    </div>
  );
}
