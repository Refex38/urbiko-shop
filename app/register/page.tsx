import Link from "next/link";
import { signup } from "../actions/auth";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const hasError = params.error === 'true';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050505] px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6 card-urbiko p-8 sm:p-10 rounded-sm">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-white font-heading uppercase tracking-wider">
            Crear Cuenta
          </h1>
          <p className="text-xs text-gray-400">
            O{' '}
            <Link href="/login" className="font-mono text-[#44c2cf] hover:underline uppercase tracking-wider">
              inicia sesión en tu cuenta
            </Link>
          </p>
        </div>

        {hasError && (
          <div className="bg-red-950/30 border border-red-900/50 text-red-400 p-3 rounded-sm text-xs font-mono text-center">
            Hubo un error al crear la cuenta. Verifica tus datos o intenta con otro correo.
          </div>
        )}

        <form className="space-y-4" action={signup}>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="firstName" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
                  Nombre
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  required
                  className="w-full bg-[#0a0a0a] border border-[#262626] rounded-sm px-3.5 py-3 text-white placeholder-gray-600 focus:border-[#44c2cf] text-xs font-mono outline-none transition-colors"
                  placeholder="Juan"
                />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
                  Apellidos
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  required
                  className="w-full bg-[#0a0a0a] border border-[#262626] rounded-sm px-3.5 py-3 text-white placeholder-gray-600 focus:border-[#44c2cf] text-xs font-mono outline-none transition-colors"
                  placeholder="Pérez"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full bg-[#0a0a0a] border border-[#262626] rounded-sm px-3.5 py-3 text-white placeholder-gray-600 focus:border-[#44c2cf] text-xs font-mono outline-none transition-colors"
                placeholder="usuario@ejemplo.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
                Contraseña
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className="w-full bg-[#0a0a0a] border border-[#262626] rounded-sm px-3.5 py-3 text-white placeholder-gray-600 focus:border-[#44c2cf] text-xs font-mono outline-none transition-colors"
                placeholder="Mínimo 6 caracteres"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="btn-primary w-full py-3.5 text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center"
            >
              Registrarme en Urbiko
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
