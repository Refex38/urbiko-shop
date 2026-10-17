import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { updateProfile, updatePasswordFromProfile } from "../../actions/profile";
import { ChevronLeft } from "lucide-react";

export default async function ProfileSettingsPage({ searchParams }: { searchParams: Promise<{ error?: string, success?: string, pwd_error?: string, pwd_success?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  const params = await searchParams;
  
  const hasError = !!params.error;
  const hasSuccess = params.success === 'true';
  const hasPwdError = !!params.pwd_error;
  const hasPwdSuccess = params.pwd_success === 'true';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10">
        <Link href="/profile" className="inline-flex items-center text-sm font-medium text-gray-400 hover:text-white transition-colors mb-4">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Volver a Mi Perfil
        </Link>
        <h1 className="text-3xl font-extrabold text-white tracking-tight font-heading">
          Ajustes de Perfil
        </h1>
        <p className="mt-2 text-gray-400">
          Actualiza tu información personal o cambia tu contraseña.
        </p>
      </div>

      <div className="space-y-8">
        {/* Información Personal */}
        <section className="card-urbiko rounded-sm p-5 sm:p-8">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-6">
            <h2 className="text-lg sm:text-xl font-heading uppercase tracking-wider text-white">
              Información Personal
            </h2>
            <span className="font-mono text-[11px] text-[#44c2cf] tracking-widest uppercase">DATOS // 01</span>
          </div>

          {hasError && (
            <div className="mb-6 bg-red-500/10 border-l-2 border-red-500 text-red-400 p-3 rounded-sm text-xs font-mono">
              [ERROR]: {decodeURIComponent(params.error!)}
            </div>
          )}

          {hasSuccess && (
            <div className="mb-6 bg-green-500/10 border-l-2 border-emerald-500 text-emerald-400 p-3 rounded-sm text-xs font-mono">
              [OK]: Perfil actualizado correctamente.
            </div>
          )}

          <form action={updateProfile} className="space-y-6">
            <div className="grid grid-cols-1 gap-y-5 gap-x-4 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">Nombre(s)</label>
                <input
                  type="text"
                  name="firstName"
                  id="firstName"
                  defaultValue={profile?.firstName || ''}
                  className="block w-full rounded-sm border border-[#262626] bg-[#050505] px-3.5 py-2.5 text-white placeholder-gray-600 focus:border-[#44c2cf] focus:outline-none text-sm transition-colors"
                />
              </div>
              
              <div>
                <label htmlFor="lastName" className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">Apellidos</label>
                <input
                  type="text"
                  name="lastName"
                  id="lastName"
                  defaultValue={profile?.lastName || ''}
                  className="block w-full rounded-sm border border-[#262626] bg-[#050505] px-3.5 py-2.5 text-white placeholder-gray-600 focus:border-[#44c2cf] focus:outline-none text-sm transition-colors"
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">Teléfono</label>
                <input
                  type="tel"
                  name="phone"
                  id="phone"
                  defaultValue={profile?.phone || ''}
                  className="block w-full rounded-sm border border-[#262626] bg-[#050505] px-3.5 py-2.5 text-white placeholder-gray-600 focus:border-[#44c2cf] focus:outline-none text-sm transition-colors"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">Correo Electrónico</label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  disabled
                  value={user.email || ''}
                  className="block w-full rounded-sm border border-[#262626] bg-[#0d0d0d] px-3.5 py-2.5 text-gray-500 cursor-not-allowed text-sm"
                />
                <p className="mt-1 text-[11px] font-mono text-gray-500">Inmutable por seguridad de cuenta.</p>
              </div>
            </div>
            
            <div className="flex justify-end pt-4 border-t border-[#1f1f1f]">
              <button
                type="submit"
                className="btn-primary w-full sm:w-auto px-6 py-2.5 text-xs font-mono tracking-widest uppercase rounded-sm"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </section>

        {/* Cambiar Contraseña */}
        <section className="card-urbiko rounded-sm p-5 sm:p-8">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-6">
            <h2 className="text-lg sm:text-xl font-heading uppercase tracking-wider text-white">
              Cambiar Contraseña
            </h2>
            <span className="font-mono text-[11px] text-gray-500 tracking-widest uppercase">SEGURIDAD // 02</span>
          </div>

          {hasPwdError && (
            <div className="mb-6 bg-red-500/10 border-l-2 border-red-500 text-red-400 p-3 rounded-sm text-xs font-mono">
              [ERROR]: {decodeURIComponent(params.pwd_error!)}
            </div>
          )}

          {hasPwdSuccess && (
            <div className="mb-6 bg-green-500/10 border-l-2 border-emerald-500 text-emerald-400 p-3 rounded-sm text-xs font-mono">
              [OK]: Contraseña actualizada exitosamente.
            </div>
          )}

          <form action={updatePasswordFromProfile} className="space-y-6">
            <div className="grid grid-cols-1 gap-y-5 sm:grid-cols-2 sm:gap-x-4">
              <div>
                <label htmlFor="password" className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">Nueva Contraseña</label>
                <input
                  type="password"
                  name="password"
                  id="password"
                  required
                  minLength={6}
                  className="block w-full rounded-sm border border-[#262626] bg-[#050505] px-3.5 py-2.5 text-white placeholder-gray-600 focus:border-[#44c2cf] focus:outline-none text-sm transition-colors"
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">Confirmar Contraseña</label>
                <input
                  type="password"
                  name="confirmPassword"
                  id="confirmPassword"
                  required
                  minLength={6}
                  className="block w-full rounded-sm border border-[#262626] bg-[#050505] px-3.5 py-2.5 text-white placeholder-gray-600 focus:border-[#44c2cf] focus:outline-none text-sm transition-colors"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-[#1f1f1f]">
              <button
                type="submit"
                className="btn-secondary w-full sm:w-auto px-6 py-2.5 text-xs font-mono tracking-widest uppercase rounded-sm"
              >
                Actualizar Contraseña
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
