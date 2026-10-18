import { db } from "@/src/prisma/db";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { Search, UserX, UserCheck, ShieldAlert } from "lucide-react";
import UsersClient from "./UsersClient";

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const adminProfile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (adminProfile?.role !== 'admin') redirect('/catalog');

  let authUsers: any[] = [];
  try {
    const { createAdminClient } = await import("@/utils/supabase/admin");
    const adminAuth = createAdminClient();
    const { data: { users }, error } = await adminAuth.auth.admin.listUsers({ perPage: 1000 });
    if (!error && users) {
      authUsers = users;
    }
  } catch (e) {
    console.error("No se pudo obtener admin auth client", e);
  }

  const profiles = await db.orm.public.Profiles.all();

  const usersWithBanInfo = profiles.map(p => {
    const authUser = authUsers.find(au => au.id === p.id);
    const isBanned = authUser ? !!authUser.banned_until : false;
    return {
      id: p.id,
      email: p.email,
      firstName: p.firstName,
      lastName: p.lastName,
      role: p.role,
      pointsBalance: p.pointsBalance ?? 0,
      createdAt: p.createdAt,
      isBanned
    };
  });

  return (
    <div className="p-4 sm:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading tracking-wider uppercase text-white">Gestión de Usuarios</h1>
          <p className="text-gray-400 text-xs sm:text-sm font-mono mt-1">Administra los accesos y roles de los usuarios del sistema.</p>
        </div>
      </div>

      {authUsers.length === 0 && (
        <div className="mb-6 bg-yellow-500/10 border border-yellow-500/40 text-yellow-400 p-4 rounded-sm flex items-center text-xs font-mono">
          <ShieldAlert className="w-5 h-5 mr-3 flex-shrink-0 text-yellow-400" />
          <span>
            <strong>ATENCIÓN:</strong> No se pudo conectar con el cliente administrador de Supabase. Asegúrate de configurar <code className="bg-black/50 px-1.5 py-0.5 rounded-sm border border-yellow-500/30 text-yellow-300">SUPABASE_SERVICE_ROLE_KEY</code> en tu archivo .env.
          </span>
        </div>
      )}

      <UsersClient initialUsers={usersWithBanInfo} />
    </div>
  );
}
