import { pageSession } from "@/lib/auth/page"
import { categoriasDelClub } from "@/lib/db/admin"
import { deudoresConDetalle, proximasCuotas, reglasDelClub, vencimientosEn } from "@/lib/db/recordatorios"
import { mensajeAcuerdo, mensajeGrupalMora, mensajeVencimiento } from "@/lib/recordatorios"
import { diasEntre, formatCOP, formatFecha, hoyISO, relativoVencimiento } from "@/lib/format"
import { ReglasRecordatorio } from "@/components/tesorero/reglas-recordatorio"
import { MensajeEditable } from "@/components/tesorero/mensaje-editable"

// Sección propia del tesorero: qué recordatorios toca enviar, con el mensaje editable antes de copiarlo.
export default async function RecordatoriosPage() {
  const s = await pageSession("tesorero")
  const hoy = hoyISO()
  const [categorias, reglas, deudores, cuotas] = await Promise.all([
    categoriasDelClub(s.supabase, s.club_id),
    reglasDelClub(s.supabase, s.club_id),
    deudoresConDetalle(s.supabase, s.club_id, hoy),
    proximasCuotas(s.supabase, s.club_id, hoy),
  ])
  const diasAntes = Math.max(0, ...reglas.filter((r) => r.activa && r.tipo === "previo_vencimiento").map((r) => r.dias_antes ?? 0))
  const vencimientos = (diasAntes > 0 ? await vencimientosEn(s.supabase, s.club_id, hoy, diasAntes) : []).filter((v) => v.pendientes.length)
  const grupales = categorias
    .map((cat) => ({ cat, lista: deudores.filter((d) => d.categoria === cat && d.deudas.length > 0) }))
    .filter((g) => g.lista.length > 0)
  const total = grupales.length + vencimientos.length + cuotas.length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Recordatorios</h1>
        <p className="mt-0.5 text-sm text-ink-secondary">
          {total === 0 ? "Nada por enviar hoy" : `${total} ${total === 1 ? "mensaje listo" : "mensajes listos"} para enviar`}
        </p>
        <p className="mt-1 inline-flex rounded-md bg-warn-soft px-2 py-1 text-xs font-medium text-warn">
          El envío automático aún no está activo: edita el mensaje si quieres y cópialo a WhatsApp.
        </p>
      </div>

      {total === 0 ? (
        <p className="text-sm text-muted-foreground">No hay recordatorios por enviar — estás al día.</p>
      ) : (
        <div className="max-w-3xl space-y-7">
          {grupales.length ? (
            <section>
              <h2 className="text-[15px] font-semibold text-ink">Mora grupal</h2>
              <div className="mt-3 space-y-5">
                {grupales.map(({ cat, lista }) => (
                  <div key={cat}>
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                      <p className="text-sm font-medium text-ink">{cat}</p>
                      <p className="money text-xs text-ink-muted">{lista.length} {lista.length === 1 ? "jugador" : "jugadores"}</p>
                    </div>
                    <MensajeEditable texto={mensajeGrupalMora(cat, hoy, lista)} etiqueta={`Mensaje grupal de mora ${cat}`} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {vencimientos.length ? (
            <section>
              <h2 className="text-[15px] font-semibold text-ink">Próximos vencimientos</h2>
              <div className="mt-3 space-y-5">
                {vencimientos.map((v) => (
                  <div key={v.evento_id}>
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-3">
                      <p className="text-sm font-medium text-ink">{v.evento}</p>
                      <p className="flex items-baseline gap-3 text-xs">
                        <span className="tabular-nums text-ink-muted">{relativoVencimiento(v.fecha_limite, hoy)} — {formatFecha(v.fecha_limite, true)}</span>
                        <span className="money font-semibold text-ink">{formatCOP(v.monto)}</span>
                      </p>
                    </div>
                    <MensajeEditable texto={mensajeVencimiento(v.evento, v.fecha_limite, v.monto, v.pendientes)} etiqueta={`Mensaje de vencimiento ${v.evento}`} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {cuotas.length ? (
            <section>
              <h2 className="text-[15px] font-semibold text-ink">Cuotas de acuerdos (individuales)</h2>
              <div className="mt-3 space-y-5">
                {cuotas.map((c, i) => (
                  <div key={i}>
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-3">
                      <p className="text-sm font-medium text-ink">
                        {c.miembro} <span className="font-normal text-ink-muted">{c.evento}</span>
                      </p>
                      <p className="flex items-baseline gap-3 text-xs">
                        <span className="tabular-nums text-ink-muted">
                          {formatFecha(c.fecha, true)} — en {diasEntre(hoy, c.fecha)} {diasEntre(hoy, c.fecha) === 1 ? "día" : "días"}
                        </span>
                        <span className="money font-semibold text-ink">{formatCOP(c.monto)}</span>
                      </p>
                    </div>
                    <MensajeEditable texto={mensajeAcuerdo(c.miembro, c.evento, c.monto, c.fecha)} etiqueta={`Mensaje para ${c.miembro}`} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}

      <hr className="border-border" />
      <section>
        <h2 className="text-[15px] font-semibold text-ink">Cuándo se generan</h2>
        <p className="mt-0.5 text-sm text-ink-secondary">Estas reglas definen qué aparece arriba. Cuando el envío automático exista, saldrá con estas mismas reglas.</p>
        <div className="mt-2 max-w-3xl">
          <ReglasRecordatorio reglas={reglas} />
        </div>
      </section>
    </div>
  )
}
