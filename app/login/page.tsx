import Link from "next/link";
import { login } from "../actions/auth";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string, reset_success?: string }> }) {
  const params = await searchParams;
  const hasError = params.error === 'true';
  const resetSuccess = params.reset_success === 'true';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050505] px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6 card-urbiko p-8 sm:p-10 rounded-sm">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-white font-heading uppercase tracking-wider">
            Iniciar Sesión
          </h1>
          <p className="text-xs text-gray-400">
            O{' '}
            <Link href="/register" className="font-mono text-[#44c2cf] hover:underline uppercase tracking-wider">
              crea una cuenta nueva
            </Link>
          </p>
        </div>

        {hasError && (
          <div className="bg-red-950/30 border border-red-900/50 text-red-400 p-3 rounded-sm text-xs font-mono text-center">
            Correo o contraseña incorrectos. Por favor, verifica tus datos.
          </div>
        )}
        
        {resetSuccess && (
          <div className="bg-emerald-950/30 border border-emerald-800/50 text-emerald-400 p-3 rounded-sm text-xs font-mono text-center">
            Contraseña actualizada correctamente. Ahora puedes iniciar sesión.
          </div>
        )}

        <form className="space-y-5" action={login}>
          <div className="space-y-4">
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
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wider">
                  Contraseña
                </label>
                <Link href="/forgot-password" className="text-[11px] font-mono text-[#44c2cf] hover:underline">
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="w-full bg-[#0a0a0a] border border-[#262626] rounded-sm px-3.5 py-3 text-white placeholder-gray-600 focus:border-[#44c2cf] text-xs font-mono outline-none transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="btn-primary w-full py-3.5 text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center"
            >
              Acceder a mi cuenta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
