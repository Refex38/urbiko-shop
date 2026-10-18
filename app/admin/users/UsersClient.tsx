"use client";

import { useState, useTransition, useMemo } from "react";
import { UserX, UserCheck, Search, Filter, ArrowUpDown, Coins } from "lucide-react";
import Link from "next/link";
import { toggleUserBan } from "@/app/actions/admin";
import TablePagination from "@/components/admin/TablePagination";

export type UserData = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  pointsBalance?: number;
  createdAt: Date;
  isBanned: boolean;
};

export default function UsersClient({ initialUsers }: { initialUsers: UserData[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortOrder, setSortOrder] = useState("date-desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isPending, startTransition] = useTransition();

  // Filter and sort users
  const filteredUsers = useMemo(() => {
    let result = users.filter((u) => {
      const term = search.toLowerCase().trim();
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      const matchSearch =
        !term ||
        u.email.toLowerCase().includes(term) ||
        fullName.includes(term);

      const matchRole = selectedRole === "all" || u.role === selectedRole;

      let matchStatus = true;
      if (selectedStatus === "banned") matchStatus = u.isBanned;
      else if (selectedStatus === "active") matchStatus = !u.isBanned;

      return matchSearch && matchRole && matchStatus;
    });

    result.sort((a, b) => {
      if (sortOrder === "date-desc") return new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime();
      if (sortOrder === "date-asc") return new Date(String(a.createdAt)).getTime() - new Date(String(b.createdAt)).getTime();
      if (sortOrder === "name-asc") {
        const nameA = `${a.firstName || ''} ${a.lastName || ''}`.trim() || a.email;
        const nameB = `${b.firstName || ''} ${b.lastName || ''}`.trim() || b.email;
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === "name-desc") {
        const nameA = `${a.firstName || ''} ${a.lastName || ''}`.trim() || a.email;
        const nameB = `${b.firstName || ''} ${b.lastName || ''}`.trim() || b.email;
        return nameB.localeCompare(nameA);
      }
      return 0;
    });

    return result;
  }, [users, search, selectedRole, selectedStatus, sortOrder]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const handleToggleBan = (userId: string, isBanned: boolean) => {
    // Optimistic update
    setUsers(users.map(u => u.id === userId ? { ...u, isBanned: !isBanned } : u));
    
    startTransition(() => {
      toggleUserBan(userId, isBanned).then(res => {
        if (!res.success) {
          // Revert on error
          alert("Error: " + res.error);
          setUsers(users.map(u => u.id === userId ? { ...u, isBanned: isBanned } : u));
        }
      });
    });
  };

  return (
    <div className="card-urbiko rounded-sm overflow-hidden space-y-0">
      {/* Search and Filter Toolbar */}
      <div className="p-3.5 sm:p-5 border-b border-[#262626] bg-[#0c0c0c] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          {/* Search Input */}
          <div className="sm:col-span-2 lg:col-span-5 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-3.5 h-3.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por nombre o correo electrónico..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#050505] border border-[#262626] text-white rounded-sm pl-9 pr-4 py-2 text-xs font-mono focus:outline-none focus:border-[#44c2cf] transition-colors"
            />
          </div>

          {/* Role Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="all">Rol: Todos</option>
              <option value="admin">Administrador</option>
              <option value="user">Cliente</option>
            </select>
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
              <option value="active">Activos</option>
              <option value="banned">Baneados</option>
            </select>
          </div>

          {/* Sort Order */}
          <div className="lg:col-span-3">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="date-desc">Registro: Más reciente</option>
              <option value="date-asc">Registro: Más antiguo</option>
              <option value="name-asc">Nombre: A - Z</option>
              <option value="name-desc">Nombre: Z - A</option>
            </select>
          </div>
        </div>

        {/* Filter Summary */}
        {(search || selectedRole !== "all" || selectedStatus !== "all") && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1a1a1a] text-[11px] font-mono">
            <span className="text-gray-400">
              Coincidencias encontradas: <strong className="text-[#44c2cf]">{filteredUsers.length}</strong> de {users.length} usuarios
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedRole("all");
                setSelectedStatus("all");
                setCurrentPage(1);
              }}
              className="text-amber-400 hover:text-amber-300 underline"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm text-gray-400">
          <thead className="bg-[#0a0a0a] text-[11px] font-mono uppercase tracking-wider text-gray-500 border-b border-[#262626]">
            <tr>
              <th className="px-4 sm:px-6 py-3 font-medium">Usuario</th>
              <th className="px-4 sm:px-6 py-3 font-medium">Rol</th>
              <th className="px-4 sm:px-6 py-3 font-medium text-right">Puntos</th>
              <th className="px-4 sm:px-6 py-3 font-medium">Estado</th>
              <th className="px-4 sm:px-6 py-3 font-medium hidden sm:table-cell">Registro</th>
              <th className="px-4 sm:px-6 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f1f1f] bg-[#000000]">
            {paginatedUsers.map((user) => (
              <tr key={user.id} className="hover:bg-[#141414] transition-colors">
                <td className="px-4 sm:px-6 py-3.5">
                  <p className="text-white font-medium text-xs sm:text-sm">
                    {user.firstName || user.lastName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Sin Nombre'}
                  </p>
                  <p className="text-[11px] font-mono text-gray-500 mt-0.5 truncate max-w-[180px] sm:max-w-xs">{user.email}</p>
                </td>

                <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                  <span className={`px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${
                    user.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' : 'bg-[#1a1a1a] text-gray-400 border-[#262626]'
                  }`}>
                    {user.role === 'admin' ? 'ADMIN' : 'CLIENTE'}
                  </span>
                </td>

                <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap font-mono text-xs">
                  <span className="text-[#44c2cf] font-bold">{user.pointsBalance ?? 0}</span>
                  <span className="text-[10px] text-gray-500 ml-1">pts</span>
                </td>

                <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                  {user.isBanned ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase bg-red-500/10 text-red-400 border border-red-500/30">
                      Baneado
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      Activo
                    </span>
                  )}
                </td>

                <td className="px-4 sm:px-6 py-3.5 font-mono text-xs text-gray-400 whitespace-nowrap hidden sm:table-cell">
                  {new Date(String(user.createdAt)).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                </td>

                <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                  <Link
                    href="/admin/points"
                    className="inline-flex items-center px-2.5 py-1 rounded-sm text-xs font-mono uppercase tracking-wider bg-[#111] hover:bg-[#44c2cf]/10 text-gray-300 hover:text-[#44c2cf] border border-[#262626] hover:border-[#44c2cf]/40 transition-colors mr-2"
                    title="Asignar o Ajustar Puntos"
                  >
                    <Coins className="w-3.5 h-3.5 mr-1 text-[#44c2cf]" />
                    <span>Puntos</span>
                  </Link>

                  {user.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleToggleBan(user.id, user.isBanned)}
                      disabled={isPending}
                      className={`inline-flex items-center px-3 py-1 rounded-sm text-xs font-mono uppercase tracking-wider transition-colors border ${
                        user.isBanned 
                          ? 'bg-[#111] hover:bg-emerald-500/10 text-gray-300 hover:text-emerald-400 border-[#262626] hover:border-emerald-500/40'
                          : 'bg-[#111] hover:bg-red-500/10 text-gray-300 hover:text-red-400 border-[#262626] hover:border-red-500/40'
                      }`}
                    >
                      {user.isBanned ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                          <span>Desbanear</span>
                        </>
                      ) : (
                        <>
                          <UserX className="w-3.5 h-3.5 mr-1 text-red-400" />
                          <span>Banear</span>
                        </>
                      )}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500 font-mono text-xs">
                  No se encontraron usuarios con los criterios de búsqueda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <TablePagination
        currentPage={currentPage}
        totalItems={filteredUsers.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        itemLabel="usuarios"
      />
    </div>
  );
}
