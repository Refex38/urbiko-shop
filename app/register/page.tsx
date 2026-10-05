import Link from "next/link";
import { signup } from "../actions/auth";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const hasError = params.error === 'true';

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-[#0a0a0a] p-10 rounded-2xl border border-[#1a1a1a] shadow-[0_0_20px_rgba(68,194,207,0.05)]">
        <div>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-white font-heading tracking-tight">
            Crear cuenta
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            O{' '}
            <Link href="/login" className="font-medium text-[#44c2cf] hover:text-[#5ce1ee] transition-colors">
              inicia sesión en tu cuenta
            </Link>
          </p>
        </div>

        {hasError && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-md text-sm text-center">
            Hubo un error al crear la cuenta. Verifica tus datos o intenta con otro correo.
          </div>
        )}

        <form className="mt-8 space-y-6" action={signup}>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="w-1/2">
                <label htmlFor="firstName" className="sr-only">Nombre</label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  required
                  className="relative block w-full appearance-none rounded-md border border-[#333] bg-[#111] px-3 py-3 text-white placeholder-gray-500 focus:z-10 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                  placeholder="Nombre"
                />
              </div>
              <div className="w-1/2">
                <label htmlFor="lastName" className="sr-only">Apellidos</label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  required
                  className="relative block w-full appearance-none rounded-md border border-[#333] bg-[#111] px-3 py-3 text-white placeholder-gray-500 focus:z-10 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                  placeholder="Apellidos"
                />
              </div>
            </div>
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
              <label htmlFor="password" className="sr-only">Contraseña</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className="relative block w-full appearance-none rounded-md border border-[#333] bg-[#111] px-3 py-3 text-white placeholder-gray-500 focus:z-10 focus:border-[#44c2cf] focus:outline-none focus:ring-[#44c2cf] sm:text-sm"
                placeholder="Contraseña (min. 6 caracteres)"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="group relative flex w-full justify-center rounded-md border border-transparent bg-[#44c2cf] py-3 px-4 text-sm font-bold text-black hover:bg-[#5ce1ee] focus:outline-none focus:ring-2 focus:ring-[#44c2cf] focus:ring-offset-2 focus:ring-offset-black transition-all shadow-[0_0_15px_rgba(68,194,207,0.2)] hover:shadow-[0_0_25px_rgba(68,194,207,0.4)]"
            >
              Registrarse
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
