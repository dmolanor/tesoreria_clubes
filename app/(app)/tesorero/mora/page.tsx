import Link from "next/link"
import { pageSession } from "@/lib/auth/page"
import { enMora } from "@/lib/db/tesoreria"
import { categoriasDelClub } from "@/lib/db/admin"
import { deudoresConDetalle, proximasCuotas, reglasDelClub, vencimientosEn } from "@/lib/db/recordatorios"
import { mensajeAcuerdo, mensajeGrupalMora, mensajeVencimiento } from "@/lib/recordatorios"
import { diasEntre, formatCOP, formatFecha, hoyISO } from "@/lib/format"
import { ReglasRecordatorio } from "@/components/tesorero/reglas-recordatorio"
import { CopiarMensaje } from "@/components/tesorero/copiar-mensaje"
import { JugadorAvatar } from "@/components/jugador-avatar"

// La lista por categoría se comparte con el grupo: solo nombres, sin montos.
export default async function MoraPage() {
  const s = await pageSession("tesorero")
  const hoy = hoyISO()
  const [mora, categorias, reglas, deudores, cuotas] = await Promise.all([
    enMora(s.supabase, s.club_id, hoy),
    categoriasDelClub(s.supabase, s.club_id),
    reglasDelClub(s.supabase, s.club_id),
    deudoresConDetalle(s.supabase, s.club_id, hoy),
    proximasCuotas(s.supabase, s.club_id, hoy),
  ])
  const diasAntes = Math.max(0, ...reglas.filter((r) => r.activa && r.tipo === "previo_vencimiento").map((r) => r.dias_antes ?? 0))
  const vencimientos = diasAntes > 0 ? await vencimientosEn(s.supabase, s.club_id, hoy, diasAntes) : []
  const mayorAtraso = mora.length ? Math.max(...mora.map((m) => diasEntre(m.desde, hoy))) : 0
  const conVencimientos = vencimientos.filter((v) => v.pendientes.length)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Mora</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {mora.length} {mora.length === 1 ? "jugador" : "jugadores"}
            {mora.length ? <> con atraso de hasta <span className="money font-semibold text-warn">{mayorAtraso} días</span></> : null}
          </p>
        </div>
        <p className="text-xs text-ink-muted">Sin montos: esta lista se comparte con el grupo</p>
      </div>

      {mora.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nadie en mora.</p>
      ) : (
        categorias.map((cat) => {
          const lista = mora.filter((m) => m.categoria === cat)
          if (!lista.length) return null
          const deudoresCat = deudores.filter((d) => d.categoria === cat && d.deudas.length > 0)
          return (
            <section key={cat}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                  {cat}
                  <span className="money rounded-md bg-warn-soft px-1.5 py-0.5 text-xs font-semibold text-warn">{lista.length}</span>
                </h2>
                {deudoresCat.length ? <CopiarMensaje texto={mensajeGrupalMora(cat, hoy, deudoresCat)} /> : null}
              </div>
              <ul className="mt-1 divide-y divide-border">
                {lista.map((m) => {
                  const dias = diasEntre(m.desde, hoy)
                  return (
                    <li key={m.id}>
                      <Link href={`/jugadores/${m.id}`} className="flex items-center gap-3 py-2 transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
                        <JugadorAvatar nombre={m.nombre} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{m.nombre}</span>
                        <span className="hidden shrink-0 text-xs text-ink-muted sm:block">
                          {m.vencidas} {m.vencidas === 1 ? "cobro" : "cobros"} desde el <span className="money">{formatFecha(m.desde, true)}</span>
                        </span>
                        <span className="money w-16 shrink-0 text-right text-sm font-bold text-warn">{dias} días</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })
      )}

      {conVencimientos.length || cuotas.length ? (
        <>
          <hr className="border-border" />
          <section>
            <h2 className="text-[15px] font-semibold text-ink">Por vencer</h2>
            <ul className="mt-1 divide-y divide-border">
              {conVencimientos.map((v) => (
                <li key={v.evento_id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{v.evento}</span>
                    <span className="text-xs text-ink-muted">{v.pendientes.length} {v.pendientes.length === 1 ? "jugador pendiente" : "jugadores pendientes"}</span>
                  </span>
                  <span className="money shrink-0 text-xs text-ink-muted">{formatFecha(v.fecha_limite, true)}</span>
                  <span className="money w-24 shrink-0 text-right text-sm font-semibold text-ink">{formatCOP(v.monto)}</span>
                  <CopiarMensaje texto={mensajeVencimiento(v.evento, v.fecha_limite, v.monto, v.pendientes)} />
                </li>
              ))}
              {cuotas.map((c, i) => (
                <li key={i} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{c.miembro}</span>
                    <span className="text-xs text-ink-muted">{c.evento} — cuota de acuerdo</span>
                  </span>
                  <span className="money shrink-0 text-xs text-ink-muted">{formatFecha(c.fecha, true)}</span>
                  <span className="money w-24 shrink-0 text-right text-sm font-semibold text-ink">{formatCOP(c.monto)}</span>
                  <CopiarMensaje texto={mensajeAcuerdo(c.miembro, c.evento, c.monto, c.fecha)} />
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}

      <hr className="border-border" />
      <section>
        <h2 className="text-[15px] font-semibold text-ink">Recordatorios</h2>
        <div className="mt-2">
          <ReglasRecordatorio reglas={reglas} />
        </div>
      </section>
    </div>
  )
}
