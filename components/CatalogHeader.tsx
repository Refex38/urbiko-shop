"use client";

import { motion } from "framer-motion";

export default function CatalogHeader() {
  return (
    <div className="mb-10 text-center">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-4xl font-extrabold text-white-500 tracking-tight"
      >
        Nuestro Catálogo
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mt-4 text-xl text-gray-300 max-w-2xl mx-auto"
      >
        Explora la colección más exclusiva de sneakers. Diseñados para marcar la diferencia.
      </motion.p>
    </div>
  );
}
