# URBIKO SNEAKERS — SYSTEM ARCHITECTURE & TECHNICAL SPECIFICATION
**Version:** 1.0.0  
**Repository:** `Refex38/urbiko-shop`  
**Physical Flagship Location:** San Luis Potosí, SLP, México (Av. Chapultepec #1234, Col. Lomas del Tecnológico)  
**Target Environment:** Production Ready (Next.js 16 + Supabase + Prisma 8 + Stripe + NFC/RFID)  

---

## 1. Business Model

### 1.1 Overview & Value Proposition
**Urbiko Sneakers** is an omnichannel high-end boutique and digital platform specializing in authenticated, collectible, and hype footwear (Nike, Jordan, Yeezy, New Balance, Adidas, etc.). The brand solves the sneaker industry's two most pervasive problems: **counterfeiting** and **fraud in the secondary resale market**. 

Urbiko couples standard e-commerce with **physical RFID/NFC cryptographic Digital Passports**, binding every physical sneaker sold to a verifiable, immutable database record.

### 1.2 Physical Store & Omnichannel Strategy
* **Single Flagship Store:** Located in **San Luis Potosí (SLP), Mexico**. The store operates as the central inventory fulfillment center, verification laboratory, and customer trade-in hub.
* **National E-Commerce:** Nationwide direct-to-consumer (D2C) shipping across Mexico with real-time stock reservations and insured delivery.
* **In-Store Experience:** Physical collection, in-person size testing, trade-in drop-offs, and live chip scanning at point of sale.

### 1.3 Revenue Streams
1. **Primary Sales (New / Deadstock Sneakers):** E-commerce and in-store retail margin on authenticated pairs.
2. **Trade-In & Circular Economy (Buyback Program):** Customers can trade in their pre-owned or collectible sneakers.
   * **In-Person Only:** Trade-in valuations require physical presentation of the sneakers at the SLP flagship store for physical inspection and condition grading.
   * **Payout Options:** Immediate cash payout or **Store Credit with an exclusive 5% bonus**, encouraging circular customer retention.
   * **Reference Calculator:** An online calculator provides estimated benchmark values with a mandatory disclaimer stating that final cash/credit amounts are confirmed upon in-store inspection.
3. **Loyalty Retention (Puntos Urbiko):** A gamified reward ecosystem where customers earn and redeem points (1 Point = $1.00 MXN) up to a 50% discount per order, incentivizing recurring purchases.

---

## 2. Target Market

### 2.1 Customer Personas
* **Sneakerheads & Collectors:** Enthusiasts who prioritize authenticity, original boxes, deadstock (DS) conditions, and verified provenance over discount shopping.
* **Gen Z & Streetwear Millennials:** Trend-conscious digital natives seeking rare colorways, seamless mobile purchasing, gamification, and sustainable trade-in options.
* **Secondary Market Resellers & Traders:** Individuals who need cryptographic proof of authenticity (Digital NFC Passports) to guarantee value and protect themselves from counterfeit allegations.
* **Local SLP Community:** Footwear enthusiasts in San Luis Potosí leveraging the physical flagship store for instant pickups, physical trade-ins, and community releases.

### 2.2 Market Differentiator
Unlike generic e-commerce platforms or marketplaces that rely on paper receipts or removable plastic tags, Urbiko installs an embedded or securely paired **ISO/IEC 14443A NFC chip** with a unique 24-character hexadecimal UID linked directly to an unforgeable Digital Passport.

---

## 3. System Architecture

### 3.1 Architectural Diagram
```mermaid
graph TD
  UserClient[Web Browser / Mobile Client\nNext.js 16 Client Components]
  AdminClient[Admin Dashboard / Web NFC / Barcode Scanner\n/admin/*]
  
  subgraph NextJS_App[Next.js 16 App Router & Server Actions]
    SSR[Server-Side Rendering / RSC]
    Actions[Server Actions: /app/actions/*]
    WebhooksAPI[/api/webhooks/stripe]
    AuthGuard[RBAC / verifyAdmin()]
  end

  subgraph Cloud_Services[External & Cloud Infrastructure]
    Stripe[Stripe Payments API]
    SupabaseAuth[Supabase Auth / JWT]
    SupabaseStorage[Supabase Storage CDN\nproduct-images]
  end

  subgraph Database_Tier[PostgreSQL on Supabase]
    Prisma[Prisma 8 ORM / Prisma Next]
    Tables[(30+ Relational Tables\nRLS, Triggers, Constraints)]
  end

  UserClient -->|HTTPS / UI Interactions| SSR
  UserClient -->|Cart / Points / Checkout| Actions
  AdminClient -->|Tag Assignment / Ledger / Stock| Actions
  
  Actions --> AuthGuard
  Actions --> Prisma
  Actions --> Stripe
  WebhooksAPI -->|HMAC Verified Event| Prisma

  Prisma --> Tables
  SSR --> Prisma
  UserClient -->|Asset Fetching| SupabaseStorage
  SSR --> SupabaseAuth
```

### 3.2 Key Architecture Patterns
* **React Server Components (RSC):** Zero-bundle-size database reads for product catalogs, order history, and admin tables.
* **Server Actions (`"use server"`):** Eliminates REST boilerplate; mutations (cart modification, stock reservation, RFID binding, points allocation) run directly in Node.js server context with automatic type inference and built-in CSRF protection.
* **Client Boundary Isolation (`"use client"`):** Restricted strictly to stateful interactive elements (filters, sliders, modals, Web NFC scanners, confetti animations).
* **Idempotent Webhook Processing:** Stripe webhook events are verified cryptographically via HMAC-SHA256 and checked against an idempotency table to prevent duplicate order fulfillment or double points rewards.

---

## 4. Technologies Used

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Framework** | Next.js (App Router, Turbopack) | 16.3.3 | Server-Side Rendering, Server Actions, Route Handlers |
| **Language** | TypeScript | 5.x | End-to-end type safety |
| **UI & Styling** | Vanilla CSS + Tailwind CSS | 3.4.1 | Cyber-Brutalist design tokens, responsive mobile-first UI |
| **Database** | PostgreSQL on Supabase | 15+ | Relational data store, RLS, triggers, check constraints |
| **Data Layer** | Prisma 8 (Prisma Next) | 8.0.0-dev | Contract-first ORM, relational query builder |
| **Authentication** | Supabase Auth (`@supabase/ssr`) | Latest | Secure HTTP-only cookie JWT sessions, RBAC |
| **File Storage** | Supabase Storage CDN | S3-Compatible | Product imagery, variant photos, customer assets |
| **Payment Gateway**| Stripe SDK | Latest | Credit/Debit Card payments, webhooks, 3D-Secure |
| **Hardware / NFC** | Web NFC API + USB HID | ISO/IEC 14443A | In-browser 13.56 MHz RFID/NFC scanning & USB readers |
| **Icons & Visuals** | Lucide React | Latest | Technical iconography |
| **Date & Time** | Temporal Polyfill | Latest | Timezone-safe ISO 8601 epoch serialization |

---

## 5. Database Design

### 5.1 Entity-Relationship Overview
The database enforces strict transactional integrity across 23 lean, fully active relational tables (after removing dead initial prototyping tables):

```mermaid
erDiagram
  PROFILES ||--o{ ADDRESSES : owns
  PROFILES ||--o{ ORDERS : places
  PROFILES ||--o{ LOYALTY_POINTS_LEDGER : accumulates
  PROFILES ||--o{ CARTS : owns
  PROFILES ||--o{ WISHLIST_ITEMS : saves
  
  BRANDS ||--o{ PRODUCTS : categorizes
  CATEGORIES ||--o{ PRODUCTS : categorizes
  PRODUCTS ||--o{ PRODUCT_VARIANTS : has_sizes
  PRODUCTS ||--o{ PRODUCT_IMAGES : displays
  
  PRODUCT_VARIANTS ||--o{ INVENTORY_LEVELS : tracks_stock
  PRODUCT_VARIANTS ||--o{ INVENTORY_UNITS : physical_pairs
  INVENTORY_UNITS ||--o| RFID_TAGS : bound_to_tag
  
  CARTS ||--o{ CART_ITEMS : contains
  CHECKOUT_SESSIONS ||--o{ INVENTORY_RESERVATIONS : holds_stock
  
  ORDERS ||--o{ ORDER_ITEMS : contains
  ORDER_ITEMS ||--o{ ORDER_ITEM_UNITS : assigns_physical_unit
  INVENTORY_UNITS ||--o| ORDER_ITEM_UNITS : fulfilled_in
  ORDERS ||--o{ ORDER_STATUS_HISTORY : status_audited_by_trigger
  ORDERS ||--o{ PAYMENTS : paid_via
  PAYMENTS ||--o{ PAYMENT_WEBHOOK_EVENTS : verifies_events
  
  AUDIT_LOGS }o--|| PROFILES : audited_by
```

### 5.2 Core Table Specifications (23 Active Tables)
* **`profiles`:** 1:1 extension of `auth.users`, storing `role` (`'customer' | 'admin'`), name, email, phone, and loyalty points balance.
* **`addresses`:** Customer shipping and delivery addresses.
* **`brands` & `categories`:** Sneaker brands and classification taxonomy (Basketball, Lifestyle, Running, Skate, Classic).
* **`products` & `product_variants`:** Multi-variant catalog where each product contains variants categorized by US shoe size (`sizeUs`), color, and barcode SKU.
* **`product_images`:** Supabase CDN storage image paths with primary display flags.
* **`locations`:** Warehouse locations (`ALM-01`).
* **`inventory_levels` & `inventory_units`:** Dual-tier inventory. `inventory_levels` tracks aggregate on-hand and reserved counts per variant. `inventory_units` tracks each individual physical shoe with a unique serial number (`URB-XXXX-XXXX`).
* **`inventory_reservations`:** Anti-overselling temporary stock holds released automatically by `release_expired_checkouts()`.
* **`rfid_tags`:** Tracks factory NFC/RFID UIDs (24 hex characters), protocol (`NFC_HF`), status (`active`, `deactivated`, `lost`, `damaged`), binding timestamps, and audit links.
* **`carts` & `cart_items`:** Persistent user shopping carts.
* **`checkout_sessions`:** Stripe checkout session tracking, totals, and expiration timestamps.
* **`orders`, `order_items`, `order_item_units`:** Tracks purchase orders and binds specific physical pairs (`order_item_units`) to the customer's line item during warehouse preparation.
* **`order_status_history`:** Automated transition ledger maintained by PostgreSQL database trigger `trg_orders_status_history`.
* **`payments` & `payment_webhook_events`:** Stripe payments and webhook idempotency replay protection.
* **`loyalty_points_ledger`:** Immutable double-entry ledger tracking all point credits and debits with transactional reasons (`PURCHASE_EARNED`, `CHECKOUT_REDEEMED`, `ADMIN_ADJUSTMENT`, `REFUND`).
* **`audit_logs`:** System-wide traceability recording actor ID, action type, entity type, entity ID, and previous/new JSON snapshots.
* **`wishlist_items`:** Customer sneaker favorites.

### 5.3 Deprecated & Dropped Tables (Database Cleanup)
The initial prototyping schema contained 19 unused tables which were audited and safely dropped after verifying zero dependencies:
* **Procurement:** `suppliers`, `purchase_orders`, `purchase_order_items`.
* **Shipment & Carrier:** `shipments`, `shipment_items`, `shipping_methods`.
* **Returns & Refunds:** `returns`, `return_items`, `refunds`.
* **Unused RFID Overhead Batching:** `rfid_readers`, `rfid_read_events`, `rfid_inventory_counts`, `rfid_inventory_count_items`.
* **Deprecated Promos & Legacy Payment:** `coupons`, `coupon_redemptions`, `idempotency_keys`, `saved_payment_methods`, `payment_transactions`, `inventory_movements`, `reviews`.

---

## 6. Main Functionalities

### 6.1 Customer Storefront & Catalog
* **Dynamic Search & Multi-Faceted Filters:** Filter by Category (Basketball, Lifestyle, Running, Skate, Classic), Brand, Size (US 5 - 13), Color, Price Range, and Trade-In condition.
* **Interactive Product Details (PDP):** Real-time stock status per size, high-resolution gallery, condition badges, and instant calculation of points earned upon purchase.
* **Persistent Cart & Checkout:** Cart items stored in PostgreSQL for authenticated accounts, supporting instant quantity modifications and subtotal computations.
* **Loyalty Points Redemption Slider:** Interactive checkout slider allowing customers to redeem their accumulated points (up to 50% discount) with real-time recalculation of Stripe checkout totals.
* **Order Tracking & Active Purchases ("Mis Compras"):** Real-time progress bar displaying order fulfillment status (`pending`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`).
* **Public Digital Passport (`/passport/[uid]`):** Cryptographic authenticity certificate displaying the verified sneaker specs, serial number, factory chip UID, binding date, and authenticity seal. **Protected by business rule:** Gated until the physical order status is marked as `delivered`.
* **In-Store Trade-In Estimator (`/trade-in`):** Interactive calculator allowing users to select sneaker models and wear condition (Deadstock, 9/10, 8/10, 7/10) to obtain an estimated trade-in quote with a +5% store credit bonus. Features clear disclaimers that appraisal occurs in the SLP store.

### 6.2 Administrative Control Center (`/admin`)
* **Catalog & Product Management:** Add and edit sneakers, upload high-resolution photos directly to the Supabase CDN, configure sizes, prices, and trade-in flags.
* **Order Dispatch & Physical Fulfillment (`/admin/orders`, `/admin/orders/deliver`):** Process orders, inspect buyer details, and bind physical shoes to customer orders.
* **RFID / NFC Assignment Hub (`/admin/rfid`):**
  * **Register New Pair:** Select a sneaker model or pending order, scan an NFC tag via Web NFC or USB reader, and confirm assignment.
  * **Live Availability Validation:** Immediately rejects and visually alerts the admin if a card is already active on another sneaker or in the blacklist.
  * **Reverse Authenticity Verifier:** Scans any returned or traded-in sneaker to inspect its digital passport, original buyer, and authenticity status.
  * **Blacklist / Decommissioning History:** Audited log of lost, stolen, or damaged tags.
* **Points Administration (`/admin/points`):**
  * Search customer profiles by name or email.
  * View current loyalty balance and historical transactions.
  * Adjust points manually with mandatory administrative reason logging.

---

## 7. Security Mechanisms

### 7.1 Cryptographic & Hardware Anti-Fraud
* **Inmutable Hardware UIDs:** Relies on factory-burned 13.56 MHz ISO/IEC 14443A chips that cannot be duplicated or overwritten with standard NFC writers.
* **Single Active Tag Invariant:** Database and server-action checks reject attempts to bind an RFID UID that is already assigned to an active inventory unit.
* **Passport Delivery Gate:** A customer cannot view or share their sneaker's Digital Passport until the store admin marks the order as physically `delivered`, preventing tag-cloning before the buyer receives the shoes.
* **Permanent Revocation Blacklist:** Any chip flagged as lost, stolen, or replaced is permanently marked as `deactivated` in the database. Any future scan triggers an immediate red **ALERTA ANTIFRAUDE** banner.

### 7.2 Transactional & Financial Security
* **Idempotency Keys (`UUID v4`):** Checkout actions generate and pass an idempotency key to prevent double charges on slow networks or multiple clicks.
* **Stripe Webhook Signature Verification:** All incoming payment webhooks are verified using `stripe.webhooks.constructEvent(body, signature, secret)` to prevent forged payment payloads.
* **Webhook Replay Protection:** Webhook events are logged in `payment_webhook_events` with a unique constraint on `(provider, event_id)`. Re-sent webhooks are discarded.
* **Anti-Overselling Concurrency:** Stock reservations are executed with conditional PostgreSQL check constraints (`CHECK (on_hand >= reserved)`). If two buyers attempt to purchase the last pair simultaneously, the second transaction is safely rolled back.

### 7.3 Data Access & Authentication
* **Row Level Security (RLS):** Supabase database policies ensure customers can only read and write their own profile, cart, addresses, and orders.
* **Server-Side RBAC (`verifyAdmin`):** Every administrative Server Action checks the authenticated user's role against the `profiles` table. Unauthorized requests are aborted before touching data.

---

## 8. RFID/Real Sales Implementation

### 8.1 Hardware Protocol & Specifications
* **Standard:** ISO/IEC 14443A (Type A NFC HF).
* **Frequency:** 13.56 MHz.
* **Format:** 24-character hexadecimal EPC/UID padding (`000000000000...`).
* **Reading Mechanisms:**
  * **Native Web NFC:** Chromium browsers on Android devices (`window.NDEFReader`).
  * **USB HID Hardware Scanners:** Desktop/Laptop readers operating in keyboard-emulation mode with automated Enter-key capture.

### 8.2 Physical Pairing & Sales Workflow
```mermaid
sequenceDiagram
  autonumber
  actor Customer as Cliente
  participant Web as Tienda Web
  actor Admin as Bodeguero / Admin
  participant App as Panel /admin/rfid
  participant DB as Base de Datos

  Customer->>Web: Compra Sneaker (Talla US 10)
  Web->>DB: Orden 'paid', Stock 'reserved'
  Note over Admin,App: Preparación en Bodega SLP
  Admin->>App: Selecciona Pedido Pendiente
  Admin->>App: Acerca chip NFC del par físico
  App->>DB: checkRfidTagAvailability(UID)
  alt Tarjeta Ya Asignada o Revocada
    DB-->>App: { available: false, error: "TARJETA RECHAZADA..." }
    App-->>Admin: Banner Rojo "Vinculación Bloqueada"
  else Tarjeta Libre
    DB-->>App: { available: true }
    Admin->>App: Clic "Confirmar Vinculación"
    App->>DB: assignNewRfidTag()
    DB->>DB: Genera Serie URB-XXXX, Asigna Tag, Emite Pasaporte
    App-->>Admin: "Vinculación Confirmada"
  end
  Admin->>Web: Entrega / Despacho a Cliente
  Web->>DB: Orden 'delivered'
  Customer->>Web: Accede a /passport/[uid] (Certificado Activo)
```

---

## 9. UI/UX Decisions

### 9.1 Cyber-Brutalist Aesthetic
The user interface avoids bland corporate templates in favor of a **high-end Cyber-Brutalist streetwear aesthetic**:
* **Color Palette:** Curated deep black background (`#0c0c0c`, `#050505`), cold border accents (`#262626`), vibrant cyan (`#44c2cf`) for primary actions, emerald (`#34d399`) for verified authentic elements, and crimson (`#ef4444`) for fraud alerts.
* **Typography:** Modern industrial grotesque headings paired with technical monospace labels (`font-mono`) for UIDs, serial numbers, and transaction IDs.
* **Micro-Animations & Feedback:** Subtle hover glows, scanning pulses, progress bars, and celebration confetti on successful checkout.

### 9.2 Mobile-First Responsiveness
* Designed ground-up for smartphones: touch-friendly minimum 44px tap targets, horizontally scrollable tabs, drawer-style cart, and responsive data tables with pagination.
* Desktop screens scale gracefully to multi-column analytical dashboards without horizontal overflow.

### 9.3 Administrative Usability
* Elimination of non-functional placeholder buttons or confusing dummy test simulators.
* Clear visual alerts displaying the exact model, size, and physical serial number whenever an RFID tag is rejected.

---

## 10. Development Process

### 10.1 Methodology
The project was executed through an agile, pair-programming methodology structured into iterative sprints:

1. **Foundational Architecture:** Database schema definition in PostgreSQL, Supabase integration, and Prisma 8 contract configuration.
2. **Catalog & Core E-Commerce:** Category navigation, faceted search, responsive product display cards, and database-backed cart.
3. **Checkout & Stripe Integration:** End-to-end payment flow, idempotency keys, and webhook replay protection.
4. **RFID Hardware Subsystem:** Web NFC integration, USB keyboard emulation, reverse authenticity verification, and Digital Passport viewer.
5. **Trade-In & Circular Economy Module:** In-store trade-in valuation engine with a 5% store credit bonus and SLP store policy constraints.
6. **Loyalty Points Engine:** Points ledger, transactional balance tracking, customer checkout slider, and administrative points adjustment.
7. **Administrative Refinement & Audit:** Table pagination, responsive mobile layouts, RFID visual alert hardening, and removal of test simulators.

---

## 11. Limitations and Future Improvements

### 11.1 Current Limitations
* **Web NFC Browser Constraints:** The native Web NFC API is supported primarily on Chromium browsers on Android. iOS Safari requires USB reader hardware or companion native app integration.
* **Single Physical Flagship:** Trade-in physical inspections are currently limited to the San Luis Potosí boutique.
* **Points Redemption Cap:** Fixed ceiling of 50% discount per transaction to ensure healthy retail margins.

### 11.2 Future Roadmap
1. **Native iOS & Android Companion App:** Implement React Native with `react-native-nfc-manager` for native Apple CoreNFC reading capabilities.
2. **AI-Assisted Computer Vision Appraisal:** Allow customers to submit photos of their trade-in sneakers for pre-grading before visiting the SLP store.
3. **Multi-Store Expansion:** Scale inventory level tracking across regional warehouse hubs in CDMX, Guadalajara, and Monterrey.
4. **Peer-to-Peer Passport Transfer:** Enable sneaker owners to digitally transfer the verified ownership of their Digital Passport when reselling their pairs to other collectors.
