-- Configuración del club: el administrador edita nombre, categorías y logo de su club.
-- Hasta aquí `clubes` era de solo lectura para authenticated.

alter table public.clubes add column if not exists logo_path text;
alter table public.clubes add column if not exists color_acento text not null default 'esmeralda';

alter table public.clubes drop constraint if exists clubes_color_acento_check;
alter table public.clubes add constraint clubes_color_acento_check
  check (color_acento in ('esmeralda', 'cobalto', 'celeste', 'violeta', 'rojo', 'naranja', 'carbon'));

grant update (nombre, categorias, logo_path, color_acento) on public.clubes to authenticated;

drop policy if exists "Administración edita su club" on public.clubes;
create policy "Administración edita su club" on public.clubes for update to authenticated
  using (id = any ((select private.clubes_con_rol('{administrativo}'))::uuid[]))
  with check (id = any ((select private.clubes_con_rol('{administrativo}'))::uuid[]));

-- Logos: bucket público de solo branding. Ruta: {club_id}/logo.{png|jpg|webp}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Logos: lectura pública" on storage.objects;
create policy "Logos: lectura pública" on storage.objects for select to public
  using (bucket_id = 'logos');

drop policy if exists "Logos: administración sube el de su club" on storage.objects;
create policy "Logos: administración sube el de su club" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'logos'
    and private.uuid_o_null((storage.foldername(name))[1]) = any ((select private.clubes_con_rol('{administrativo}'))::uuid[])
  );

drop policy if exists "Logos: administración reemplaza el de su club" on storage.objects;
create policy "Logos: administración reemplaza el de su club" on storage.objects for update to authenticated
  using (
    bucket_id = 'logos'
    and private.uuid_o_null((storage.foldername(name))[1]) = any ((select private.clubes_con_rol('{administrativo}'))::uuid[])
  )
  with check (
    bucket_id = 'logos'
    and private.uuid_o_null((storage.foldername(name))[1]) = any ((select private.clubes_con_rol('{administrativo}'))::uuid[])
  );

drop policy if exists "Logos: administración borra el de su club" on storage.objects;
create policy "Logos: administración borra el de su club" on storage.objects for delete to authenticated
  using (
    bucket_id = 'logos'
    and private.uuid_o_null((storage.foldername(name))[1]) = any ((select private.clubes_con_rol('{administrativo}'))::uuid[])
  );
