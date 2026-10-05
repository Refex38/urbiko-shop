import Link from "next/link";
import { login } from "../actions/auth";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string, reset_success?: string }> }) {
  const params = await searchParams;
  const hasError = params.error === 'true';
  const resetSuccess = params.reset_success === 'true';

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-[#0a0a0a] p-10 rounded-2xl border border-[#1a1a1a] shadow-[0_0_20px_rgba(68,194,207,0.05)]">
        <div>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-white font-heading tracking-tight">
            Iniciar sesión
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            O{' '}
            <Link href="/register" className="font-medium text-[#44c2cf] hover:text-[#5ce1ee] transition-colors">
              crea una cuenta nueva
            </Link>
          </p>
        </div>

        {hasError && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-md text-sm text-center">
            Correo o contraseña incorrectos. Por favor, verifica tus datos.
          </div>
        )}
        
        {resetSuccess && (
          <div className="bg-green-500/10 border border-green-500/50 text-green-500 p-3 rounded-md text-sm text-center">
            Contraseña actualizada correctamente. Ahora puedes iniciar sesión.
          </div>
        )}

        <form className="mt-8 space-y-6" action={login}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="sr-only">Correo electrónico</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="relative block w-full appearance-none rounded-md border border-[#333] bg-[#111] px-3 py-3 text-white placeholder-gray-500 focus:z-10 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                placeholder="Correo electrónico"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="sr-only">Contraseña</label>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="relative block w-full appearance-none rounded-md border border-[#333] bg-[#111] px-3 py-3 text-white placeholder-gray-500 focus:z-10 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                placeholder="Contraseña"
              />
            </div>
          </div>
          
          <div className="flex items-center justify-end">
            <Link href="/forgot-password" className="text-sm font-medium text-[#44c2cf] hover:text-[#5ce1ee] transition-colors">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <div>
            <button
              type="submit"
              className="group relative flex w-full justify-center rounded-md border border-transparent bg-[#44c2cf] py-3 px-4 text-sm font-bold text-black hover:bg-[#5ce1ee] focus:outline-none focus:ring-2 focus:ring-[#44c2cf] focus:ring-offset-2 focus:ring-offset-black transition-all shadow-[0_0_15px_rgba(68,194,207,0.2)] hover:shadow-[0_0_25px_rgba(68,194,207,0.4)]"
            >
              Entrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
