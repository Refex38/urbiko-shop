# Urbiko Sneakers — E-Commerce & Control RFID

> Plataforma omnicanal de sneakers de alta gama, autenticación física mediante chips RFID/NFC y pasaportes digitales criptográficos.

**Tienda Física Flagship:** San Luis Potosí, SLP, México (Av. Chapultepec #1234, Col. Lomas del Tecnológico)  
**Documentación Técnica Completa:** Consulta [DOCUMENTATION.md](./DOCUMENTATION.md)

---

## ⚡ Tecnologías Principales

- **Frontend:** Next.js 16 (App Router, Turbopack, React 19)
- **Estilos:** Vanilla CSS + Tailwind CSS (Cyber-Brutalist Design Tokens)
- **Base de Datos & Backend:** PostgreSQL en Supabase + Prisma 8 (Prisma Next)
- **Autenticación:** Supabase Auth (SSR Cookie JWT)
- **Pagos:** Stripe Checkout & Webhooks Idempotentes
- **Hardware:** Web NFC API (13.56 MHz ISO/IEC 14443A) + Lectores USB HID

---

## 🚀 Inicio Rápido en Desarrollo

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno (.env)
# NEXT_PUBLIC_SUPABASE_URL=...
# NEXT_PUBLIC_SUPABASE_ANON_KEY=...
# SUPABASE_SERVICE_ROLE_KEY=...
# STRIPE_SECRET_KEY=...
# STRIPE_WEBHOOK_SECRET=...
# DATABASE_URL=...

# 3. Iniciar servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## 📖 Contenido de la Documentación

Para ver la especificación técnica y de arquitectura detallada, revisa [DOCUMENTATION.md](./DOCUMENTATION.md), que incluye:

1. **Business Model** (Modelo de negocio, tienda en SLP, trade-in in-person y bono del 5%).
2. **Target Market** (Sneakerheads, coleccionistas, mercado urbano en México).
3. **System Architecture** (Diagrama de arquitectura Next.js 16, RSC, Server Actions, Supabase).
4. **Technologies Used** (Stack completo de librerías y versiones).
5. **Database Design** (Diagrama ER, 30+ tablas, dual-tier inventory, kardex y auditoría).
6. **Main Functionalities** (Catálogo, carrito, checkout Stripe, puntos de fidelidad, panel admin).
7. **Security Mechanisms** (Firmas Stripe, anti-sobreventa, RLS, UIDs inmutables, entrega de pasaportes).
8. **RFID/Real Sales Implementation** (Protocolo ISO/IEC 14443A, Web NFC, lectores USB, flujo de despacho).
9. **UI/UX Decisions** (Estética Cyber-Brutalist, diseño mobile-first, alertas reactivas).
10. **Development Process** (Metodología de desarrollo e hitos completados).
11. **Limitations and Future Improvements** (Compatibilidad NFC, App nativa futura, valuación por visión artificial).
