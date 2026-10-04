-- =============================================================================
--  URBIKO SNEAKERS — ESQUEMA DE BASE DE DATOS (Supabase / PostgreSQL 15+)
--  Archivo 1 de 3: estructura (tablas, índices, funciones, triggers, RLS)
--
--  Cómo ejecutarlo:
--    Supabase Dashboard → SQL Editor → New query → pegar TODO el archivo → Run
--    (Se ejecuta dentro de una transacción: o se crea todo, o no se crea nada.)
--
--  Convenciones de diseño:
--    * PK uuid (gen_random_uuid) salvo tablas de alto volumen (bigint identity).
--    * Dinero en CENTAVOS (integer) + moneda ISO-4217 → sin errores de redondeo,
--      y es el formato que usan las pasarelas (Stripe, Mercado Pago, Openpay...).
--    * Estados con text + CHECK (NO enums nativos: Prisma Next `contract infer`
--      no los soporta).
--    * Sin columnas tipo arreglo (text[]): Prisma Next las rechaza → tablas puente.
--    * Usuarios gestionados por Supabase Auth (auth.users) + tabla public.profiles.
--    * RLS activado en TODAS las tablas. El backend (Next.js + Prisma, conectado
--      con el usuario `postgres`) es dueño de las tablas y no está sujeto a RLS;
--      las políticas protegen el acceso directo con la anon key / JWT de usuario.
-- =============================================================================

begin;

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- 0. FUNCIONES UTILITARIAS
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- =============================================================================
-- 1. USUARIOS
-- =============================================================================

-- Perfil 1:1 con auth.users (Supabase Auth guarda email, password hash, OAuth...)
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  email              text not null,
  first_name         text,
  last_name          text,
  phone              text,
  avatar_path        text,                         -- ruta en bucket "avatars"
  role               text not null default 'customer'
                       check (role in ('customer', 'staff', 'admin')),
  birth_date         date,
  preferred_size_us  numeric(4,1) check (preferred_size_us between 1 and 20),
  marketing_opt_in   boolean not null default false,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create unique index profiles_email_lower_key on public.profiles (lower(email));

create table public.addresses (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id) on delete cascade,
  label                text,                        -- "Casa", "Oficina"
  recipient_name       text not null,
  phone                text not null,
  street               text not null,
  exterior_number      text not null,
  interior_number      text,
  neighborhood         text not null,               -- colonia
  city                 text not null,
  state                text not null,
  postal_code          text not null check (postal_code ~ '^[0-9]{5}$'),
  country_code         char(2) not null default 'MX',
  delivery_notes       text,                        -- entre calles / referencias
  is_default_shipping  boolean not null default false,
  is_default_billing   boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index addresses_user_id_idx on public.addresses (user_id);
create unique index addresses_one_default_shipping
  on public.addresses (user_id) where is_default_shipping;
create unique index addresses_one_default_billing
  on public.addresses (user_id) where is_default_billing;


-- =============================================================================
-- 2. CATÁLOGO
-- =============================================================================

create table public.brands (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description  text,
  logo_path    text,                                -- bucket "brand-assets"
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  parent_id    uuid references public.categories (id) on delete set null,
  name         text not null,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description  text,
  image_path   text,
  sort_order   integer not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index categories_parent_id_idx on public.categories (parent_id);

-- Modelo de sneaker (ej. "Nike Dunk Low Panda")
create table public.products (
  id                      uuid primary key default gen_random_uuid(),
  brand_id                uuid not null references public.brands (id) on delete restrict,
  category_id             uuid not null references public.categories (id) on delete restrict,
  name                    text not null,
  slug                    text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  style_code              text,                     -- código del fabricante (ej. DD1391-100)
  short_description       text,
  description             text,
  gender                  text not null default 'unisex'
                            check (gender in ('men', 'women', 'unisex', 'kids')),
  material                text,
  base_price_cents        integer not null check (base_price_cents >= 0),
  compare_at_price_cents  integer check (compare_at_price_cents >= 0),  -- precio "antes"
  currency                char(3) not null default 'MXN',
  release_date            date,
  status                  text not null default 'draft'
                            check (status in ('draft', 'active', 'archived')),
  is_featured             boolean not null default false,
  meta_title              text,
  meta_description        text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index products_brand_id_idx    on public.products (brand_id);
create index products_category_id_idx on public.products (category_id);
create index products_status_idx      on public.products (status, is_featured);
create index products_name_lower_idx  on public.products (lower(name));

-- Variante vendible = SKU (color + talla)
create table public.product_variants (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  sku           text not null unique,
  gtin          text unique,                        -- UPC/EAN del código de barras
  color_name    text not null,
  color_hex     char(7) check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  size_us       numeric(4,1) not null check (size_us > 0),
  size_mx       numeric(4,1),
  size_eu       numeric(4,1),
  price_cents   integer check (price_cents >= 0),   -- NULL = usa base_price_cents
  weight_grams  integer check (weight_grams > 0),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (product_id, color_name, size_us)
);
create index product_variants_product_id_idx on public.product_variants (product_id);

create table public.product_images (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  color_name    text,                               -- NULL = aplica a todos los colores
  storage_path  text not null,                      -- ruta en bucket "product-images"
  alt_text      text,
  sort_order    integer not null default 0,
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now()
);
create index product_images_product_id_idx on public.product_images (product_id, sort_order);
create unique index product_images_one_primary
  on public.product_images (product_id) where is_primary;

create table public.collections (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description  text,
  banner_path  text,
  starts_at    timestamptz,
  ends_at      timestamptz,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table public.collection_products (
  collection_id  uuid not null references public.collections (id) on delete cascade,
  product_id     uuid not null references public.products (id) on delete cascade,
  sort_order     integer not null default 0,
  primary key (collection_id, product_id)
);
create index collection_products_product_id_idx on public.collection_products (product_id);

create table public.wishlist_items (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index wishlist_items_product_id_idx on public.wishlist_items (product_id);


-- =============================================================================
-- 3. UBICACIONES E INVENTARIO
-- =============================================================================

create table public.locations (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,               -- "ALM-01", "TDA-CENTRO"
  name          text not null,
  type          text not null check (type in ('warehouse', 'store')),
  street        text,
  city          text,
  state         text,
  postal_code   text,
  country_code  char(2) not null default 'MX',
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Existencias agregadas por SKU y ubicación.
-- Los CHECK evitan sobreventa incluso con concurrencia:
--   UPDATE ... SET reserved = reserved + n  falla si reserved > on_hand.
create table public.inventory_levels (
  variant_id     uuid not null references public.product_variants (id) on delete cascade,
  location_id    uuid not null references public.locations (id) on delete cascade,
  on_hand        integer not null default 0 check (on_hand >= 0),
  reserved       integer not null default 0 check (reserved >= 0),
  reorder_point  integer not null default 0 check (reorder_point >= 0),
  updated_at     timestamptz not null default now(),
  primary key (variant_id, location_id),
  check (reserved <= on_hand)
);
create index inventory_levels_location_id_idx on public.inventory_levels (location_id);


-- =============================================================================
-- 4. PROVEEDORES Y COMPRAS (reabastecimiento)
-- =============================================================================

create table public.suppliers (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  contact_name   text,
  email          text,
  phone          text,
  tax_id         text,                              -- RFC
  address        text,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.purchase_orders (
  id               uuid primary key default gen_random_uuid(),
  po_number        bigint generated by default as identity (start with 1001) unique,
  supplier_id      uuid not null references public.suppliers (id) on delete restrict,
  location_id      uuid not null references public.locations (id) on delete restrict,
  status           text not null default 'draft'
                     check (status in ('draft', 'ordered', 'partially_received',
                                       'received', 'cancelled')),
  currency         char(3) not null default 'MXN',
  subtotal_cents   integer not null default 0 check (subtotal_cents >= 0),
  tax_cents        integer not null default 0 check (tax_cents >= 0),
  total_cents      integer not null default 0 check (total_cents >= 0),
  ordered_at       timestamptz,
  expected_at      date,
  received_at      timestamptz,
  notes            text,
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index purchase_orders_supplier_id_idx on public.purchase_orders (supplier_id);
create index purchase_orders_location_id_idx on public.purchase_orders (location_id);

create table public.purchase_order_items (
  id                 uuid primary key default gen_random_uuid(),
  purchase_order_id  uuid not null references public.purchase_orders (id) on delete cascade,
  variant_id         uuid not null references public.product_variants (id) on delete restrict,
  quantity_ordered   integer not null check (quantity_ordered > 0),
  quantity_received  integer not null default 0 check (quantity_received >= 0),
  unit_cost_cents    integer not null check (unit_cost_cents >= 0),
  created_at         timestamptz not null default now(),
  unique (purchase_order_id, variant_id),
  check (quantity_received <= quantity_ordered)
);
create index purchase_order_items_variant_id_idx on public.purchase_order_items (variant_id);


-- =============================================================================
-- 5. RFID — unidades físicas, tags, lectores y lecturas
-- =============================================================================

-- Cada PAR físico de sneakers (lo que realmente lleva el tag RFID)
create table public.inventory_units (
  id                      uuid primary key default gen_random_uuid(),
  variant_id              uuid not null references public.product_variants (id) on delete restrict,
  location_id             uuid references public.locations (id) on delete set null,
  serial_number           text not null unique,
  status                  text not null default 'in_stock'
                            check (status in ('in_transit', 'in_stock', 'reserved', 'sold',
                                              'shipped', 'delivered', 'returned',
                                              'damaged', 'lost')),
  purchase_order_item_id  uuid references public.purchase_order_items (id) on delete set null,
  received_at             timestamptz,
  sold_at                 timestamptz,
  last_seen_at            timestamptz,              -- última lectura RFID
  last_seen_reader_id     uuid,                     -- FK se agrega abajo
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index inventory_units_variant_status_idx on public.inventory_units (variant_id, status);
create index inventory_units_location_status_idx on public.inventory_units (location_id, status);
create index inventory_units_po_item_idx on public.inventory_units (purchase_order_item_id);

-- Tag RFID (EPC Gen2 UHF). Un tag se puede reemplazar si se daña:
-- se permite historial, pero solo UN tag activo por unidad.
create table public.rfid_tags (
  id              uuid primary key default gen_random_uuid(),
  epc             text not null unique check (epc ~ '^[0-9A-F]{24,64}$'),  -- hex en mayúsculas
  tid             text unique,                      -- ID de fábrica del chip (no reescribible)
  protocol        text not null default 'EPC_GEN2_UHF'
                    check (protocol in ('EPC_GEN2_UHF', 'NFC_HF', 'LF')),
  unit_id         uuid references public.inventory_units (id) on delete set null,
  status          text not null default 'unassigned'
                    check (status in ('unassigned', 'active', 'deactivated', 'damaged', 'lost')),
  encoded_at      timestamptz,
  assigned_at     timestamptz,
  deactivated_at  timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (status <> 'active' or unit_id is not null)
);
create unique index rfid_tags_one_active_per_unit
  on public.rfid_tags (unit_id) where status = 'active';

create table public.rfid_readers (
  id             uuid primary key default gen_random_uuid(),
  location_id    uuid not null references public.locations (id) on delete restrict,
  name           text not null,
  serial_number  text not null unique,
  reader_type    text not null check (reader_type in ('fixed', 'handheld', 'gate', 'pos')),
  zone           text,                              -- "entrada", "almacén", "caja"
  ip_address     text,
  api_key_hash   text,                              -- hash del token con el que el lector llama a la API
  is_active      boolean not null default true,
  last_seen_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index rfid_readers_location_id_idx on public.rfid_readers (location_id);

alter table public.inventory_units
  add constraint inventory_units_last_seen_reader_fkey
  foreign key (last_seen_reader_id) references public.rfid_readers (id) on delete set null;

-- Lecturas crudas (alto volumen → bigint identity)
create table public.rfid_read_events (
  id           bigint generated always as identity primary key,
  reader_id    uuid not null references public.rfid_readers (id) on delete cascade,
  tag_id       uuid references public.rfid_tags (id) on delete set null,  -- NULL = EPC desconocido
  epc          text not null,
  antenna      smallint,
  rssi         numeric(6,2),
  event_type   text not null default 'read'
                 check (event_type in ('read', 'enter', 'exit', 'inventory_count',
                                       'checkout', 'alarm')),
  read_at      timestamptz not null,
  processed    boolean not null default false,
  created_at   timestamptz not null default now()
);
create index rfid_read_events_epc_idx on public.rfid_read_events (epc, read_at desc);
create index rfid_read_events_reader_idx on public.rfid_read_events (reader_id, read_at desc);
create index rfid_read_events_tag_idx on public.rfid_read_events (tag_id);
create index rfid_read_events_unprocessed_idx
  on public.rfid_read_events (read_at) where not processed;

-- Conteos de inventario cíclicos con lector RFID
create table public.rfid_inventory_counts (
  id              uuid primary key default gen_random_uuid(),
  location_id     uuid not null references public.locations (id) on delete restrict,
  status          text not null default 'in_progress'
                    check (status in ('in_progress', 'completed', 'cancelled')),
  expected_units  integer not null default 0,
  scanned_units   integer not null default 0,
  notes           text,
  started_by      uuid references public.profiles (id) on delete set null,
  started_at      timestamptz not null default now(),
  completed_at    timestamptz
);
create index rfid_inventory_counts_location_idx on public.rfid_inventory_counts (location_id);

create table public.rfid_inventory_count_items (
  count_id     uuid not null references public.rfid_inventory_counts (id) on delete cascade,
  unit_id      uuid not null references public.inventory_units (id) on delete cascade,
  result       text not null check (result in ('found', 'missing', 'unexpected')),
  scanned_at   timestamptz,
  primary key (count_id, unit_id)
);
create index rfid_inventory_count_items_unit_idx on public.rfid_inventory_count_items (unit_id);


-- =============================================================================
-- 6. PROMOCIONES
-- =============================================================================

create table public.coupons (
  id                    uuid primary key default gen_random_uuid(),
  code                  text not null unique check (code = upper(code)),
  description           text,
  discount_type         text not null
                          check (discount_type in ('percentage', 'fixed_amount', 'free_shipping')),
  discount_value        integer not null default 0 check (discount_value >= 0),  -- % o centavos
  min_subtotal_cents    integer not null default 0 check (min_subtotal_cents >= 0),
  max_discount_cents    integer check (max_discount_cents >= 0),
  usage_limit           integer check (usage_limit > 0),
  usage_limit_per_user  integer check (usage_limit_per_user > 0),
  times_used            integer not null default 0 check (times_used >= 0),
  starts_at             timestamptz,
  ends_at               timestamptz,
  is_active             boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  check (discount_type <> 'percentage' or discount_value between 1 and 100)
);


-- =============================================================================
-- 7. CARRITO
-- =============================================================================

create table public.carts (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.profiles (id) on delete cascade,
  session_token  text unique,                       -- carrito de invitado (cookie)
  status         text not null default 'active'
                   check (status in ('active', 'converted', 'abandoned', 'merged')),
  currency       char(3) not null default 'MXN',
  coupon_id      uuid references public.coupons (id) on delete set null,
  expires_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (user_id is not null or session_token is not null)
);
create unique index carts_one_active_per_user
  on public.carts (user_id) where status = 'active' and user_id is not null;
create index carts_coupon_id_idx on public.carts (coupon_id);

create table public.cart_items (
  id                uuid primary key default gen_random_uuid(),
  cart_id           uuid not null references public.carts (id) on delete cascade,
  variant_id        uuid not null references public.product_variants (id) on delete cascade,
  quantity          integer not null check (quantity between 1 and 10),
  unit_price_cents  integer not null check (unit_price_cents >= 0),  -- precio al agregar
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create index cart_items_variant_id_idx on public.cart_items (variant_id);


-- =============================================================================
-- 8. CHECKOUT IDEMPOTENTE + RESERVAS DE INVENTARIO
-- =============================================================================
-- Flujo: el cliente genera un idempotency_key (UUID) al pulsar "Pagar".
-- Si el request se repite (doble clic, reintento de red), el UNIQUE impide
-- crear una segunda sesión/orden/cobro; el servidor devuelve la existente.

create table public.checkout_sessions (
  id                uuid primary key default gen_random_uuid(),
  idempotency_key   text not null unique,
  request_hash      text not null,                  -- hash del contenido del carrito
  cart_id           uuid references public.carts (id) on delete set null,
  user_id           uuid references public.profiles (id) on delete set null,
  status            text not null default 'open'
                      check (status in ('open', 'processing', 'completed',
                                        'expired', 'cancelled', 'failed')),
  currency          char(3) not null default 'MXN',
  subtotal_cents    integer not null check (subtotal_cents >= 0),
  discount_cents    integer not null default 0 check (discount_cents >= 0),
  shipping_cents    integer not null default 0 check (shipping_cents >= 0),
  total_cents       integer not null check (total_cents >= 0),
  expires_at        timestamptz not null default (now() + interval '15 minutes'),
  completed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index checkout_sessions_cart_id_idx on public.checkout_sessions (cart_id);
create index checkout_sessions_user_id_idx on public.checkout_sessions (user_id);
create index checkout_sessions_open_expiry_idx
  on public.checkout_sessions (expires_at) where status in ('open', 'processing');

create table public.inventory_reservations (
  id                   uuid primary key default gen_random_uuid(),
  checkout_session_id  uuid not null references public.checkout_sessions (id) on delete cascade,
  variant_id           uuid not null references public.product_variants (id) on delete restrict,
  location_id          uuid not null references public.locations (id) on delete restrict,
  quantity             integer not null check (quantity > 0),
  status               text not null default 'active'
                         check (status in ('active', 'committed', 'released', 'expired')),
  expires_at           timestamptz not null,
  released_at          timestamptz,
  created_at           timestamptz not null default now(),
  unique (checkout_session_id, variant_id, location_id)
);
create index inventory_reservations_variant_idx
  on public.inventory_reservations (variant_id, location_id) where status = 'active';


-- =============================================================================
-- 9. ENVÍOS (catálogo de métodos)
-- =============================================================================

create table public.shipping_methods (
  id                  uuid primary key default gen_random_uuid(),
  code                text not null unique,
  name                text not null,
  carrier             text,                         -- DHL, Estafeta, FedEx...
  price_cents         integer not null check (price_cents >= 0),
  free_over_cents     integer check (free_over_cents >= 0),
  estimated_days_min  smallint,
  estimated_days_max  smallint,
  is_pickup           boolean not null default false,  -- recoger en tienda
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);


-- =============================================================================
-- 10. PEDIDOS / ÓRDENES DE VENTA
-- =============================================================================

create table public.orders (
  id                   uuid primary key default gen_random_uuid(),
  order_number         bigint generated by default as identity (start with 100001) unique,
  user_id              uuid references public.profiles (id) on delete set null,
  checkout_session_id  uuid unique references public.checkout_sessions (id) on delete set null,
  customer_email       text not null,
  customer_phone       text,
  status               text not null default 'pending_payment'
                         check (status in ('pending_payment', 'paid', 'processing',
                                           'ready_for_pickup', 'shipped', 'delivered',
                                           'cancelled', 'expired', 'refunded',
                                           'partially_refunded')),
  payment_status       text not null default 'unpaid'
                         check (payment_status in ('unpaid', 'pending', 'authorized', 'paid',
                                                   'failed', 'partially_refunded', 'refunded')),
  fulfillment_status   text not null default 'unfulfilled'
                         check (fulfillment_status in ('unfulfilled', 'partially_fulfilled',
                                                       'fulfilled', 'returned')),
  currency             char(3) not null default 'MXN',
  subtotal_cents       integer not null check (subtotal_cents >= 0),
  discount_cents       integer not null default 0 check (discount_cents >= 0),
  shipping_cents       integer not null default 0 check (shipping_cents >= 0),
  tax_cents            integer not null default 0 check (tax_cents >= 0),  -- IVA incluido (informativo)
  total_cents          integer not null check (total_cents >= 0),
  coupon_id            uuid references public.coupons (id) on delete set null,
  shipping_method_id   uuid references public.shipping_methods (id) on delete set null,
  shipping_address     jsonb,                       -- snapshot de la dirección al comprar
  billing_address      jsonb,
  customer_notes       text,
  placed_at            timestamptz not null default now(),
  paid_at              timestamptz,
  cancelled_at         timestamptz,
  cancel_reason        text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (total_cents = subtotal_cents - discount_cents + shipping_cents)
);
create index orders_user_id_idx on public.orders (user_id, placed_at desc);
create index orders_status_idx on public.orders (status, placed_at desc);
create index orders_coupon_id_idx on public.orders (coupon_id);
create index orders_shipping_method_id_idx on public.orders (shipping_method_id);

create table public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  variant_id        uuid references public.product_variants (id) on delete set null,
  -- snapshot del producto (el catálogo puede cambiar después de la compra)
  product_name      text not null,
  sku               text not null,
  color_name        text,
  size_us           numeric(4,1),
  image_path        text,
  unit_price_cents  integer not null check (unit_price_cents >= 0),
  quantity          integer not null check (quantity > 0),
  discount_cents    integer not null default 0 check (discount_cents >= 0),
  total_cents       integer not null check (total_cents >= 0),
  created_at        timestamptz not null default now(),
  check (total_cents = unit_price_cents * quantity - discount_cents)
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_variant_id_idx on public.order_items (variant_id);

-- Qué par físico (RFID) se entregó en cada línea → trazabilidad y autenticidad
create table public.order_item_units (
  order_item_id  uuid not null references public.order_items (id) on delete cascade,
  unit_id        uuid not null references public.inventory_units (id) on delete restrict,
  assigned_at    timestamptz not null default now(),
  primary key (order_item_id, unit_id)
);
create index order_item_units_unit_id_idx on public.order_item_units (unit_id);

create table public.order_status_history (
  id           bigint generated always as identity primary key,
  order_id     uuid not null references public.orders (id) on delete cascade,
  from_status  text,
  to_status    text not null,
  note         text,
  changed_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table public.coupon_redemptions (
  id              uuid primary key default gen_random_uuid(),
  coupon_id       uuid not null references public.coupons (id) on delete restrict,
  user_id         uuid references public.profiles (id) on delete set null,
  order_id        uuid not null unique references public.orders (id) on delete cascade,
  discount_cents  integer not null check (discount_cents >= 0),
  redeemed_at     timestamptz not null default now()
);
create index coupon_redemptions_coupon_user_idx on public.coupon_redemptions (coupon_id, user_id);

create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid not null references public.products (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  order_item_id  uuid references public.order_items (id) on delete set null,  -- compra verificada
  rating         smallint not null check (rating between 1 and 5),
  title          text,
  body           text,
  status         text not null default 'pending'
                   check (status in ('pending', 'approved', 'rejected')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_product_status_idx on public.reviews (product_id, status);
create index reviews_user_id_idx on public.reviews (user_id);
create index reviews_order_item_id_idx on public.reviews (order_item_id);


-- =============================================================================
-- 11. PAGOS (agnóstico de pasarela: Stripe / Mercado Pago / PayPal / Openpay...)
-- =============================================================================
-- NUNCA se guardan números de tarjeta ni CVV (PCI-DSS). Solo tokens/IDs de la
-- pasarela y datos de despliegue (marca, últimos 4).

create table public.saved_payment_methods (
  id                          uuid primary key default gen_random_uuid(),
  user_id                     uuid not null references public.profiles (id) on delete cascade,
  provider                    text not null,
  provider_customer_id        text not null,
  provider_payment_method_id  text not null,
  type                        text not null check (type in ('card', 'wallet', 'bank_account')),
  card_brand                  text,
  card_last4                  char(4),
  exp_month                   smallint check (exp_month between 1 and 12),
  exp_year                    smallint,
  is_default                  boolean not null default false,
  created_at                  timestamptz not null default now(),
  unique (provider, provider_payment_method_id)
);
create index saved_payment_methods_user_idx on public.saved_payment_methods (user_id);
create unique index saved_payment_methods_one_default
  on public.saved_payment_methods (user_id) where is_default;

-- Intención de pago (1 orden puede tener varios intentos; solo 1 exitoso)
create table public.payments (
  id                    uuid primary key default gen_random_uuid(),
  order_id              uuid not null references public.orders (id) on delete restrict,
  provider              text not null
                          check (provider in ('stripe', 'mercadopago', 'paypal', 'openpay',
                                              'conekta', 'clip', 'manual')),
  idempotency_key       text not null unique,       -- se envía también a la pasarela
  provider_payment_id   text,                       -- payment_intent / preference / charge id
  provider_customer_id  text,
  method_type           text check (method_type in ('card', 'oxxo', 'spei', 'paypal',
                                                    'wallet', 'cash', 'other')),
  card_brand            text,
  card_last4            char(4),
  installments          smallint not null default 1 check (installments >= 1),  -- MSI
  amount_cents          integer not null check (amount_cents > 0),
  amount_refunded_cents integer not null default 0 check (amount_refunded_cents >= 0),
  currency              char(3) not null default 'MXN',
  status                text not null default 'created'
                          check (status in ('created', 'pending', 'requires_action',
                                            'authorized', 'succeeded', 'failed',
                                            'cancelled', 'expired', 'refunded',
                                            'partially_refunded')),
  failure_code          text,
  failure_message       text,
  metadata              jsonb not null default '{}'::jsonb,
  authorized_at         timestamptz,
  succeeded_at          timestamptz,
  failed_at             timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (provider, provider_payment_id),
  check (amount_refunded_cents <= amount_cents)
);
create index payments_order_id_idx on public.payments (order_id);
-- Evita registrar DOS cobros exitosos para la misma orden
create unique index payments_one_successful_per_order
  on public.payments (order_id)
  where status in ('authorized', 'succeeded', 'partially_refunded', 'refunded');

-- Bitácora de cada operación contra la pasarela (auth, captura, reembolso...)
create table public.payment_transactions (
  id                        uuid primary key default gen_random_uuid(),
  payment_id                uuid not null references public.payments (id) on delete cascade,
  type                      text not null
                              check (type in ('authorization', 'capture', 'sale', 'void',
                                              'refund', 'chargeback')),
  status                    text not null check (status in ('pending', 'succeeded', 'failed')),
  amount_cents              integer not null check (amount_cents >= 0),
  provider_transaction_id   text,
  error_code                text,
  error_message             text,
  raw_response              jsonb,
  created_at                timestamptz not null default now(),
  unique (payment_id, provider_transaction_id)
);
create index payment_transactions_payment_idx on public.payment_transactions (payment_id, created_at);

create table public.refunds (
  id                  uuid primary key default gen_random_uuid(),
  payment_id          uuid not null references public.payments (id) on delete restrict,
  order_id            uuid not null references public.orders (id) on delete restrict,
  idempotency_key     text not null unique,
  provider_refund_id  text,
  amount_cents        integer not null check (amount_cents > 0),
  reason              text check (reason in ('requested_by_customer', 'duplicate',
                                             'fraudulent', 'return', 'out_of_stock', 'other')),
  status              text not null default 'pending'
                        check (status in ('pending', 'succeeded', 'failed', 'cancelled')),
  notes               text,
  requested_by        uuid references public.profiles (id) on delete set null,
  processed_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index refunds_payment_id_idx on public.refunds (payment_id);
create index refunds_order_id_idx on public.refunds (order_id);
create unique index refunds_provider_refund_key
  on public.refunds (provider_refund_id) where provider_refund_id is not null;

-- Webhooks recibidos: UNIQUE(provider, event_id) → un evento reenviado por la
-- pasarela se procesa una sola vez.
create table public.payment_webhook_events (
  id               uuid primary key default gen_random_uuid(),
  provider         text not null,
  event_id         text not null,
  event_type       text not null,
  payment_id       uuid references public.payments (id) on delete set null,
  signature_valid  boolean not null,
  payload          jsonb not null,
  status           text not null default 'received'
                     check (status in ('received', 'processing', 'processed', 'failed', 'ignored')),
  attempts         integer not null default 0,
  last_error       text,
  received_at      timestamptz not null default now(),
  processed_at     timestamptz,
  unique (provider, event_id)
);
create index payment_webhook_events_status_idx
  on public.payment_webhook_events (status, received_at) where status in ('received', 'failed');
create index payment_webhook_events_payment_idx on public.payment_webhook_events (payment_id);

-- Idempotencia genérica para endpoints/server actions sensibles
-- (crear orden, cobrar, reembolsar, aplicar cupón...).
-- Patrón: INSERT ... ON CONFLICT (scope, key) DO NOTHING → si ya existía,
-- devolver response_body guardado en lugar de re-ejecutar la operación.
create table public.idempotency_keys (
  id             uuid primary key default gen_random_uuid(),
  scope          text not null,                     -- 'checkout', 'payment', 'refund'...
  key            text not null,
  user_id        uuid references public.profiles (id) on delete cascade,
  request_hash   text not null,                     -- misma key + distinto payload = error 422
  status         text not null default 'in_progress'
                   check (status in ('in_progress', 'completed', 'failed')),
  response_code  integer,
  response_body  jsonb,
  locked_until   timestamptz,
  expires_at     timestamptz not null default (now() + interval '24 hours'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (scope, key)
);
create index idempotency_keys_expires_idx on public.idempotency_keys (expires_at);
create index idempotency_keys_user_idx on public.idempotency_keys (user_id);


-- =============================================================================
-- 12. ENVÍOS Y DEVOLUCIONES
-- =============================================================================

create table public.shipments (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references public.orders (id) on delete cascade,
  origin_location_id  uuid references public.locations (id) on delete set null,
  shipping_method_id  uuid references public.shipping_methods (id) on delete set null,
  carrier             text,
  tracking_number     text,
  tracking_url        text,
  status              text not null default 'pending'
                        check (status in ('pending', 'label_created', 'in_transit',
                                          'out_for_delivery', 'delivered', 'failed',
                                          'returned')),
  shipped_at          timestamptz,
  delivered_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index shipments_order_id_idx on public.shipments (order_id);
create index shipments_origin_location_idx on public.shipments (origin_location_id);
create index shipments_shipping_method_idx on public.shipments (shipping_method_id);
create index shipments_tracking_idx on public.shipments (tracking_number);

create table public.shipment_items (
  shipment_id    uuid not null references public.shipments (id) on delete cascade,
  order_item_id  uuid not null references public.order_items (id) on delete cascade,
  quantity       integer not null check (quantity > 0),
  primary key (shipment_id, order_item_id)
);
create index shipment_items_order_item_idx on public.shipment_items (order_item_id);

create table public.returns (
  id           uuid primary key default gen_random_uuid(),
  rma_number   bigint generated by default as identity (start with 5001) unique,
  order_id     uuid not null references public.orders (id) on delete restrict,
  user_id      uuid references public.profiles (id) on delete set null,
  status       text not null default 'requested'
                 check (status in ('requested', 'approved', 'rejected', 'received',
                                   'refunded', 'closed')),
  reason       text not null,
  notes        text,
  refund_id    uuid references public.refunds (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index returns_order_id_idx on public.returns (order_id);
create index returns_user_id_idx on public.returns (user_id);
create index returns_refund_id_idx on public.returns (refund_id);

create table public.return_items (
  id             uuid primary key default gen_random_uuid(),
  return_id      uuid not null references public.returns (id) on delete cascade,
  order_item_id  uuid not null references public.order_items (id) on delete restrict,
  unit_id        uuid references public.inventory_units (id) on delete set null,  -- verificado por RFID
  quantity       integer not null check (quantity > 0),
  condition      text check (condition in ('new', 'like_new', 'used', 'damaged')),
  restock        boolean not null default false,
  created_at     timestamptz not null default now()
);
create index return_items_return_id_idx on public.return_items (return_id);
create index return_items_order_item_idx on public.return_items (order_item_id);
create index return_items_unit_idx on public.return_items (unit_id);


-- =============================================================================
-- 13. MOVIMIENTOS DE INVENTARIO (kardex) Y AUDITORÍA
-- =============================================================================

create table public.inventory_movements (
  id              bigint generated always as identity primary key,
  variant_id      uuid not null references public.product_variants (id) on delete restrict,
  location_id     uuid not null references public.locations (id) on delete restrict,
  unit_id         uuid references public.inventory_units (id) on delete set null,
  quantity_delta  integer not null check (quantity_delta <> 0),
  reason          text not null
                    check (reason in ('purchase_receipt', 'sale', 'return', 'adjustment',
                                      'transfer_in', 'transfer_out', 'damage',
                                      'rfid_count_correction')),
  order_id            uuid references public.orders (id) on delete set null,
  purchase_order_id   uuid references public.purchase_orders (id) on delete set null,
  return_id           uuid references public.returns (id) on delete set null,
  note            text,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);
create index inventory_movements_variant_loc_idx
  on public.inventory_movements (variant_id, location_id, created_at desc);
create index inventory_movements_unit_idx on public.inventory_movements (unit_id);
create index inventory_movements_order_idx on public.inventory_movements (order_id);
create index inventory_movements_po_idx on public.inventory_movements (purchase_order_id);
create index inventory_movements_return_idx on public.inventory_movements (return_id);

create table public.audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null,
  action       text not null,                       -- 'order.cancel', 'product.update'...
  entity_type  text not null,
  entity_id    text,
  old_data     jsonb,
  new_data     jsonb,
  ip_address   text,
  user_agent   text,
  created_at   timestamptz not null default now()
);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);


-- =============================================================================
-- 14. TRIGGERS Y FUNCIONES DE NEGOCIO
-- =============================================================================

-- updated_at automático en todas las tablas que lo tengan
do $$
declare r record;
begin
  for r in
    select table_name from information_schema.columns
    where table_schema = 'public' and column_name = 'updated_at'
  loop
    execute format(
      'create trigger trg_%1$s_updated_at before update on public.%1$I
         for each row execute function public.set_updated_at()', r.table_name);
  end loop;
end $$;

-- Crear perfil automáticamente cuando alguien se registra en Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, first_name, last_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Historial de estados de la orden
create or replace function public.log_order_status_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, from_status, to_status)
    values (new.id, null, new.status);
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status)
    values (new.id, old.status, new.status);
  end if;
  return new;
end;
$$;

create trigger trg_orders_status_history
  after insert or update of status on public.orders
  for each row execute function public.log_order_status_change();

-- Libera reservas de checkouts vencidos (programable con pg_cron cada minuto
-- o llamable desde el backend). Devuelve cuántas sesiones expiró.
create or replace function public.release_expired_checkouts()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  with expired as (
    update public.checkout_sessions
       set status = 'expired'
     where (status = 'open' and expires_at < now())
        or (status = 'processing' and expires_at < now() - interval '30 minutes')
    returning id
  ),
  released as (
    update public.inventory_reservations r
       set status = 'expired', released_at = now()
      from expired e
     where r.checkout_session_id = e.id
       and r.status = 'active'
    returning r.variant_id, r.location_id, r.quantity
  ),
  restock as (
    update public.inventory_levels il
       set reserved = il.reserved - x.qty
      from (select variant_id, location_id, sum(quantity)::int as qty
              from released group by variant_id, location_id) x
     where il.variant_id = x.variant_id
       and il.location_id = x.location_id
    returning 1
  ),
  expire_orders as (
    update public.orders o
       set status = 'expired'
      from expired e
     where o.checkout_session_id = e.id
       and o.status = 'pending_payment'
    returning 1
  )
  select count(*) into v_count from expired;

  return v_count;
end;
$$;

-- Las funciones no deben ser invocables vía la API pública (PostgREST /rpc)
revoke execute on function public.release_expired_checkouts() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_order_status_change() from public, anon, authenticated;


-- =============================================================================
-- 15. ROW LEVEL SECURITY
-- =============================================================================
-- Se activa en TODAS las tablas. Tablas sin política = acceso denegado para
-- anon/authenticated (pagos, webhooks, idempotencia, RFID, inventario,
-- proveedores, auditoría, cupones) → solo el backend puede tocarlas.

do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end $$;

-- ---------- Catálogo: lectura pública ----------
create policy "catalog_read_brands" on public.brands
  for select to anon, authenticated using (is_active);

create policy "catalog_read_categories" on public.categories
  for select to anon, authenticated using (is_active);

create policy "catalog_read_products" on public.products
  for select to anon, authenticated using (status = 'active');

create policy "catalog_read_variants" on public.product_variants
  for select to anon, authenticated
  using (is_active and exists (
    select 1 from public.products p where p.id = product_id and p.status = 'active'));

create policy "catalog_read_images" on public.product_images
  for select to anon, authenticated
  using (exists (
    select 1 from public.products p where p.id = product_id and p.status = 'active'));

create policy "catalog_read_collections" on public.collections
  for select to anon, authenticated using (is_active);

create policy "catalog_read_collection_products" on public.collection_products
  for select to anon, authenticated using (true);

create policy "catalog_read_shipping_methods" on public.shipping_methods
  for select to anon, authenticated using (is_active);

create policy "catalog_read_approved_reviews" on public.reviews
  for select to anon, authenticated using (status = 'approved');

-- ---------- Datos propios del usuario ----------
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- El usuario NO puede cambiarse el rol ni activarse/desactivarse
revoke update on public.profiles from anon, authenticated;
grant update (first_name, last_name, phone, avatar_path, birth_date,
              preferred_size_us, marketing_opt_in)
  on public.profiles to authenticated;

create policy "addresses_all_own" on public.addresses
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "wishlist_select_own" on public.wishlist_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "wishlist_insert_own" on public.wishlist_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "wishlist_delete_own" on public.wishlist_items
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "reviews_select_own" on public.reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy "reviews_insert_own" on public.reviews
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

create policy "carts_select_own" on public.carts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "cart_items_select_own" on public.cart_items
  for select to authenticated
  using (exists (select 1 from public.carts c
                 where c.id = cart_id and c.user_id = (select auth.uid())));

create policy "orders_select_own" on public.orders
  for select to authenticated using (user_id = (select auth.uid()));
create policy "order_items_select_own" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = (select auth.uid())));
create policy "order_status_history_select_own" on public.order_status_history
  for select to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = (select auth.uid())));
create policy "shipments_select_own" on public.shipments
  for select to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = (select auth.uid())));
create policy "returns_select_own" on public.returns
  for select to authenticated using (user_id = (select auth.uid()));

create policy "saved_payment_methods_select_own" on public.saved_payment_methods
  for select to authenticated using (user_id = (select auth.uid()));

commit;
