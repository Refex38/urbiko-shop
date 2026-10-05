import { db } from "@/src/prisma/db";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import ShippingClient from "./ShippingClient";

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const adminProfile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (adminProfile?.role !== 'admin') redirect('/catalog');

  const shippingMethods = await db.orm.public.ShippingMethods.orderBy(m => m.createdAt.desc()).all();

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-heading text-white">Ajustes del Sistema</h1>
        <p className="text-gray-400 mt-1">Configura las tarifas de envío y opciones globales.</p>
      </div>

      <ShippingClient initialMethods={shippingMethods} />
    </div>
  );
}
