import { Metadata } from "next";
import { getPassportData } from "@/app/actions/passport";
import PassportDetailsClient from "@/components/passport/PassportDetailsClient";

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ uid: string }> }): Promise<Metadata> {
  const { uid } = await params;
  const res = await getPassportData(uid);
  if (!res.found || res.status === 'not_found') {
    return {
      title: "Tarjeta No Reconocida | Pasaporte Urbiko",
      description: "El UID escaneado no figura en los registros oficiales de Urbiko.",
    };
  }

  if (res.status === 'revoked') {
    return {
      title: "Alerta Antifraude: Tag Revocado | Pasaporte Urbiko",
      description: "Este chip NFC se encuentra en la lista negra por reporte de robo o pérdida.",
    };
  }

  return {
    title: `${res.product?.name || 'Sneaker'} • Pasaporte Digital Urbiko`,
    description: `Certificado de autenticidad y trazabilidad para el par ${res.product?.name || ''} con UID de Hardware ${res.scannedUid}.`,
  };
}

export default async function PassportDetailPage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  const data = await getPassportData(uid);

  return (
    <main className="min-h-screen bg-[#050505] text-white">
      <PassportDetailsClient data={data} />
    </main>
  );
}
