"use client"

import { useState } from "react"
import Link from "next/link"
import { FileImage } from "lucide-react"
import type { ComprobantePendiente } from "@/lib/db/tesoreria"
import type { EstadoCuenta } from "@/lib/db/types"
import { formatCOP, formatFecha } from "@/lib/format"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { StateChip } from "@/components/state-chip"
import { DesgloseEditor, type FilaDesglose } from "@/components/tesorero/desglose-editor"
import { RechazarForm } from "@/components/tesorero/rechazar-form"
import { cn } from "@/lib/utils"

export interface DetalleComprobante {
  href: string | null
  esPdf: boolean
  debe: number
  estadoCuenta: EstadoCuenta
  saldoAFavor: number
  filas: FilaDesglose[]
}

/** Bandeja en dos zonas: lista compacta a la izquierda, comprobante seleccionado fijo a la derecha. */
export function ComprobantesWorkspace({
  items,
  detalles,
}: {
  items: ComprobantePendiente[]
  detalles: Record<string, DetalleComprobante>
}) {
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null)
  const seleccionado = items.find((c) => c.id === seleccionadoId) ?? items[0]
  if (!seleccionado) return <p className="text-muted-foreground">No hay comprobantes pendientes por revisar — estás al día.</p>
  const detalle = detalles[seleccionado.id]

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-0">
      <div className="lg:border-r lg:border-border lg:pr-6">
      <ul className="divide-y divide-border" aria-label="Comprobantes pendientes">
        {items.map((c) => {
          const activo = c.id === seleccionado.id
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setSeleccionadoId(c.id)}
                aria-current={activo ? "true" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none",
                  activo ? "bg-subtle" : "hover:bg-subtle/60",
                )}
              >
                <JugadorAvatar nombre={c.miembro} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{c.miembro}</span>
                  <span className="block text-xs text-ink-muted tabular-nums">
                    {formatFecha(c.fecha_pago, true)}
                    {c.revision.requiere ? <span className="font-sans font-medium text-warn"> — requiere revisión</span> : null}
                  </span>
                </span>
                <span className="money shrink-0 text-sm font-bold text-ink">{formatCOP(c.monto)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      </div>

      <section className="border-t border-border pt-5 lg:sticky lg:top-6 lg:border-t-0 lg:pt-0 lg:pl-8" aria-label={`Detalle de ${seleccionado.miembro}`}>
        <div className="flex items-start gap-3">
          <JugadorAvatar nombre={seleccionado.miembro} className="mt-0.5 size-9 text-[13px]" />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-4">
              <p className="truncate text-[15px] font-semibold text-ink">{seleccionado.miembro}</p>
              <p className="money shrink-0 text-lg font-bold text-ink">{formatCOP(seleccionado.monto)}</p>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-ink-secondary">
              <span>Pagó el <span className="tabular-nums">{formatFecha(seleccionado.fecha_pago, true)}</span></span>
              {detalle ? <StateChip estado={detalle.estadoCuenta} /> : null}
              {detalle ? <span>Debe <strong className="money text-ink">{formatCOP(detalle.debe)}</strong></span> : null}
              {detalle && detalle.saldoAFavor > 0 ? <span className="money text-club">{formatCOP(detalle.saldoAFavor)} a favor</span> : null}
              <Link href={`/jugadores/${seleccionado.miembro_id}`} className="font-medium text-club hover:underline">Ver jugador</Link>
            </div>
            {seleccionado.revision.requiere ? <p className="mt-1 text-[13px] font-medium text-warn">{seleccionado.revision.motivos.join(", ")}</p> : null}
          </div>
        </div>

        <div className="mt-4 grid items-start gap-5 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div className="rounded-lg border border-border bg-subtle/50 p-2">
            {detalle?.href ? (
              detalle.esPdf ? (
                <a href={detalle.href} target="_blank" className="flex min-h-40 items-center justify-center rounded-md bg-surface px-4 text-center text-sm font-medium text-club hover:underline">
                  Abrir PDF del comprobante
                </a>
              ) : (
                <a href={detalle.href} target="_blank">
                  {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de Storage, temporal */}
                  <img src={detalle.href} alt={`Comprobante de ${seleccionado.miembro}`} className="max-h-[480px] w-full rounded-md object-contain" />
                </a>
              )
            ) : (
              <p className="flex min-h-40 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-muted-foreground">
                <FileImage aria-hidden className="size-8 text-ink-muted" strokeWidth={1.5} />
                Sin archivo (dato demo)
              </p>
            )}
          </div>
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Cómo se aplicaría</h2>
            {detalle ? (
              <>
                <DesgloseEditor key={seleccionado.id} comprobanteId={seleccionado.id} monto={seleccionado.monto} filas={detalle.filas} />
                <div className="mt-4 border-t border-border pt-4">
                  <RechazarForm key={`rechazo-${seleccionado.id}`} comprobanteId={seleccionado.id} />
                </div>
              </>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
