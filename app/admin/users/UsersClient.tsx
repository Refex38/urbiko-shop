"use client";

import { useState, useTransition } from "react";
import { UserX, UserCheck, Search } from "lucide-react";
import { toggleUserBan } from "@/app/actions/admin";

type UserData = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  createdAt: Date;
  isBanned: boolean;
};

export default function UsersClient({ initialUsers }: { initialUsers: UserData[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [isPending, startTransition] = useTransition();

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(search.toLowerCase()) || 
    (u.firstName && u.firstName.toLowerCase().includes(search.toLowerCase())) ||
    (u.lastName && u.lastName.toLowerCase().includes(search.toLowerCase()))
  );

  const handleToggleBan = (userId: string, isBanned: boolean) => {
    // Update optimistic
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
    <div className="card-urbiko rounded-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-[#262626] bg-[#0c0c0c]">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-4 h-4" />
          <input
            type="text"
            placeholder="Buscar usuario por nombre o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#050505] border border-[#262626] text-white rounded-sm pl-9 pr-4 py-2 text-xs font-mono focus:outline-none focus:border-[#44c2cf] transition-colors"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm text-gray-400">
          <thead className="bg-[#0a0a0a] text-[11px] font-mono uppercase tracking-wider text-gray-500 border-b border-[#262626]">
            <tr>
              <th className="px-4 sm:px-6 py-3 font-medium">Usuario</th>
              <th className="px-4 sm:px-6 py-3 font-medium">Rol</th>
              <th className="px-4 sm:px-6 py-3 font-medium">Estado</th>
              <th className="px-4 sm:px-6 py-3 font-medium">Registro</th>
              <th className="px-4 sm:px-6 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f1f1f] bg-[#000000]">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-[#141414] transition-colors">
                <td className="px-4 sm:px-6 py-3.5">
                  <p className="text-white font-medium text-xs sm:text-sm">
                    {user.firstName || user.lastName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Sin Nombre'}
                  </p>
                  <p className="text-[11px] font-mono text-gray-500 mt-0.5">{user.email}</p>
                </td>
                <td className="px-4 sm:px-6 py-3.5">
                  <span className={`px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${
                    user.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' : 'bg-[#1a1a1a] text-gray-400 border-[#262626]'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-4 sm:px-6 py-3.5">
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
                <td className="px-4 sm:px-6 py-3.5 font-mono text-xs text-gray-400">
                  {new Date(String(user.createdAt)).toLocaleDateString()}
                </td>
                <td className="px-4 sm:px-6 py-3.5 text-right">
                  {user.role !== 'admin' && (
                    <button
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
                          <UserCheck className="w-3.5 h-3.5 mr-1" />
                          Desbanear
                        </>
                      ) : (
                        <>
                          <UserX className="w-3.5 h-3.5 mr-1" />
                          Banear
                        </>
                      )}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-500 font-mono text-xs">
                  No se encontraron usuarios.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
