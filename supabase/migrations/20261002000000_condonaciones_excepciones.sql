-- Condonaciones no destructivas + excepciones permanentes de mensualidad.
--
-- Antes, condonar hacía `monto = pagado`: el valor original del cobro se perdía y no había
-- forma de condonar una parte, ver el motivo en una columna ni deshacer. Ahora la obligación
-- conserva su monto y la condonación vive en `condonado`: el saldo en todas partes pasa a ser
-- monto - pagado - condonado. Las condonaciones viejas no se tocan (su monto ya quedó reducido
-- y su saldo ya es correcto); su motivo sigue visible desde la bitácora.
--
-- Las excepciones son la versión recurrente (entrenadores y similares): una regla por jugador
-- que solo aplica a mensualidades nuevas. El resto de cobros se sigue ajustando a mano con
-- condonaciones puntuales.

-- ---------- Conndonado en obligaciones ----------

alter table public.obligaciones
  add column if not exists condonado numeric(14, 2) not null default 0,
  add column if not exists motivo_condonacion text,
  add column if not exists condonado_en timestamptz,
  add column if not exists excepcion_aplicada text;

alter table public.obligaciones drop constraint if exists obligaciones_condonado_valido;
alter table public.obligaciones
  add constraint obligaciones_condonado_valido check (condonado >= 0 and condonado <= monto);

-- El estado generado cuenta lo condonado como cubierto.
alter table public.obligaciones drop column if exists estado;
alter table public.obligaciones
  add column estado text generated always as (
    case when pagado + condonado >= monto then 'pagado' when pagado + condonado > 0 then 'parcial' else 'pendiente' end
  ) stored;

-- ---------- Vistas: el saldo descuenta lo condonado ----------

create or replace view public.estado_cuenta_miembros with (security_invoker = true) as
select
  m.id as miembro_id,
  m.club_id,
  coalesce(d.total_pendiente, 0)::numeric(14, 2) as total_pendiente,
  coalesce(d.total_vencido, 0)::numeric(14, 2) as total_vencido,
  d.proximo_vencimiento,
  coalesce(s.saldo_a_favor, 0)::numeric(14, 2) as saldo_a_favor,
  case
    when coalesce(d.total_vencido, 0) > 0 then 'mora'
    when coalesce(d.total_pendiente, 0) > 0 then 'pendiente'
    else 'al_dia'
  end as estado_cuenta
from public.miembros m
cross join lateral (select private.hoy(m.club_id) as hoy) h
left join lateral (
  select
    sum(o.monto - o.pagado - o.condonado) as total_pendiente,
    sum(o.monto - o.pagado - o.condonado) filter (where e.fecha_limite < h.hoy) as total_vencido,
    min(e.fecha_limite) filter (where e.fecha_limite >= h.hoy) as proximo_vencimiento
  from public.obligaciones o
  join public.eventos_cobro e on e.id = o.evento_id
  where o.miembro_id = m.id and e.estado = 'activo' and o.pagado + o.condonado < o.monto
) d on true
left join lateral (
  select sum(c.monto - coalesce((select sum(a.monto) from public.aplicaciones a
                                  where a.comprobante_id = c.id and a.anulada_en is null), 0)) as saldo_a_favor
  from public.comprobantes c
  where c.miembro_id = m.id and c.estado = 'aceptado'
) s on true
where 'jugador' = any (m.roles);

-- monto_total pasa a ser lo realmente esperado: lo condonado nunca se va a recaudar.
create or replace view public.progreso_eventos with (security_invoker = true) as
select
  e.id as evento_id,
  e.club_id,
  count(o.id)::int as total,
  (count(o.id) filter (where o.pagado + o.condonado >= o.monto))::int as pagadas,
  coalesce(sum(o.pagado), 0)::numeric(14, 2) as recaudado,
  coalesce(sum(o.monto - o.condonado), 0)::numeric(14, 2) as monto_total,
  (count(o.id) filter (where o.pagado + o.condonado < o.monto
    and exists (select 1 from public.acuerdos_pago a
                where a.obligacion_id = o.id and a.estado = 'activo')))::int as con_acuerdo
from public.eventos_cobro e
left join public.obligaciones o on o.evento_id = e.id
group by e.id, e.club_id;

-- ---------- Funciones de condonación ----------

drop function if exists public.condonar_obligacion(uuid, text);

-- p_monto null = todo el saldo. Se puede llamar varias veces: lo condonado se acumula.
create function public.condonar_obligacion(p_obligacion_id uuid, p_motivo text, p_monto numeric default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_obl public.obligaciones;
  v_saldo numeric;
  v_monto numeric;
begin
  select * into v_obl from public.obligaciones where id = p_obligacion_id;
  if not found then
    raise exception 'Obligación no encontrada' using errcode = 'P0002';
  end if;
  if not private.tiene_rol(v_obl.club_id, '{tesorero}') then
    raise exception 'Solo el tesorero condona obligaciones' using errcode = '42501';
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Escribe el motivo de la condonación' using errcode = '23514';
  end if;
  v_saldo := v_obl.monto - v_obl.pagado - v_obl.condonado;
  if v_saldo <= 0 then
    raise exception 'Esta obligación no tiene saldo pendiente para condonar' using errcode = '23514';
  end if;
  v_monto := coalesce(p_monto, v_saldo);
  if v_monto <= 0 or v_monto > v_saldo then
    raise exception 'El monto a condonar debe estar entre $1 y el saldo (%s)', private.cop(v_saldo) using errcode = '23514';
  end if;

  update public.obligaciones
    set condonado = condonado + v_monto, motivo_condonacion = p_motivo, condonado_en = now()
    where id = p_obligacion_id;

  perform private.registrar(v_obl.club_id, 'obligacion_condonada', 'obligacion', p_obligacion_id,
    format('%s condonó %s', private.actor(v_obl.club_id), private.cop(v_monto)),
    jsonb_build_object('monto_condonado', v_monto, 'motivo', p_motivo, 'condonado_total', v_obl.condonado + v_monto));
end;
$$;

create function public.anular_condonacion(p_obligacion_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_obl public.obligaciones;
begin
  select * into v_obl from public.obligaciones where id = p_obligacion_id;
  if not found then
    raise exception 'Obligación no encontrada' using errcode = 'P0002';
  end if;
  if not private.tiene_rol(v_obl.club_id, '{tesorero}') then
    raise exception 'Solo el tesorero anula condonaciones' using errcode = '42501';
  end if;
  if v_obl.condonado <= 0 then
    raise exception 'Esta obligación no tiene una condonación para anular' using errcode = '23514';
  end if;

  update public.obligaciones
    set condonado = 0, motivo_condonacion = null, condonado_en = null
    where id = p_obligacion_id;

  perform private.registrar(v_obl.club_id, 'obligacion_condonada', 'obligacion', p_obligacion_id,
    format('%s anuló la condonación de %s', private.actor(v_obl.club_id), private.cop(v_obl.condonado)),
    jsonb_build_object('monto_condonado', v_obl.condonado, 'motivo', v_obl.motivo_condonacion, 'accion', 'anulada'));
end;
$$;

create function public.editar_motivo_condonacion(p_obligacion_id uuid, p_motivo text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_obl public.obligaciones;
begin
  select * into v_obl from public.obligaciones where id = p_obligacion_id;
  if not found then
    raise exception 'Obligación no encontrada' using errcode = 'P0002';
  end if;
  if not private.tiene_rol(v_obl.club_id, '{tesorero}') then
    raise exception 'Solo el tesorero edita condonaciones' using errcode = '42501';
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Escribe el motivo de la condonación' using errcode = '23514';
  end if;
  if v_obl.condonado <= 0 then
    raise exception 'Esta obligación no tiene una condonación para editar' using errcode = '23514';
  end if;

  update public.obligaciones set motivo_condonacion = p_motivo where id = p_obligacion_id;

  perform private.registrar(v_obl.club_id, 'obligacion_condonada', 'obligacion', p_obligacion_id,
    format('%s editó el motivo de una condonación de %s', private.actor(v_obl.club_id), private.cop(v_obl.condonado)),
    jsonb_build_object('monto_condonado', v_obl.condonado, 'motivo', p_motivo, 'accion', 'motivo_editado'));
end;
$$;

revoke execute on function public.condonar_obligacion(uuid, text, numeric),
  public.anular_condonacion(uuid), public.editar_motivo_condonacion(uuid, text) from public, anon;
grant execute on function public.condonar_obligacion(uuid, text, numeric),
  public.anular_condonacion(uuid), public.editar_motivo_condonacion(uuid, text) to authenticated;

-- ---------- Excepciones permanentes de mensualidad ----------

create type public.tipo_excepcion as enum ('porcentaje', 'monto_fijo', 'exencion');

create table public.excepciones_mensualidad (
  id         uuid primary key default gen_random_uuid(),
  club_id    uuid not null,
  miembro_id uuid not null,
  tipo       public.tipo_excepcion not null,
  valor      numeric(14, 2),
  motivo     text not null,
  activa     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (club_id, id),
  foreign key (club_id, miembro_id) references public.miembros (club_id, id),
  constraint excepciones_valor_valido check (
    (tipo = 'porcentaje' and valor > 0 and valor <= 100)
    or (tipo = 'monto_fijo' and valor > 0)
    or (tipo = 'exencion' and valor is null)
  ),
  constraint excepciones_motivo_no_vacio check (char_length(trim(motivo)) > 0)
);
create unique index excepciones_una_activa_por_miembro
  on public.excepciones_mensualidad (miembro_id) where activa;
create index excepciones_club_idx on public.excepciones_mensualidad (club_id, miembro_id);

alter table public.excepciones_mensualidad enable row level security;

grant select on public.excepciones_mensualidad to authenticated;
grant insert (club_id, miembro_id, tipo, valor, motivo, activa) on public.excepciones_mensualidad to authenticated;
grant update (tipo, valor, motivo, activa) on public.excepciones_mensualidad to authenticated;
grant delete on public.excepciones_mensualidad to authenticated;

create policy "Tesorería y administración ven las excepciones del club" on public.excepciones_mensualidad
  for select to authenticated
  using (club_id = any ((select private.clubes_con_rol('{tesorero,administrativo}'))::uuid[])
         or miembro_id = any ((select private.mis_miembros())::uuid[]));
create policy "Tesorería y administración crean excepciones" on public.excepciones_mensualidad
  for insert to authenticated
  with check (club_id = any ((select private.clubes_con_rol('{tesorero,administrativo}'))::uuid[]));
create policy "Tesorería y administración editan excepciones" on public.excepciones_mensualidad
  for update to authenticated
  using (club_id = any ((select private.clubes_con_rol('{tesorero,administrativo}'))::uuid[]))
  with check (club_id = any ((select private.clubes_con_rol('{tesorero,administrativo}'))::uuid[]));
create policy "Tesorería y administración borran excepciones" on public.excepciones_mensualidad
  for delete to authenticated
  using (club_id = any ((select private.clubes_con_rol('{tesorero,administrativo}'))::uuid[]));

/** Monto de una mensualidad para un miembro, con su excepción activa aplicada. Devuelve también la etiqueta que lo explica. */
create function private.monto_con_excepcion(p_club_id uuid, p_miembro_id uuid, p_monto numeric, p_tipo public.tipo_cobro)
returns table (monto numeric, etiqueta text)
language sql stable security definer set search_path = '' as $$
  select
    case
      when p_tipo <> 'mensualidad' or e.id is null then p_monto
      when e.tipo = 'exencion' then 0::numeric
      when e.tipo = 'monto_fijo' then least(e.valor, p_monto)
      else greatest(round(p_monto * (1 - e.valor / 100), -2), 0)
    end,
    case
      when p_tipo <> 'mensualidad' or e.id is null then null
      when e.tipo = 'exencion' then 'Exento de mensualidad: ' || e.motivo
      when e.tipo = 'monto_fijo' then 'Mensualidad fija por excepción: ' || e.motivo
      else 'Descuento del ' || trim(trailing '.' from trim(trailing '0' from e.valor::text)) || '% en mensualidad: ' || e.motivo
    end
  from (select 1) x
  left join public.excepciones_mensualidad e
    on e.miembro_id = p_miembro_id and e.club_id = p_club_id and e.activa;
$$;
grant execute on function private.monto_con_excepcion(uuid, uuid, numeric, public.tipo_cobro) to authenticated;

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
  if not private.tiene_rol(p_club_id, '{administrativo}') then
    raise exception 'Solo la administración crea eventos de cobro' using errcode = '42501';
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
