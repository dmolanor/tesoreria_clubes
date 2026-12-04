-- El tesorero también crea eventos de cobro: es quien opera los cobros en el día a día.
-- Antes solo administración podía, y el tesorero veía la lista de eventos sin el botón de crear.
-- Editar y cancelar eventos siguen siendo solo de administración. Se recrea crear_evento
-- tal como quedó en 20261002000000 (con excepciones de mensualidad), ampliando el rol.

drop policy if exists "Administración crea eventos" on public.eventos_cobro;
create policy "Administración y tesorería crean eventos" on public.eventos_cobro for insert to authenticated
  with check (club_id = any ((select private.clubes_con_rol('{administrativo,tesorero}'))::uuid[]));

drop policy if exists "Administración crea obligaciones" on public.obligaciones;
create policy "Administración y tesorería crean obligaciones" on public.obligaciones for insert to authenticated
  with check (club_id = any ((select private.clubes_con_rol('{administrativo,tesorero}'))::uuid[]));

-- crear_evento aplica la excepción de cada miembro cuando el cobro es una mensualidad.
create or replace function public.crear_evento(
  p_club_id uuid, p_nombre text, p_tipo public.tipo_cobro, p_monto numeric, p_fecha_limite date,
  p_alcance public.alcance_cobro, p_categoria text default null, p_miembro_ids uuid[] default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_evento_id uuid;
  v_obl record;
  v_n int;
begin
  if not private.tiene_rol(p_club_id, '{administrativo,tesorero}') then
    raise exception 'Solo administración o tesorería crean eventos de cobro' using errcode = '42501';
  end if;

  insert into public.eventos_cobro (club_id, nombre, tipo, monto, fecha_limite, alcance, categoria)
  values (p_club_id, p_nombre, p_tipo, p_monto, p_fecha_limite, p_alcance,
          case when p_alcance = 'grupo' then p_categoria end)
  returning id into v_evento_id;

  insert into public.obligaciones (club_id, evento_id, miembro_id, monto, excepcion_aplicada)
  select p_club_id, v_evento_id, m.id, x.monto, x.etiqueta
  from public.miembros m
  cross join lateral private.monto_con_excepcion(p_club_id, m.id, p_monto, p_tipo) x
  where m.club_id = p_club_id and 'jugador' = any (m.roles)
    and case p_alcance
          when 'todos' then m.estado = 'activo'
          when 'grupo' then m.estado = 'activo' and m.categoria = p_categoria
          else m.id = any (coalesce(p_miembro_ids, '{}')) and m.estado <> 'retirado'
        end;
  get diagnostics v_n = row_count;
  if v_n = 0 then
    raise exception 'El alcance elegido no incluye a ningún jugador activo' using errcode = '23514';
  end if;

  for v_obl in select id from public.obligaciones where evento_id = v_evento_id loop
    perform private.aplicar_saldo_a_favor(v_obl.id);
  end loop;
  return v_evento_id;
end;
$$;
