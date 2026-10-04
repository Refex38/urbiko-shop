-- =============================================================================
--  URBIKO SNEAKERS — Archivo 3 de 3: DATOS INICIALES (opcional, para desarrollo)
--  Ejecutar DESPUÉS de 01_schema.sql y 02_storage.sql.
--
--  * Precios en centavos MXN (249900 = $2,499.00).
--  * Las imágenes apuntan a rutas del bucket "product-images": sube los archivos
--    de /public/images (sneaker-1.jpg ... sneaker-8.jpg) a la carpeta "seed/".
--  * Los usuarios NO se insertan aquí: créalos en Authentication → Users
--    (el trigger crea su fila en public.profiles automáticamente).
--    Para hacer admin a alguien:
--      update public.profiles set role = 'admin' where email = 'tu@correo.com';
-- =============================================================================

begin;

insert into public.brands (name, slug) values
  ('Nike', 'nike'), ('Jordan', 'jordan'), ('Adidas', 'adidas'), ('Vans', 'vans'),
  ('New Balance', 'new-balance'), ('Puma', 'puma'), ('Converse', 'converse'),
  ('Asics', 'asics');

insert into public.categories (name, slug, sort_order) values
  ('Running', 'running', 1), ('Basketball', 'basketball', 2),
  ('Lifestyle', 'lifestyle', 3), ('Skate', 'skate', 4), ('Classic', 'classic', 5);

insert into public.locations (code, name, type, city, state, postal_code) values
  ('ALM-01', 'Almacén Central', 'warehouse', 'Ciudad de México', 'CDMX', '06000'),
  ('TDA-01', 'Tienda Urbiko Centro', 'store', 'Ciudad de México', 'CDMX', '06000');

insert into public.shipping_methods
  (code, name, carrier, price_cents, free_over_cents, estimated_days_min, estimated_days_max, is_pickup)
values
  ('standard', 'Envío estándar', 'Estafeta', 14900, 199900, 3, 6, false),
  ('express',  'Envío express',  'DHL',      29900, null,   1, 2, false),
  ('pickup',   'Recoger en tienda', null,        0, null,   0, 1, true);

insert into public.coupons (code, description, discount_type, discount_value, min_subtotal_cents, usage_limit_per_user)
values ('BIENVENIDA10', '10% en tu primera compra', 'percentage', 10, 100000, 1);

-- ---------- Productos ----------
insert into public.products
  (brand_id, category_id, name, slug, short_description, gender, base_price_cents, status, is_featured)
select b.id, c.id, v.name, v.slug, v.descr, 'unisex', v.price, 'active', v.featured
from (values
  ('nike',        'running',    'Air Max Pro',       'air-max-pro',       'Zapatilla premium de running con tecnología avanzada de amortiguación.', 249900, true),
  ('jordan',      'basketball', 'Jordan Retro High', 'jordan-retro-high', 'Clásica zapatilla de baloncesto con detalles retro y alta sujeción.',     399900, true),
  ('adidas',      'lifestyle',  'Yeezy Boost',       'yeezy-boost',       'Zapatilla de estilo de vida con un diseño vanguardista y confort extremo.', 499900, true),
  ('vans',        'skate',      'Classic Vans',      'classic-vans',      'Zapatilla icónica de skate con suela de goma waffle.',                    129900, false),
  ('nike',        'lifestyle',  'Nike Dunk Low',     'nike-dunk-low',     'Zapatilla versátil que combina estilo urbano con comodidad diaria.',      279900, true),
  ('new-balance', 'lifestyle',  'New Balance 550',   'new-balance-550',   'Estética de baloncesto vintage reinventada para el día a día.',           229900, false),
  ('adidas',      'running',    'Adidas Ultraboost', 'adidas-ultraboost', 'Rendimiento óptimo para running con retorno de energía inigualable.',     349900, false),
  ('puma',        'running',    'Puma RS-X',         'puma-rs-x',         'Diseño voluminoso y retro con tecnología de amortiguación running.',      219900, false),
  ('converse',    'classic',    'Converse Chuck 70', 'converse-chuck-70', 'El clásico de los clásicos, con lona premium y mayor soporte.',           169900, false),
  ('asics',       'running',    'Asics Gel-Kayano',  'asics-gel-kayano',  'Zapatilla de running de máxima estabilidad para largas distancias.',      319900, false)
) as v(brand, category, name, slug, descr, price, featured)
join public.brands b on b.slug = v.brand
join public.categories c on c.slug = v.category;

-- ---------- Imágenes ----------
insert into public.product_images (product_id, storage_path, alt_text, is_primary)
select p.id, 'seed/' || v.file, p.name, true
from (values
  ('air-max-pro', 'sneaker-1.jpg'), ('jordan-retro-high', 'sneaker-2.jpg'),
  ('yeezy-boost', 'sneaker-3.jpg'), ('classic-vans', 'sneaker-4.jpg'),
  ('nike-dunk-low', 'sneaker-5.jpg'), ('new-balance-550', 'sneaker-6.jpg'),
  ('adidas-ultraboost', 'sneaker-7.jpg'), ('puma-rs-x', 'sneaker-5.jpg'),
  ('converse-chuck-70', 'sneaker-8.jpg'), ('asics-gel-kayano', 'sneaker-3.jpg')
) as v(slug, file)
join public.products p on p.slug = v.slug;

-- ---------- Variantes: tallas US 6 a 12 (medios números) ----------
insert into public.product_variants (product_id, sku, color_name, color_hex, size_us, size_mx, size_eu)
select p.id,
       upper(left(replace(p.slug, '-', ''), 8)) || '-' || lpad((s.size_us * 10)::int::text, 3, '0'),
       c.color_name, c.color_hex,
       s.size_us, s.size_us + 18, s.size_us + 33.5
from public.products p
join (values
  ('air-max-pro', 'Blanco/Negro', '#F5F5F5'), ('jordan-retro-high', 'Chicago', '#C8102E'),
  ('yeezy-boost', 'Zebra', '#E8E8E8'),        ('classic-vans', 'Negro', '#111111'),
  ('nike-dunk-low', 'Panda', '#FFFFFF'),      ('new-balance-550', 'Blanco/Verde', '#2E7D32'),
  ('adidas-ultraboost', 'Core Black', '#1A1A1A'), ('puma-rs-x', 'Multicolor', '#3F51B5'),
  ('converse-chuck-70', 'Parchment', '#EFE6D2'),  ('asics-gel-kayano', 'Azul', '#1565C0')
) as c(slug, color_name, color_hex) on c.slug = p.slug
cross join (select g / 2.0 as size_us from generate_series(12, 24) g) s;

-- ---------- Existencias: 10 pares por talla en el almacén ----------
insert into public.inventory_levels (variant_id, location_id, on_hand)
select v.id, l.id, 10
from public.product_variants v
cross join public.locations l
where l.code = 'ALM-01';

-- ---------- Demo RFID: 3 pares etiquetados de Air Max Pro talla 9 ----------
insert into public.rfid_readers (location_id, name, serial_number, reader_type, zone)
select id, 'Portal entrada almacén', 'RDR-0001', 'gate', 'entrada'
from public.locations where code = 'ALM-01';

insert into public.inventory_units (variant_id, location_id, serial_number, status, received_at)
select v.id, l.id, 'URB-' || v.sku || '-' || lpad(g::text, 4, '0'), 'in_stock', now()
from public.product_variants v
cross join public.locations l
cross join generate_series(1, 3) g
where v.sku = 'AIRMAXPR-090' and l.code = 'ALM-01';

insert into public.rfid_tags (epc, unit_id, status, encoded_at, assigned_at)
select upper(substr(md5(u.id::text), 1, 24)), u.id, 'active', now(), now()
from public.inventory_units u;

commit;
