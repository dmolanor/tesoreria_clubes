import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { pageSession } from "@/lib/auth/page"
import { bandeja, enMora, reglasDelClub, totalAceptadoMes } from "@/lib/db/tesoreria"
import { eventosDelClub, progresoEventos } from "@/lib/db/admin"
import { estadosDeCuenta } from "@/lib/db/cuenta"
import { kpisClub } from "@/lib/db/kpis"
import { egresosMes } from "@/lib/db/egresos"
import { CATEGORIA_EGRESO_LABEL, type CategoriaEgreso } from "@/lib/db/types"
import { TareasPendientes } from "@/components/tareas/tareas-pendientes"
import { formatCOP, formatFecha, formatMes, hoyISO } from "@/lib/format"
import { PendientesList } from "@/components/tesorero/pendientes-list"
import { ProgressBar } from "@/components/progress-bar"
import { ActivityPanel } from "@/components/activity-panel"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { StateChip } from "@/components/state-chip"

export default async function TesoreroHome() {
  const s = await pageSession("tesorero")
  const sb = s.supabase
  const hoy = hoyISO()
  const mesActual = `${hoy.slice(0, 7)}-01`
  const [items, reglas, mora, eventos, progreso, resumen, cuentas, kpis, egresos, { data: conciliacion }] = await Promise.all([
    bandeja(sb, s.club_id),
    reglasDelClub(sb, s.club_id),
    enMora(sb, s.club_id, hoy),
    eventosDelClub(sb, s.club_id),
    progresoEventos(sb, s.club_id),
    totalAceptadoMes(sb, s.club_id, mesActual),
    estadosDeCuenta(sb, s.club_id),
    kpisClub(sb, s.club_id, mesActual),
    egresosMes(sb, s.club_id, mesActual),
    sb.from("conciliaciones").select("diferencia").eq("club_id", s.club_id).eq("mes", mesActual).maybeSingle(),
  ])
  const requieren = items.filter((c) => c.revision.requiere)
  const enCurso = eventos
    .filter((e) => e.estado === "activo" && e.fecha_limite >= mesActual)
    .sort((a, b) => a.fecha_limite.localeCompare(b.fecha_limite))
  const nombresReglas = new Map(reglas.map((r) => [r.id, r.nombre]))
  const moraTotal = mora.reduce((sum, m) => sum + m.monto_vencido, 0)
  const saldoAFavor = [...cuentas.values()].reduce((sum, c) => sum + c.saldo_a_favor, 0)
  const esperadoMes = kpis.recaudo.totalEsperado
  const pctMes = esperadoMes > 0 ? kpis.recaudo.pct : null
  const porCategoria = new Map<CategoriaEgreso, number>()
  for (const e of egresos.items) {
    if (e.anulado_en || e.comprobante_id) continue
    porCategoria.set(e.categoria, (porCategoria.get(e.categoria) ?? 0) + e.monto)
  }
  const topCategorias = [...porCategoria.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Inicio</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">{formatMes(mesActual)} · {s.clubNombre}</p>
        </div>
        <Link href="/tesorero/comprobantes" className="inline-flex h-11 items-center gap-1.5 rounded-md bg-club px-4 text-sm font-medium text-white hover:bg-club-hover focus-visible:ring-2 focus-visible:ring-club focus-visible:ring-offset-2 focus-visible:outline-none lg:h-10">
          Revisar comprobantes{items.length ? ` (${items.length})` : ""}
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <section className="lg:col-span-3" aria-label={`Recaudado en ${formatMes(mesActual)}`}>
          <p className="text-sm font-medium text-ink-secondary">Recaudado en {formatMes(mesActual).toLowerCase()}</p>
          <p className="money mt-1 text-[32px] leading-[1.1] font-bold tracking-[-0.03em] text-ink">{formatCOP(resumen.total)}</p>
          <p className="money mt-1 text-sm text-ink-secondary">
            {resumen.aceptados} comprobantes aceptados{esperadoMes > 0 ? <> de <span className="font-medium text-ink">{formatCOP(esperadoMes)}</span> en cobros en curso</> : null}
          </p>
          {esperadoMes > 0 ? (
            <div className="mt-4 max-w-md">
              <div className="flex items-baseline justify-between text-[13px] font-medium"><span className="text-ink-secondary">Avance de cobros en curso</span><span className="money text-ink">{pctMes}%</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-sm bg-muted" role="progressbar" aria-valuenow={pctMes ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label="Avance de recaudo del mes">
                <div className="h-full bg-club transition-[width] duration-200" style={{ width: `${pctMes}%` }} />
              </div>
            </div>
          ) : null}
          {mora.length > 0 ? (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-md bg-warn-soft px-4 py-3">
              <p className="text-sm"><strong className="money">{formatCOP(moraTotal)}</strong> <span className="text-ink-secondary">en mora · {mora.length} {mora.length === 1 ? "jugador" : "jugadores"}</span></p>
              <Link href="/jugadores?cuenta=mora" className="inline-flex items-center gap-1 text-sm font-semibold text-warn hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Revisar mora <ArrowRight className="size-4" /></Link>
            </div>
          ) : (
            <p className="mt-5 text-sm text-ink-secondary">Sin jugadores en mora.</p>
          )}
        </section>

        <section className="space-y-4 lg:col-span-2" aria-label="Indicadores secundarios">
          <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
            <div><p className="text-sm font-medium text-ink-secondary">Por revisar</p><p className="mt-0.5 text-xs text-ink-muted">{requieren.length ? `${requieren.length} requieren revisión` : "ninguno urgente"}</p></div>
            <p className="money text-xl font-bold text-ink">{items.length}</p>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
            <div><p className="text-sm font-medium text-ink-secondary">Saldo a favor</p><p className="mt-0.5 text-xs text-ink-muted">para próximos cobros</p></div>
            <p className="money text-xl font-bold text-ink">{formatCOP(saldoAFavor)}</p>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink-secondary">Conciliación de {formatMes(mesActual).toLowerCase()}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{!conciliacion ? "Pendiente de cerrar" : Number(conciliacion.diferencia) === 0 ? "Cuadrada" : `Difiere ${formatCOP(Number(conciliacion.diferencia))}`}</p>
            </div>
            <Link href="/tesorero/conciliacion" className="shrink-0 text-sm font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Ir →</Link>
          </div>
        </section>
      </div>

      <hr className="border-border" />

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[15px] font-semibold text-ink">Cobros en curso</h2>
              <Link href="/eventos" className="text-[13px] font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Ver eventos</Link>
            </div>
            <div className="mt-3 space-y-4">
              {enCurso.length === 0 ? <p className="text-sm text-muted-foreground">Sin cobros en curso.</p> : null}
              {enCurso.map((e) => {
                const p = progreso.get(e.id)
                return (
                  <Link key={e.id} href={`/eventos/${e.id}`} className="block rounded-md px-2 py-1.5 transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[15px] font-semibold text-ink">{e.nombre}</p>
                      <p className="money text-xs text-ink-muted">vence {formatFecha(e.fecha_limite, true)}</p>
                    </div>
                    <ProgressBar value={p?.pagadas ?? 0} committed={p?.con_acuerdo ?? 0} total={p?.total ?? 0} className="mt-1" />
                  </Link>
                )
              })}
            </div>
          </section>

          <hr className="border-border" />

          <section>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[15px] font-semibold text-ink">Requieren tu revisión ({requieren.length})</h2>
              {items.length > 0 ? <Link href="/tesorero/comprobantes" className="text-[13px] font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Ver los {items.length} pendientes</Link> : null}
            </div>
            <div className="mt-2">
              {requieren.length === 0 ? (
                <p className="text-sm text-muted-foreground">{items.length ? "Los pendientes traen propuesta clara." : "No hay comprobantes pendientes por revisar — estás al día."}</p>
              ) : (
                <PendientesList items={requieren} reglas={nombresReglas} limit={8} hideMore />
              )}
            </div>
          </section>

          <hr className="border-border" />
          <ActivityPanel />
        </div>

        <div className="space-y-8">
        <section aria-label="En mora">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[15px] font-semibold text-ink">En mora ({mora.length})</h2>
            <Link href="/jugadores?cuenta=mora" className="text-[13px] font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Ver todos</Link>
          </div>
          {mora.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Nadie en mora.</p> : (
            <ul className="mt-2 divide-y divide-border">
              {mora.slice(0, 6).map((m) => (
                <li key={m.id}>
                  <Link href={`/jugadores/${m.id}`} className="flex items-center gap-3 py-2.5 transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
                    <JugadorAvatar nombre={m.nombre} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink">{m.nombre}</span><span className="text-xs text-ink-muted">{m.categoria ?? "Sin categoría"}</span></span>
                    <StateChip estado="mora" />
                    <span className="money text-right text-sm font-semibold text-ink">{formatCOP(m.monto_vencido)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Egresos del mes">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[15px] font-semibold text-ink">Egresos de {formatMes(mesActual).toLowerCase()}</h2>
            <Link href="/egresos" className="text-[13px] font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Ver todos</Link>
          </div>
          <p className="money mt-2 text-xl font-bold text-ink">{formatCOP(egresos.total)}</p>
          {topCategorias.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">Sin egresos registrados este mes.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {topCategorias.map(([cat, monto]) => (
                <li key={cat} className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
                  <span className="text-ink-secondary">{CATEGORIA_EGRESO_LABEL[cat]}</span>
                  <span className="money font-medium text-ink">{formatCOP(monto)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        </div>
      </div>

      <TareasPendientes clubId={s.club_id} />
    </div>
  )
}
