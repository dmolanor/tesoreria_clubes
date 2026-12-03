import Link from "next/link"
import type { ComprobantePendiente } from "@/lib/db/tesoreria"
import { diaLocal, formatCOP, formatFecha } from "@/lib/format"
import { ActionButton } from "@/components/action-button"
import { Button } from "@/components/ui/button"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { CategoriaTag } from "@/components/categoria-tag"
import { aceptarPropuestaAction } from "@/app/actions/comprobantes"

const CANAL_LABEL: Record<string, string> = { whatsapp: "WhatsApp", wompi: "Wompi" }

/** Bandeja escaneable: nombre y monto total en los extremos de cada unidad, destinos alineados a ese borde. */
export function PendientesList({
  items,
  reglas,
  limit,
  hideMore,
}: {
  items: ComprobantePendiente[]
  reglas: Map<string, string>
  limit?: number
  hideMore?: boolean
}) {
  if (items.length === 0) return <p className="text-muted-foreground">No hay comprobantes por revisar.</p>
  const visibles = limit ? items.slice(0, limit) : items

  return (
    <ul className="divide-y divide-border">
      {visibles.map((c) => {
        const evento = (oid: string | null) =>
          oid ? (c.pendientes.find((p) => p.obligacion_id === oid)?.evento ?? "?") : "Saldo a favor"
        const subidoDistinto = diaLocal(c.created_at) !== c.fecha_pago.slice(0, 10)
        return (
          <li key={c.id} className="py-3">
            <div className="flex items-start gap-3">
              <JugadorAvatar nombre={c.miembro} className="mt-0.5 size-9 text-[13px]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="flex min-w-0 items-center gap-2 truncate text-[15px] font-semibold text-ink">
                    <span className="truncate">{c.miembro}</span>
                    <CategoriaTag categoria={c.categoria} />
                  </p>
                  <p className="money shrink-0 text-[15px] font-bold text-ink">{formatCOP(c.monto)}</p>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-secondary">
                  <span className="money">Pagó el {formatFecha(c.fecha_pago, true)}</span>
                  {subidoDistinto ? <span className="money text-ink-muted">Subido el {formatFecha(c.created_at, true)}</span> : null}
                  {CANAL_LABEL[c.canal] ? (
                    <span className="rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-secondary">{CANAL_LABEL[c.canal]}</span>
                  ) : null}
                  {c.revision.requiere ? (
                    <span className="rounded-md bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn">Requiere revisión</span>
                  ) : null}
                </div>
                {c.revision.requiere ? <p className="mt-1 text-[13px] text-warn">{c.revision.motivos.join(", ")}</p> : null}
              </div>
            </div>

            {c.propuesta.lineas.length ? (
              <ul className="mt-2 space-y-1 pl-12">
                {c.propuesta.lineas.map((l, i) => {
                  const regla = l.regla_aplicada ? reglas.get(l.regla_aplicada) : null
                  return (
                    <li key={i} className="flex items-baseline justify-between gap-4" title={regla ? `Regla: ${regla}` : undefined}>
                      <span className="min-w-0 truncate text-[13px] text-ink-secondary">{evento(l.obligacion_id)}</span>
                      <span className="money shrink-0 text-[13px] font-medium text-ink">{formatCOP(l.monto_aplicado)}</span>
                    </li>
                  )
                })}
              </ul>
            ) : null}

            <div className="mt-2 flex flex-wrap items-center justify-end gap-3 pl-12">
              <div className="flex shrink-0 gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/tesorero/comprobantes/${c.id}`}>Revisar</Link>
                </Button>
                <ActionButton action={aceptarPropuestaAction.bind(null, c.id)} size="sm">
                  Aceptar
                </ActionButton>
              </div>
            </div>
          </li>
        )
      })}
      {limit && items.length > limit && !hideMore ? (
        <li className="pt-3 text-[13px]">
          <Link href="/tesorero/comprobantes" className="font-medium text-club hover:underline">
            Ver los {items.length} pendientes
          </Link>
        </li>
      ) : null}
    </ul>
  )
}
