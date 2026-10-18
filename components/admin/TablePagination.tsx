"use client";

import React from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (newSize: number) => void;
  itemLabel?: string;
}

export default function TablePagination({
  currentPage,
  totalItems,
  pageSize,
  pageSizeOptions = [10, 25, 50],
  onPageChange,
  onPageSizeChange,
  itemLabel = "registros"
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startItem = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrentPage * pageSize, totalItems);

  return (
    <div className="bg-[#0c0c0c] border-t border-[#262626] px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-xs text-gray-400">
      {/* Informative counts & page size selector */}
      <div className="flex flex-wrap items-center justify-between w-full sm:w-auto gap-3">
        <div className="flex items-center gap-1.5">
          <span>Mostrando</span>
          <span className="text-white font-bold">{startItem}</span>
          <span>-</span>
          <span className="text-white font-bold">{endItem}</span>
          <span>de</span>
          <span className="text-[#44c2cf] font-bold">{totalItems}</span>
          <span>{itemLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] uppercase tracking-wider text-gray-500">Filas:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="bg-[#141414] border border-[#262626] focus:border-[#44c2cf] text-white text-xs rounded-sm px-2 py-1 outline-none"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between w-full sm:w-auto gap-1.5">
        <div className="text-[11px] text-gray-400 sm:mr-2">
          Pág. <span className="text-white font-bold">{safeCurrentPage}</span> de{" "}
          <span className="text-white font-bold">{totalPages}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={safeCurrentPage <= 1}
            title="Primera página"
            className="p-1.5 rounded-sm bg-[#141414] border border-[#262626] text-gray-400 hover:text-white hover:border-[#44c2cf] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onPageChange(safeCurrentPage - 1)}
            disabled={safeCurrentPage <= 1}
            title="Página anterior"
            className="p-1.5 rounded-sm bg-[#141414] border border-[#262626] text-gray-400 hover:text-white hover:border-[#44c2cf] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onPageChange(safeCurrentPage + 1)}
            disabled={safeCurrentPage >= totalPages}
            title="Página siguiente"
            className="p-1.5 rounded-sm bg-[#141414] border border-[#262626] text-gray-400 hover:text-white hover:border-[#44c2cf] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={safeCurrentPage >= totalPages}
            title="Última página"
            className="p-1.5 rounded-sm bg-[#141414] border border-[#262626] text-gray-400 hover:text-white hover:border-[#44c2cf] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
