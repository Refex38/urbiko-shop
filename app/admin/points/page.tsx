import { db } from "@/src/prisma/db";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { getAdminPointsLedger } from "@/app/actions/points";
import PointsAdminClient from "@/components/admin/PointsAdminClient";
import { Coins } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function AdminPointsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const adminProfile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (adminProfile?.role !== 'admin') redirect('/catalog');

  const initialLedger = await getAdminPointsLedger({ page: 1, pageSize: 15 });

  const rawProfiles = await db.orm.public.Profiles.all();
  const initialCustomers = rawProfiles.map(p => ({
    id: p.id,
    email: p.email,
    firstName: p.firstName,
    lastName: p.lastName,
    phone: p.phone,
    role: p.role,
    pointsBalance: p.pointsBalance ?? 0,
  })).sort((a, b) => b.pointsBalance - a.pointsBalance);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Coins className="w-6 h-6 text-[#44c2cf]" />
            <h1 className="text-2xl sm:text-3xl font-bold font-heading tracking-wider uppercase text-white">
              Sistema de Puntos y Lealtad
            </h1>
          </div>
          <p className="text-gray-400 text-xs sm:text-sm font-mono mt-1">
            Asignación controlada a clientes, bonificaciones de Trade-In y trazabilidad inmutable del libro mayor.
          </p>
        </div>
      </div>

      <PointsAdminClient initialLedger={initialLedger} initialCustomers={initialCustomers} />
    </div>
  );
}
