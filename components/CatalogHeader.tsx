"use client";

import { motion } from "framer-motion";

export default function CatalogHeader() {
  return (
    <div className="mb-10 text-center space-y-3">
      <motion.h1
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-3xl sm:text-5xl font-black text-white font-heading uppercase tracking-wider"
      >
        Catálogo Exclusivo
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="text-sm sm:text-base text-gray-400 max-w-xl mx-auto"
      >
        Explora la colección oficial de sneakers autenticados mediante tecnología RFID/NFC.
      </motion.p>
    </div>
  );
}
