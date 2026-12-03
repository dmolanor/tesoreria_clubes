import Link from "next/link"
import { Send } from "lucide-react"
import { pageSession } from "@/lib/auth/page"
import { categoriasDelClub, eventosDelClub, miembrosSinCuenta, opcionesJugadores, progresoEventos } from "@/lib/db/admin"
import { paginaBitacora } from "@/lib/db/bitacora"
import { kpisClub } from "@/lib/db/kpis"
import { diasEntre, formatCOP, formatFecha, formatMes, hoyISO, relativoVencimiento } from "@/lib/format"
import { TareasPendientes } from "@/components/tareas/tareas-pendientes"
import { ProgressBar } from "@/components/progress-bar"
import { NuevoEvento } from "@/components/admin/nuevo-evento"
import { ActivityListHeader, ActivityPanel, ActivityRow } from "@/components/activity-panel"
import { ActionButton } from "@/components/action-button"
import { invitarPendientesAction } from "@/app/actions/jugadores"

const UMBRAL_RECAUDO = 0.8
const VENTANA_DIAS = 14

export default async function AdminHome() {
  const s = await pageSession("administrativo")
  const sb = s.supabase
  const hoy = hoyISO()
  const mesActual = `${hoy.slice(0, 7)}-01`
  const [eventos, progreso, jugadores, categorias, sinCuenta, cambios, kpis] = await Promise.all([
    eventosDelClub(sb, s.club_id),
    progresoEventos(sb, s.club_id),
    opcionesJugadores(sb, s.club_id),
    categoriasDelClub(sb, s.club_id),
    miembrosSinCuenta(sb, s.club_id),
    paginaBitacora(sb, s.club_id, { tipos: ["jugador_estado_cambiado", "jugador_creado"] }),
    kpisClub(sb, s.club_id, mesActual),
  ])
  const cambiosRecientes = cambios.items.slice(0, 5)

  const atencion = eventos
    .filter((e) => e.estado === "activo")
    .map((e) => ({ e, p: progreso.get(e.id), dias: diasEntre(hoy, e.fecha_limite) }))
    .filter(({ p, dias }) => p && dias <= VENTANA_DIAS && dias >= -30 && p.pagadas / Math.max(1, p.total) < UMBRAL_RECAUDO)
    .sort((a, b) => a.dias - b.dias)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Inicio</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">Cobros que necesitan seguimiento y cambios recientes.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sinCuenta > 0 ? (
            <ActionButton variant="outline" action={invitarPendientesAction} confirm={sinCuenta === 1 ? "¿Enviar 1 correo?" : `¿Enviar ${sinCuenta} correos?`}>
              <Send /> {sinCuenta === 1 ? "Invitar a 1 miembro sin cuenta" : `Invitar a los ${sinCuenta} sin cuenta`}
            </ActionButton>
          ) : null}
          <NuevoEvento jugadores={jugadores} categorias={categorias} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4" aria-label="Resumen del club">
        <div>
          <dt className="text-[13px] font-medium text-ink-secondary">Recaudo de {formatMes(mesActual).toLowerCase()}</dt>
          <dd className="money mt-0.5 text-xl font-bold text-ink">{formatCOP(kpis.recaudo.recaudado)}</dd>
          <dd className="money text-xs text-ink-muted">de {formatCOP(kpis.recaudo.totalEsperado)} — {kpis.recaudo.pct}%</dd>
        </div>
        <div>
          <dt className="text-[13px] font-medium text-ink-secondary">Jugadores en mora</dt>
          <dd className="money mt-0.5 text-xl font-bold text-ink">{kpis.jugadoresEnMora}</dd>
        </div>
        <div>
          <dt className="text-[13px] font-medium text-ink-secondary">Monto en mora</dt>
          <dd className="money mt-0.5 text-xl font-bold text-warn">{formatCOP(kpis.montoEnMora)}</dd>
        </div>
        <div>
          <dt className="text-[13px] font-medium text-ink-secondary">Saldo a favor del club</dt>
          <dd className="money mt-0.5 text-xl font-bold text-ink">{formatCOP(kpis.saldoAFavorClub)}</dd>
        </div>
      </dl>

      <section>
        <h2 className="text-[15px] font-semibold text-ink">Cobros que necesitan seguimiento</h2>
        <p className="mt-0.5 text-sm text-ink-secondary">Vencen en los próximos {VENTANA_DIAS} días (o vencieron hace poco) y tienen menos del {UMBRAL_RECAUDO * 100}% pagado.</p>
        <div className="mt-3">
          {atencion.length === 0 ? (
            <p className="text-sm text-muted-foreground">Los cobros cercanos van bien.</p>
          ) : (
            <ul className="divide-y divide-border">
              {atencion.map(({ e, p }) => (
                <li key={e.id} className="py-3">
                  <Link href={`/eventos/${e.id}`} className="block rounded-md px-2 py-1 transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-[15px] font-semibold text-ink">{e.nombre}</span>
                      <span className={`money text-xs ${e.fecha_limite < hoy ? "font-medium text-warn" : "text-ink-muted"}`}>{relativoVencimiento(e.fecha_limite, hoy)} · {formatFecha(e.fecha_limite, true)}</span>
                    </div>
                    <ProgressBar value={p!.pagadas} committed={p!.con_acuerdo} total={p!.total} className="mt-1" />
                    <p className="money mt-1 text-right text-[13px] text-ink-secondary">{formatCOP(p!.recaudado)} recaudados de {formatCOP(p!.monto_total)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <hr className="border-border" />

      <section>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[15px] font-semibold text-ink">Cambios recientes de jugadores</h2>
          <Link href="/jugadores" className="text-[13px] font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Ver jugadores</Link>
        </div>
        <div className="mt-2">
          {!cambiosRecientes.length ? (
            <p className="text-sm text-muted-foreground">Sin cambios recientes.</p>
          ) : (
            <>
              <ActivityListHeader />
              <ul className="max-w-2xl divide-y divide-border">
                {cambiosRecientes.map((b) => (
                  <li key={b.id}><ActivityRow b={b} /></li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      <hr className="border-border" />
      <ActivityPanel />
      <TareasPendientes clubId={s.club_id} esAdmin />
    </div>
  )
}
