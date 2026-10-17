import { updatePassword } from "../actions/auth";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const errorMsg = params.error && params.error !== 'true' ? decodeURIComponent(params.error) : null;
  const hasError = !!params.error;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050505] px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6 card-urbiko p-8 sm:p-10 rounded-sm">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-white font-heading uppercase tracking-wider">
            Restablecer Contraseña
          </h1>
          <p className="text-xs text-gray-400">
            Ingresa tu nueva contraseña a continuación.
          </p>
        </div>

        {hasError && (
          <div className="bg-red-950/30 border border-red-900/50 text-red-400 p-3 rounded-sm text-xs font-mono text-center">
            {errorMsg || 'Hubo un error al actualizar la contraseña. Asegúrate de usar un enlace válido.'}
          </div>
        )}

        <form className="space-y-4" action={updatePassword}>
          <div>
            <label htmlFor="password" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
              Nueva contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              className="w-full bg-[#0a0a0a] border border-[#262626] rounded-sm px-3.5 py-3 text-white placeholder-gray-600 focus:border-[#44c2cf] text-xs font-mono outline-none transition-colors"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="btn-primary w-full py-3.5 text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center"
            >
              Guardar Contraseña
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
