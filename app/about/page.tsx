"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { ShieldCheck, Truck, Users, Activity } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="bg-black text-white min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[60vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/urbiko-hero-new.jpg"
            alt="Urbiko Hero"
            fill
            priority
            unoptimized={true}
            className="opacity-40 mix-blend-luminosity object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto mt-20">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-extrabold tracking-tight font-heading mb-6"
          >
            Redefiniendo la <span className="text-[#44c2cf]">Cultura Sneaker</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl md:text-2xl text-gray-300 font-light"
          >
            No somos solo una tienda, somos la garantía de que cada paso que das es auténtico.
          </motion.p>
        </div>
      </section>

      {/* Misión y Visión */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <h2 className="text-3xl font-bold font-heading text-[#44c2cf] uppercase tracking-wider">Nuestra Historia</h2>
            <p className="text-gray-400 text-lg leading-relaxed">
              Fundada en 2024 en San Luis Potosí, México, Urbiko nació de una frustración compartida por miles de coleccionistas: la proliferación de réplicas en el mercado de sneakers de alta gama.
            </p>
            <p className="text-gray-400 text-lg leading-relaxed">
              Decidimos cambiar las reglas del juego integrando tecnología <strong className="text-white">RFID (Radio Frequency Identification)</strong> directamente en el proceso de inventario y autenticación. Hoy, Urbiko no solo distribuye las marcas más codiciadas, sino que garantiza su procedencia a un nivel que el mercado tradicional no puede igualar.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative h-[400px] rounded-3xl overflow-hidden border border-[#1a1a1a] shadow-[0_0_30px_rgba(68,194,207,0.15)]"
          >
            <Image
              src="/images/urbiko-story.jpg"
              alt="Instalaciones RFID de Urbiko"
              fill
              unoptimized={true}
              className="object-cover mix-blend-luminosity opacity-80 hover:opacity-100 transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#44c2cf]/20 to-transparent pointer-events-none" />
          </motion.div>
        </div>
      </section>

      {/* Valores / Características */}
      <section className="py-24 bg-[#0a0a0a] border-y border-[#1a1a1a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold font-heading text-white uppercase tracking-wider">El Estándar Urbiko</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {/* Value 1 */}
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-[#111] p-8 rounded-2xl border border-[#222]"
            >
              <div className="bg-[#44c2cf]/10 w-16 h-16 rounded-full flex items-center justify-center mb-6">
                <ShieldCheck className="w-8 h-8 text-[#44c2cf]" />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Autenticidad Criptográfica</h3>
              <p className="text-gray-400">
                Cada par en nuestro almacén cuenta con un tag RFID único. Escaneamos y verificamos cada producto desde su llegada hasta que lo recoges, garantizando que el par que compraste es 100% legítimo.
              </p>
            </motion.div>

            {/* Value 2 */}
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-[#111] p-8 rounded-2xl border border-[#222]"
            >
              <div className="bg-[#44c2cf]/10 w-16 h-16 rounded-full flex items-center justify-center mb-6">
                <Truck className="w-8 h-8 text-[#44c2cf]" />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Click & Collect Ultra Rápido</h3>
              <p className="text-gray-400">
                Olvida las largas esperas de paquetería. Con nuestro modelo omnicanal, compras en línea y recoges el mismo día en nuestra "Smart Store", sin hacer filas.
              </p>
            </motion.div>

            {/* Value 3 */}
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-[#111] p-8 rounded-2xl border border-[#222]"
            >
              <div className="bg-[#44c2cf]/10 w-16 h-16 rounded-full flex items-center justify-center mb-6">
                <Users className="w-8 h-8 text-[#44c2cf]" />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Comunidad Exclusiva</h3>
              <p className="text-gray-400">
                Urbiko no es un retail común, es un club. Al adquirir tus piezas con nosotros entras a una comunidad que valora la historia, el arte y el diseño detrás de cada silueta.
              </p>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
