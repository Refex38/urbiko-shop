-- =============================================================================
--  URBIKO SNEAKERS — Archivo 2 de 3: SUPABASE STORAGE (almacenamiento de objetos)
--  Ejecutar DESPUÉS de 01_schema.sql en el SQL Editor.
--
--  En la BD solo se guarda la RUTA del archivo (ej. "nike/dunk-low/1.webp"),
--  nunca el binario. URL pública:
--    https://<project-ref>.supabase.co/storage/v1/object/public/<bucket>/<ruta>
--
--  Buckets:
--    product-images  público  → fotos de sneakers (lo sube el admin vía backend)
--    brand-assets    público  → logos de marcas, banners de colecciones
--    avatars         público  → foto de perfil; cada usuario solo escribe en <uid>/...
--    review-images   público  → fotos en reseñas; cada usuario solo escribe en <uid>/...
--  Las subidas de admin se hacen desde el servidor con la SERVICE_ROLE key
--  (ignora RLS), por eso product-images/brand-assets no tienen políticas de escritura.
-- =============================================================================

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('brand-assets',   'brand-assets',   true, 2097152,
     array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('avatars',        'avatars',        true, 2097152,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('review-images',  'review-images',  true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- ---------- avatars: cada usuario gestiona solo su carpeta <uid>/ ----------
create policy "avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- review-images: igual, carpeta <uid>/ ----------
create policy "review_images_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'review-images'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "review_images_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'review-images'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
