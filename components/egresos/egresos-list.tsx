import type { EgresoMes } from "@/lib/db/egresos"
import { CATEGORIA_EGRESO_LABEL } from "@/lib/db/types"
import { formatCOP, formatFecha } from "@/lib/format"
import { ActionButton } from "@/components/action-button"
import { anularEgresoAction } from "@/app/actions/egresos"
import { cn } from "@/lib/utils"

/** Egresos del mes. Los anulados se quedan a la vista (tachados) pero no suman en el cuadre; los de un cruce tampoco suman ni se anulan sueltos. */
export function EgresosList({ items, soportes }: { items: EgresoMes[]; soportes: Map<string, string> }) {
  if (items.length === 0) return <p className="text-muted-foreground">No hay egresos registrados este mes.</p>
  return (
    <ul className="divide-y divide-border">
      {items.map((e) => {
        const anulado = !!e.anulado_en
        const esCruce = !!e.comprobante_id
        const categoria = e.categoria === "otros" && e.categoria_otro ? `${CATEGORIA_EGRESO_LABEL[e.categoria]}: ${e.categoria_otro}` : CATEGORIA_EGRESO_LABEL[e.categoria]
        const href = e.soporte_path ? soportes.get(e.soporte_path) : undefined
        return (
          <li key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className={cn("min-w-0", anulado && "text-faint")}>
              <div className="flex items-baseline justify-between gap-4">
                <p className={cn("truncate text-[15px] font-semibold text-ink", anulado && "line-through")}>{e.concepto}</p>
                <p className="money shrink-0 text-[15px] font-bold text-ink">{formatCOP(e.monto)}</p>
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                <span className="rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-secondary">{categoria}</span>
                {e.evento ? <span className="truncate">{e.evento}</span> : null}
                <span className="tabular-nums">{formatFecha(e.fecha, true)}</span>
                {anulado ? <span className="font-medium text-warn">Anulado</span> : null}
                {esCruce ? <span className="rounded-md bg-club-soft px-1.5 py-0.5 text-xs font-medium text-club">Cruce</span> : null}
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer" className="font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
                    Ver soporte
                  </a>
                ) : null}
              </p>
            </div>
            {anulado || esCruce ? null : (
              <ActionButton action={anularEgresoAction.bind(null, e.id)} variant="outline" confirm="¿Anular este egreso?" className="shrink-0">
                Anular
              </ActionButton>
            )}
          </li>
        )
      })}
    </ul>
  )
}
