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
    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_20px_rgba(68,194,207,0.05)]">
      <div className="p-4 sm:p-6 border-b border-[#222]">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar usuario por nombre o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#111] border border-[#333] text-white rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-[#44c2cf]"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-[#111] text-xs uppercase text-gray-500 border-b border-[#222]">
            <tr>
              <th className="px-6 py-4 font-medium">Usuario</th>
              <th className="px-6 py-4 font-medium">Rol</th>
              <th className="px-6 py-4 font-medium">Estado</th>
              <th className="px-6 py-4 font-medium">Registro</th>
              <th className="px-6 py-4 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#222]">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-[#111]/50 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-white font-medium">
                    {user.firstName || user.lastName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Sin Nombre'}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{user.email}</p>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    user.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-[#222] text-gray-400'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {user.isBanned ? (
                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20">
                      Baneado
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-500/10 text-green-500 border border-green-500/20">
                      Activo
                    </span>
                  )}
                </td>
                <td className="px-6 py-4">
                  {new Date(String(user.createdAt)).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-right">
                  {user.role !== 'admin' && (
                    <button
                      onClick={() => handleToggleBan(user.id, user.isBanned)}
                      disabled={isPending}
                      className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                        user.isBanned 
                          ? 'bg-[#111] hover:bg-green-500/10 text-gray-300 hover:text-green-500 border-[#333] hover:border-green-500/30'
                          : 'bg-[#111] hover:bg-red-500/10 text-gray-300 hover:text-red-500 border-[#333] hover:border-red-500/30'
                      }`}
                    >
                      {user.isBanned ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 mr-1.5" />
                          Desbanear
                        </>
                      ) : (
                        <>
                          <UserX className="w-3.5 h-3.5 mr-1.5" />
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
                <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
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
