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

      <div className="space-y-12">
        {/* Información Personal */}
        <section className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 sm:p-8 shadow-[0_0_20px_rgba(68,194,207,0.05)]">
          <h2 className="text-xl font-bold text-white mb-6 border-b border-[#222] pb-2">
            Información Personal
          </h2>

          {hasError && (
            <div className="mb-6 bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-md text-sm">
              {decodeURIComponent(params.error!)}
            </div>
          )}

          {hasSuccess && (
            <div className="mb-6 bg-green-500/10 border border-green-500/50 text-green-500 p-3 rounded-md text-sm">
              Perfil actualizado correctamente.
            </div>
          )}

          <form action={updateProfile} className="space-y-6">
            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-gray-300">Nombre(s)</label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="firstName"
                    id="firstName"
                    defaultValue={profile?.firstName || ''}
                    className="block w-full rounded-md border border-[#333] bg-[#111] px-3 py-2 text-white placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                  />
                </div>
              </div>
              
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-gray-300">Apellidos</label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="lastName"
                    id="lastName"
                    defaultValue={profile?.lastName || ''}
                    className="block w-full rounded-md border border-[#333] bg-[#111] px-3 py-2 text-white placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-300">Teléfono</label>
                <div className="mt-1">
                  <input
                    type="tel"
                    name="phone"
                    id="phone"
                    defaultValue={profile?.phone || ''}
                    className="block w-full rounded-md border border-[#333] bg-[#111] px-3 py-2 text-white placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-300">Correo Electrónico</label>
                <div className="mt-1">
                  <input
                    type="email"
                    name="email"
                    id="email"
                    disabled
                    value={user.email || ''}
                    className="block w-full rounded-md border border-[#222] bg-[#111] px-3 py-2 text-gray-500 cursor-not-allowed sm:text-sm"
                  />
                  <p className="mt-1 text-xs text-gray-500">El correo no puede ser modificado por seguridad.</p>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end pt-4">
              <button
                type="submit"
                className="inline-flex justify-center rounded-md border border-transparent bg-[#44c2cf] py-2 px-6 text-sm font-bold text-black hover:bg-[#5ce1ee] focus:outline-none focus:ring-2 focus:ring-[#44c2cf] focus:ring-offset-2 focus:ring-offset-black transition-all"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </section>

        {/* Cambiar Contraseña */}
        <section className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-6 sm:p-8 shadow-[0_0_20px_rgba(68,194,207,0.05)]">
          <h2 className="text-xl font-bold text-white mb-6 border-b border-[#222] pb-2">
            Cambiar Contraseña
          </h2>

          {hasPwdError && (
            <div className="mb-6 bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-md text-sm">
              {decodeURIComponent(params.pwd_error!)}
            </div>
          )}

          {hasPwdSuccess && (
            <div className="mb-6 bg-green-500/10 border border-green-500/50 text-green-500 p-3 rounded-md text-sm">
              Tu contraseña ha sido actualizada correctamente.
            </div>
          )}

          <form action={updatePasswordFromProfile} className="space-y-6">
            <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-4">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-300">Nueva Contraseña</label>
                <div className="mt-1">
                  <input
                    type="password"
                    name="password"
                    id="password"
                    required
                    minLength={6}
                    className="block w-full rounded-md border border-[#333] bg-[#111] px-3 py-2 text-white placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300">Confirmar Nueva Contraseña</label>
                <div className="mt-1">
                  <input
                    type="password"
                    name="confirmPassword"
                    id="confirmPassword"
                    required
                    minLength={6}
                    className="block w-full rounded-md border border-[#333] bg-[#111] px-3 py-2 text-white placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                className="inline-flex justify-center rounded-md border border-transparent bg-white py-2 px-6 text-sm font-bold text-black hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black transition-all"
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
