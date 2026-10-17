import Link from "next/link";
import { requestPasswordReset } from "../actions/auth";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string, success?: string }> }) {
  const params = await searchParams;
  const errorMsg = params.error && params.error !== 'true' ? decodeURIComponent(params.error) : null;
  const hasError = !!params.error;
  const hasSuccess = params.success === 'true';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050505] px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6 card-urbiko p-8 sm:p-10 rounded-sm">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-white font-heading uppercase tracking-wider">
            Recuperar Contraseña
          </h1>
          <p className="text-xs text-gray-400">
            Ingresa tu correo para recibir un enlace de restablecimiento.
          </p>
        </div>

        {hasError && (
          <div className="bg-red-950/30 border border-red-900/50 text-red-400 p-3 rounded-sm text-xs font-mono text-center">
            {errorMsg || 'Hubo un error al intentar enviar el correo. Por favor, verifica la dirección.'}
          </div>
        )}

        {hasSuccess && (
          <div className="bg-emerald-950/30 border border-emerald-800/50 text-emerald-400 p-3 rounded-sm text-xs font-mono text-center">
            ¡Correo enviado! Revisa tu bandeja de entrada y haz clic en el enlace para continuar.
          </div>
        )}

        <form className="space-y-4" action={requestPasswordReset}>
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

          <div className="pt-2">
            <button
              type="submit"
              className="btn-primary w-full py-3.5 text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center"
            >
              Enviar enlace de recuperación
            </button>
          </div>
        </form>

        <div className="pt-2 text-center">
          <Link href="/login" className="text-xs font-mono text-gray-400 hover:text-white uppercase tracking-wider transition-colors">
            ← Volver a Iniciar Sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
