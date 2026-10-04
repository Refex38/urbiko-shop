# Sistema de Diseño Urbiko

Este documento establece las reglas visuales y lineamientos de interfaz para **Urbiko**, la plataforma B2C de calzado urbano con integración RFID. El objetivo de este diseño es transmitir una sensación de *exclusividad tecnológica*, modernidad y sofisticación, apoyándose estrictamente en la identidad de la marca.

## 1. Paleta de Colores

El proyecto está configurado nativamente en **Dark Mode**. No existe una versión clara para mantener la identidad visual del producto tecnológico.

- **Fondo Principal (Background):** Negro profundo (`#050505` o `#000000`).
- **Color Primario / Acento:** Cian (`#44c2cf`).
  - *Regla de uso:* Reservado **exclusivamente** para llamados a la acción (botones primarios), estados activos, efectos *hover* y notificaciones de éxito/RFID. No debe usarse para textos largos o fondos grandes.
- **Colores Secundarios (Superficies):**
  - **Fondo de Tarjetas (Cards):** Gris muy oscuro (`#121212` o `#171717`).
  - **Topbars y Menús (Nav):** Fondo translúcido oscuro con *glassmorphism* (ej. `rgba(10, 10, 10, 0.8)`).
- **Tipografía (Texto):**
  - **Jerarquía Alta (Títulos/H1-H3):** Blanco puro (`#FFFFFF`).
  - **Jerarquía Media (Cuerpos de texto principal):** Gris claro (`#E5E7EB` - `gray-200`).
  - **Jerarquía Baja (Metadatos, descripciones secundarias):** Gris medio (`#9CA3AF` - `gray-400`).
  - **Bordes y Divisores:** Gris oscuro (`#262626` - `neutral-800`).

## 2. Tipografía y Escala

La combinación tipográfica busca contrastar lo geométrico/tecnológico con la legibilidad extrema.

- **Títulos (Headings):** `Space Grotesk` (o alternativamente `Syncopate`). Transmite tecnología, RFID y estilo urbano.
- **Cuerpo de texto (Body):** `Inter`. Limpia, neutral y altamente legible en pantallas oscuras.

### Escala Tipográfica (Tailwind)
- `text-xs`: 0.75rem (12px), `leading-tight` - Etiquetas, status RFID.
- `text-sm`: 0.875rem (14px), `leading-snug` - Metadatos, botones secundarios.
- `text-base`: 1rem (16px), `leading-relaxed` - Cuerpo de texto principal, descripciones.
- `text-lg`: 1.125rem (18px), `leading-relaxed` - Destacados, subtítulos.
- `text-xl`: 1.25rem (20px), `leading-snug` - H3 (Nombres de productos).
- `text-2xl` / `text-3xl`: H2 (Títulos de sección).
- `text-4xl` / `text-5xl`: H1 (Hero banners).

## 3. Estructura, Espaciado y Layout

La plataforma utiliza un sistema de grillas espacioso que permite a los productos (sneakers) respirar visualmente.

- **Contenedores:** Ancho máximo centrado (ej. `max-w-7xl` con `mx-auto`).
- **Padding global de la página:** `px-4 md:px-8`.
- **Espaciado entre secciones:** `py-16 md:py-24` (para separar bloques de contenido).
- **Border-radius (Esquinas):** Estética "afilada" y técnica. 
  - Usar `rounded-none` (0px) para un look más brutalista/urbano, o máximo `rounded-sm` (2px) para suavizar ligeramente. NO usar bordes muy redondeados (`rounded-lg` o `full`) excepto en avatares o indicadores de estado (puntos RFID).

## 4. Guía de Componentes UI

### Tarjetas (Cards)
Utilizadas principalmente para el catálogo de productos.
- **Fondo:** `#121212` (Gris oscuro).
- **Borde:** `border border-neutral-800`.
- **Interacción (Hover):** Resplandor cian sutil y delineado activo.
  - Clases Tailwind sugeridas: `transition-all duration-300 hover:border-[#44c2cf] hover:shadow-[0_0_15px_rgba(68,194,207,0.2)]`.

### Topbars y Menús (Nav)
Minimalista y pegadiza en la parte superior.
- **Estética:** Fondo negro con opacidad para lograr *glassmorphism*.
- **Clases Tailwind sugeridas:** `sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-neutral-800`.
- **Logo:** Contraste blanco/cian resaltando sobre el fondo oscuro (usando los logos provistos en `public/logos/`).

### Botones
Con microinteracciones fluidas y técnicas.
- **Botón Primario (Llamados a la acción principales - Comprar, Escanear RFID):**
  - **Fondo:** Cian (`bg-[#44c2cf]`).
  - **Texto:** Negro (`text-black font-semibold`).
  - **Padding:** `px-6 py-3`.
  - **Estados:** 
    - *Hover:* Resplandor exterior, ligera expansión o aclaramiento (`hover:bg-[#5ce1ee] hover:shadow-[0_0_20px_rgba(68,194,207,0.4)] transition-all`).
    - *Active:* `active:scale-95`.
    - *Disabled:* `opacity-50 cursor-not-allowed grayscale`.
- **Botón Secundario (Filtros, Ver Más):**
  - **Fondo:** Transparente (`bg-transparent`).
  - **Borde:** `border border-neutral-700`.
  - **Texto:** Blanco.
  - **Padding:** `px-6 py-3`.
  - **Estados:** *Hover* a fondo gris oscuro (`hover:bg-neutral-900 border-neutral-500`).

### Imágenes e Íconos
- **Iconografía:** Se utilizará `lucide-react`. Debe ser iconografía de líneas finas (stroke-width: 1.5 o 2), en color blanco o cian (para estados activos).
- **Imágenes de Productos:** Las zapatillas deben presentarse sin fondo (PNG transparente) para integrarse perfectamente al entorno oscuro, o sobre fondos de estudio extremadamente oscuros de alto contraste.

---

## 5. Implementación en Código

A continuación se muestra cómo actualizar los archivos de configuración para reflejar este sistema.

*(Nota: En Next.js 15+ con Tailwind v4, la configuración de temas se realiza frecuentemente de forma directa en `globals.css` mediante variables CSS y `@theme`, pero se adjunta también la configuración V3 tradicional si tu proyecto usa `tailwind.config.ts`).*

### A. Actualización de `globals.css`

```css
@import "tailwindcss";

/* Importación de fuentes (Google Fonts) */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap');

:root {
  /* Paleta base obligatoria en oscuro */
  --background: #050505;
  --foreground: #ffffff;
  
  --color-primary: #44c2cf;
  --color-primary-hover: #5ce1ee;
  
  --surface-1: #121212;
  --surface-2: #171717;
  
  --text-primary: #ffffff;
  --text-secondary: #e5e7eb; /* gray-200 */
  --text-tertiary: #9ca3af; /* gray-400 */
  
  --border-color: #262626; /* neutral-800 */
}

/* 
  Si el proyecto usa Tailwind V4 con @theme inline 
  puedes declarar las variables aquí. 
*/
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--color-primary);
  
  --font-sans: 'Inter', sans-serif;
  --font-heading: 'Space Grotesk', sans-serif;
}

body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
}

/* Utilidades para los componentes descritos */
@layer utilities {
  .glass-nav {
    @apply bg-[#050505]/80 backdrop-blur-md border-b border-[#262626];
  }
  
  .card-urbiko {
    @apply bg-[#121212] border border-[#262626] rounded-sm transition-all duration-300;
  }
  
  .card-urbiko:hover {
    @apply border-[#44c2cf] shadow-[0_0_15px_rgba(68,194,207,0.15)];
  }

  .btn-primary {
    @apply bg-[#44c2cf] text-black font-semibold px-6 py-3 rounded-sm transition-all duration-300;
  }
  
  .btn-primary:hover {
    @apply bg-[#5ce1ee] shadow-[0_0_20px_rgba(68,194,207,0.3)];
  }
  
  .btn-primary:active {
    @apply scale-95;
  }

  .btn-secondary {
    @apply bg-transparent text-white border border-[#3f3f46] px-6 py-3 rounded-sm transition-all duration-300;
  }

  .btn-secondary:hover {
    @apply bg-[#18181b] border-[#71717a];
  }
}
```

### B. Actualización de `tailwind.config.ts` 
*(Si utilizas Tailwind V3)*

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "#44c2cf",
          hover: "#5ce1ee"
        },
        surface: {
          100: "#121212",
          200: "#171717",
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['Space Grotesk', 'sans-serif'],
      },
      borderRadius: {
        'sm': '0.125rem', // 2px para un look más técnico
        'DEFAULT': '0.125rem',
      }
    },
  },
  plugins: [],
};

export default config;
```
