import Link from "next/link";
import { requestPasswordReset } from "../actions/auth";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string, success?: string }> }) {
  const params = await searchParams;
  const errorMsg = params.error && params.error !== 'true' ? decodeURIComponent(params.error) : null;
  const hasError = !!params.error;
  const hasSuccess = params.success === 'true';

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-[#0a0a0a] p-10 rounded-2xl border border-[#1a1a1a] shadow-[0_0_20px_rgba(68,194,207,0.05)]">
        <div>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-white font-heading tracking-tight">
            Recuperar contraseña
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            Te enviaremos un enlace para restablecerla.
          </p>
        </div>

        {hasError && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-md text-sm text-center">
            {errorMsg || 'Hubo un error al intentar enviar el correo. Por favor, verifica la dirección.'}
          </div>
        )}

        {hasSuccess && (
          <div className="bg-green-500/10 border border-green-500/50 text-green-500 p-3 rounded-md text-sm text-center">
            ¡Correo enviado! Revisa tu bandeja de entrada y haz clic en el enlace para continuar.
          </div>
        )}

        <form className="mt-8 space-y-6" action={requestPasswordReset}>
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
                placeholder="Ingresa tu correo electrónico"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="group relative flex w-full justify-center rounded-md border border-transparent bg-[#44c2cf] py-3 px-4 text-sm font-bold text-black hover:bg-[#5ce1ee] focus:outline-none focus:ring-2 focus:ring-[#44c2cf] focus:ring-offset-2 focus:ring-offset-black transition-all shadow-[0_0_15px_rgba(68,194,207,0.2)] hover:shadow-[0_0_25px_rgba(68,194,207,0.4)]"
            >
              Enviar enlace de recuperación
            </button>
          </div>
        </form>

        <div className="mt-4 text-center">
          <Link href="/login" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">
            Volver a Iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
