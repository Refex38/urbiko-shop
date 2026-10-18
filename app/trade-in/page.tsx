import Link from "next/link";
import { db } from "@/src/prisma/db";
import { 
  RefreshCw, 
  ShieldCheck, 
  SmartphoneNfc, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  CircleDollarSign, 
  HelpCircle,
  PackageCheck,
  Zap,
  Repeat
} from "lucide-react";
import TradeInCalculatorClient from "@/components/TradeInCalculatorClient";
import ProductCard from "@/components/ProductCard";

export const dynamic = 'force-dynamic';

export default async function TradeInPage() {
  // Query active Trade-In products from DB to show what's currently in catalog
  const tradeInProductsRaw = await db.orm.public.Products
    .where({ status: 'active', metaTitle: 'TRADE_IN' })
    .include('category')
    .include('productImages')
    .limit(6)
    .all();

  const tradeInProducts = tradeInProductsRaw.map((p: any) => {
    const img = p.productImages?.find((i: any) => i.isPrimary) || p.productImages?.[0];
    const imageUrl = img 
      ? `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${img.storagePath}` 
      : '/images/sneaker-1.webp';

    let conditionGrade = null;
    if (p.metaDescription) {
      try {
        const parsed = JSON.parse(p.metaDescription);
        conditionGrade = parsed.conditionGrade || null;
      } catch {
        conditionGrade = p.metaDescription;
      }
    }

    return {
      id: p.id,
      name: p.name,
      price: p.basePriceCents / 100,
      compareAtPrice: p.compareAtPriceCents ? p.compareAtPriceCents / 100 : null,
      isTradeIn: true,
      conditionGrade,
      category: p.category?.name || 'Trade-In',
      imageUrl
    };
  });

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#262626] py-16 sm:py-24">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-amber-500/10 via-[#44c2cf]/10 to-transparent blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-sm bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
            <span>Programa Oficial Urbiko • Economía Circular & Recompra</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold font-heading tracking-tight uppercase max-w-4xl mx-auto leading-tight">
            Renueva tu Rotación.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-[#44c2cf]">
              Tus Sneakers Usados Valen Más Aquí.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-gray-400 font-mono leading-relaxed">
            Entrega tus pares seminuevos o de colección y recibe hasta el 70% del valor de mercado en saldo inmediato para tu próxima compra o pago por transferencia. Verificación criptográfica NFC garantizada.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <a
              href="#calculator"
              className="btn-primary py-3.5 px-8 text-xs font-mono uppercase font-bold tracking-wider flex items-center gap-2 w-full sm:w-auto justify-center shadow-[0_0_20px_rgba(68,194,207,0.3)]"
            >
              <CircleDollarSign className="w-4 h-4" />
              <span>Cotizar Mi Calzado Ahora</span>
            </a>
            <Link
              href="/catalog?type=tradein"
              className="w-full sm:w-auto px-8 py-3.5 bg-[#141414] hover:bg-[#1a1a1a] text-white border border-[#333] hover:border-amber-400/50 rounded-sm text-xs font-mono uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-2"
            >
              <span>Ver Sneakers Trade-In Disponibles</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. CÓMO FUNCIONA / PILARES */}
      <section className="py-16 sm:py-20 border-b border-[#262626] bg-[#090909]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-mono uppercase tracking-widest text-amber-400 block mb-2">
              Protocolo Certificado
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading uppercase tracking-wider text-white">
              El Ciclo de Trade-In Urbiko
            </h2>
            <p className="text-xs font-mono text-gray-400 mt-2">
              Seguridad total para compradores y vendedores gracias a nuestra tecnología NFC.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="card-urbiko rounded-sm p-6 sm:p-8 border border-[#262626] bg-[#0e0e0e] space-y-4 hover:border-[#44c2cf]/40 transition-colors">
              <div className="w-12 h-12 bg-[#44c2cf]/10 border border-[#44c2cf]/30 text-[#44c2cf] rounded-sm flex items-center justify-center">
                <SmartphoneNfc className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-heading font-extrabold uppercase text-white tracking-wider">
                1. Inspección Presencial en Tienda & NFC Scan
              </h3>
              <p className="text-xs font-mono text-gray-400 leading-relaxed">
                Presenta tu calzado físico en nuestra única tienda en San Luis Potosí (Av. Venustiano Carranza #777). Nuestros técnicos escanean el chip NFC y autentican la silueta en mostrador verificando el estado y autenticidad del calzado en tiempo real.
              </p>
            </div>

            <div className="card-urbiko rounded-sm p-6 sm:p-8 border border-[#262626] bg-[#0e0e0e] space-y-4 hover:border-amber-500/40 transition-colors">
              <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-sm flex items-center justify-center">
                <CircleDollarSign className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-heading font-extrabold uppercase text-white tracking-wider">
                2. Oferta Inmediata
              </h3>
              <p className="text-xs font-mono text-gray-400 leading-relaxed">
                Recibe saldo a favor en tienda (Store Credit) con hasta un +15% de bonus sobre el efectivo, o solicita transferencia bancaria SPEI directa en menos de 10 minutos.
              </p>
            </div>

            <div className="card-urbiko rounded-sm p-6 sm:p-8 border border-[#262626] bg-[#0e0e0e] space-y-4 hover:border-emerald-500/40 transition-colors">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-sm flex items-center justify-center">
                <PackageCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-heading font-extrabold uppercase text-white tracking-wider">
                3. Pasaporte Digital Transferido
              </h3>
              <p className="text-xs font-mono text-gray-400 leading-relaxed">
                El calzado pasa a cámara de ozono y limpieza profunda. Su pasaporte digital NFC registra formalmente el evento de Trade-In y se publica en el catálogo para su nuevo dueño.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. COTIZADOR EN VIVO */}
      <section className="py-16 sm:py-20 border-b border-[#262626] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <TradeInCalculatorClient />
      </section>

      {/* 4. SNEAKERS DISPONIBLES EN TRADE-IN */}
      {tradeInProducts.length > 0 && (
        <section className="py-16 sm:py-20 border-b border-[#262626] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-amber-400 block mb-1">
                Catálogo Certificado
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold font-heading uppercase tracking-wider text-white">
                Sneakers de Trade-In Disponibles para Compra
              </h2>
            </div>
            <Link
              href="/catalog?type=tradein"
              className="text-xs font-mono text-[#44c2cf] hover:underline flex items-center gap-1.5 uppercase tracking-wider font-bold"
            >
              <span>Ver todos los pares ({tradeInProducts.length})</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {tradeInProducts.map((p: any, idx: number) => (
              <ProductCard
                key={p.id}
                index={idx}
                id={p.id}
                name={p.name}
                price={p.price}
                compareAtPrice={p.compareAtPrice}
                imageUrl={p.imageUrl}
                category={p.category}
                isTradeIn={true}
                conditionGrade={p.conditionGrade}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. PREGUNTAS FRECUENTES (FAQ) */}
      <section className="py-16 sm:py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <HelpCircle className="w-8 h-8 text-amber-400 mx-auto mb-3" />
          <h2 className="text-2xl sm:text-3xl font-bold font-heading uppercase tracking-wider text-white">
            Preguntas Frecuentes sobre Trade-In
          </h2>
          <p className="text-xs font-mono text-gray-400 mt-2">
            Todo lo que necesitas saber antes de traer tus sneakers a nuestra tienda.
          </p>
        </div>

        <div className="space-y-4">
          {[
            {
              q: "¿Qué marcas y condiciones aceptan para Trade-In?",
              a: "Aceptamos sneakers originales de Nike, Jordan, Adidas, New Balance, Asics y Yeezy en condiciones que van desde 8/10 (uso moderado limpio) hasta 10/10 (Deadstock). No aceptamos réplicas, calzado con roturas estructurales o suelas despegadas."
            },
            {
              q: "¿Qué pasa si mi calzado no tiene la caja original?",
              a: "Aún puedes hacer Trade-In. Realizamos una deducción menor sobre el valor estimado y nosotros empacamos el par en una Replacement Box Oficial Urbiko certificada."
            },
            {
              q: "¿Cómo funciona el bono por Pasaporte NFC Urbiko?",
              a: "Si el calzado fue comprado previamente en Urbiko y conserva su chip NFC original activo, el proceso de autenticación es instantáneo y te otorgamos un +5% extra en crédito de tienda sobre la valuación."
            },
            {
              q: "¿Puedo recibir dinero en efectivo en lugar de crédito en tienda?",
              a: "Sí. Ofrecemos pago directo en efectivo o transferencia interbancaria SPEI. Sin embargo, si eliges Crédito en Tienda Urbiko (Store Credit), recibes aproximadamente un 15% más de valor para comprar cualquier par del catálogo."
            },
            {
              q: "¿Puedo enviar mis sneakers por paquetería o hacer Trade-In fuera de San Luis Potosí?",
              a: "No. El programa de Trade-In de Urbiko opera exclusivamente de manera presencial en nuestra única tienda física en San Luis Potosí, S.L.P. (Av. Venustiano Carranza #777, Col. Tequisquiapan). Es obligatorio presentar el par físico en mostrador para llevar a cabo la autenticación de materiales, inspección de desgaste y lectura de chip NFC frente a ti. Recuerda que los valores arrojados por el cotizador son únicamente referencias estimadas sujetas a la tasación física final."
            }
          ].map((faq, i) => (
            <div key={i} className="card-urbiko rounded-sm p-5 border border-[#262626] bg-[#0c0c0c] space-y-2">
              <h4 className="text-sm font-heading font-bold uppercase text-white tracking-wide flex items-start gap-2">
                <span className="text-amber-400 font-mono text-xs mt-0.5">0{i + 1}.</span>
                <span>{faq.q}</span>
              </h4>
              <p className="text-xs font-mono text-gray-400 leading-relaxed pl-5">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
