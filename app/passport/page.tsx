import { Metadata } from "next";
import PassportScannerClient from "@/components/passport/PassportScannerClient";

export const metadata: Metadata = {
  title: "Pasaporte Digital & Autenticidad NFC | Urbiko",
  description: "Verifica la autenticidad, trazabilidad de pedidos y características oficiales de tu calzado Urbiko escaneando tu tarjeta física NFC.",
};

export default function PassportPortalPage() {
  return (
    <main className="min-h-screen bg-[#050505] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <PassportScannerClient />
      </div>
    </main>
  );
}
