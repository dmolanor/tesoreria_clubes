import Link from "next/link"
import { notFound } from "next/navigation"
import { pageSession } from "@/lib/auth/page"
import { comprobantesDe, estadoCuenta, obligacionesDe, urlsFirmadas } from "@/lib/db/cuenta"
import { formatCOP, formatFecha, hoyISO } from "@/lib/format"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusDot } from "@/components/status-dot"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { StateChip } from "@/components/state-chip"
import { EstadoSelect } from "@/components/admin/estado-select"
import { CondonarObligacion } from "@/components/condonar-obligacion"
import { ExcepcionMensualidadForm, etiquetaExcepcion } from "@/components/tesorero/excepcion-mensualidad"
import { RegistrarCruce } from "@/components/tesorero/registrar-cruce"
import { RolesEditor } from "@/components/admin/roles-editor"

export default async function JugadorDetalle(props: PageProps<"/jugadores/[id]">) {
  const s = await pageSession("administrativo", "tesorero")
  const sb = s.supabase
  const { id } = await props.params
  const { data: u } = await sb.from("miembros").select("*").eq("id", id).eq("club_id", s.club_id).maybeSingle()
  if (!u) notFound()
  const hoy = hoyISO()
  const [cuenta, obligaciones, comprobantes, excepcionRes] = await Promise.all([
    estadoCuenta(sb, s.club_id, u.id),
    obligacionesDe(sb, u.id),
    comprobantesDe(sb, { miembroId: u.id }),
    sb.from("excepciones_mensualidad").select("*").eq("club_id", s.club_id).eq("miembro_id", u.id).eq("activa", true).maybeSingle(),
  ])
  const excepcion = excepcionRes.data
  const urls = await urlsFirmadas(sb, comprobantes.map((c) => c.archivo_path))
  // El motivo de cada condonación ya vive en la metadata de la bitácora: se muestra, no se adivina.
  const { data: condonaciones } = obligaciones.length
    ? await sb
        .from("bitacora")
        .select("objetivo_id, metadata, created_at")
        .eq("club_id", s.club_id)
        .eq("tipo", "obligacion_condonada")
        .in("objetivo_id", obligaciones.map((o) => o.id))
        .order("created_at", { ascending: false })
    : { data: [] as Array<{ objetivo_id: string; metadata: unknown; created_at: string }> }
  const condonadoPor = new Map<string, { monto: number; motivo: string }>()
  for (const b of condonaciones ?? []) {
    if (condonadoPor.has(b.objetivo_id)) continue
    const meta = (b.metadata ?? {}) as { monto_condonado?: number; motivo?: string }
    if (meta.monto_condonado) condonadoPor.set(b.objetivo_id, { monto: Number(meta.monto_condonado), motivo: meta.motivo ?? "" })
  }
  const esAdmin = s.roles.includes("administrativo")
  const esTesorero = s.roles.includes("tesorero")
  const pagadas = obligaciones.filter((x) => x.saldo === 0).length

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <JugadorAvatar nombre={u.nombre} className="mt-0.5 size-10 text-sm" />
            <div className="min-w-0 flex-1">
              <CardTitle className="truncate">{u.nombre}</CardTitle>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-ink-secondary">
                <span className="truncate">{u.correo}</span>
                {u.categoria ? <span className="rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium">{u.categoria}</span> : null}
                <StateChip estado={u.estado} />
                {u.auth_user_id ? null : <span className="text-ink-muted">Aún no ha entrado</span>}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-ink-muted">Cuenta</dt><dd className="mt-0.5"><StatusDot estado={u.estado === "retirado" ? "inactivo" : cuenta.estado} label /></dd></div>
            <div><dt className="text-xs text-ink-muted">Cobros pagados</dt><dd className="money mt-0.5 font-semibold text-ink">{pagadas}/{obligaciones.length}</dd></div>
            <div><dt className="text-xs text-ink-muted">Debe</dt><dd className="money mt-0.5 font-semibold text-ink">{formatCOP(cuenta.total_pendiente)}</dd></div>
            <div><dt className="text-xs text-ink-muted">{cuenta.total_vencido ? "Vencido" : "A favor"}</dt><dd className={`money mt-0.5 font-semibold ${cuenta.total_vencido ? "text-warn" : "text-club"}`}>{cuenta.total_vencido ? formatCOP(cuenta.total_vencido) : formatCOP(cuenta.saldo_a_favor)}</dd></div>
          </dl>
          {esTesorero ? <RegistrarCruce miembroId={u.id} nombre={u.nombre} /> : null}
          {esAdmin ? (
            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-[auto_1fr]">
              <div className="space-y-1.5">
                <p className="label-caps">Estado</p>
                <EstadoSelect key={u.estado} usuarioId={u.id} estado={u.estado} />
              </div>
              <div className="space-y-1.5">
                <p className="label-caps">Roles</p>
                <RolesEditor usuarioId={u.id} activos={u.roles} />
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Excepción de mensualidad</CardTitle>
        </CardHeader>
        <CardContent>
          {esTesorero || esAdmin ? (
            <ExcepcionMensualidadForm miembroId={u.id} excepcion={excepcion} />
          ) : excepcion ? (
            <p className="text-sm">
              <span className="font-medium">{etiquetaExcepcion(excepcion)}</span> <span className="text-ink-secondary">— {excepcion.motivo}</span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Sin excepción: paga la mensualidad completa.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cobros</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cobro</TableHead>
                <TableHead>Vence</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="text-right">Pagado</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {obligaciones.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <StatusDot estado={o.saldo === 0 ? "al_dia" : o.evento.fecha_limite < hoy ? "mora" : "pendiente"} className="mr-2" />
                    <Link href={`/eventos/${o.evento.id}`} className="hover:underline">
                      {o.evento.nombre}
                    </Link>
                    {o.condonado > 0 ? (
                      <span className="block pl-5 text-xs text-club">
                        Condonado {formatCOP(o.condonado)} de {formatCOP(o.monto)}
                        {o.motivo_condonacion ? <> — {o.motivo_condonacion}</> : null}
                      </span>
                    ) : condonadoPor.get(o.id) ? (
                      <span className="block pl-5 text-xs text-club">
                        Condonado {formatCOP(condonadoPor.get(o.id)!.monto)}
                        {condonadoPor.get(o.id)!.motivo ? <> — {condonadoPor.get(o.id)!.motivo}</> : null}
                      </span>
                    ) : null}
                    {o.excepcion_aplicada ? (
                      <span className="block pl-5 text-xs text-ink-secondary">{o.excepcion_aplicada}</span>
                    ) : null}
                  </TableCell>
                  <TableCell>{formatFecha(o.evento.fecha_limite, true)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCOP(o.monto)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCOP(o.pagado)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {o.saldo ? formatCOP(o.saldo) : "—"}
                    {esTesorero && (o.saldo > 0 || o.condonado > 0) ? (
                      <span className="block">
                        <CondonarObligacion obligacionId={o.id} saldo={o.saldo} condonado={o.condonado} motivoCondonacion={o.motivo_condonacion} />
                      </span>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Comprobantes</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {comprobantes.map((c) => {
              const href = c.archivo_path ? urls.get(c.archivo_path) : undefined
              return (
                <li key={c.id} className="py-2.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="flex flex-wrap items-center gap-2 text-[13px] text-ink-secondary">
                      <span className="money">{formatFecha(c.fecha_pago, true)}</span>
                      {c.esCruce ? <span className="rounded-md bg-club-soft px-2 py-0.5 text-xs font-medium text-club">Cruce</span> : <StateChip estado={c.estado} />}
                      {href ? <a href={href} target="_blank" className="font-medium text-club hover:underline">Archivo</a> : null}
                      {s.roles.includes("tesorero") ? (
                        <Link href={`/tesorero/comprobantes/${c.id}`} className="font-medium text-club hover:underline">
                          {c.estado === "pendiente" ? "Revisar" : "Detalle"}
                        </Link>
                      ) : null}
                    </span>
                    <span className="money shrink-0 font-bold text-ink">{formatCOP(c.monto)}</span>
                  </div>
                  {c.estado === "aceptado" && (c.desglose.length || c.saldo_a_favor > 0) ? (
                    <ul className="mt-1.5 space-y-1">
                      {c.desglose.map((d, i) => (
                        <li key={i} className="flex items-baseline justify-between gap-6 text-[13px]" title={d.regla}>
                          <span className="truncate text-ink-secondary">{d.evento}</span>
                          <span className="money shrink-0 font-medium text-ink">{formatCOP(d.monto)}</span>
                        </li>
                      ))}
                      {c.saldo_a_favor > 0 ? (
                        <li className="flex items-baseline justify-between gap-6 text-[13px]">
                          <span className="text-ink-secondary">Saldo a favor</span>
                          <span className="money shrink-0 font-medium text-club">{formatCOP(c.saldo_a_favor)}</span>
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                  {c.estado === "rechazado" ? <p className="mt-1 text-[13px] text-warn">Motivo: {c.motivo_rechazo}</p> : null}
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
