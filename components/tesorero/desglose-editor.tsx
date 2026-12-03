"use client"

import { useMemo, useState } from "react"
import { CalendarDays, Wallet } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ActionForm } from "@/components/action-form"
import { aceptarConDesgloseAction } from "@/app/actions/comprobantes"
import { formatCOP, formatFecha } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface FilaDesglose {
  obligacion_id: string
  evento: string
  fecha_limite: string
  saldo: number
  propuesto: number
  regla: string | null
}

/** Propuesta del motor, editable línea por línea antes de aceptar. */
export function DesgloseEditor({ comprobanteId, monto, filas }: { comprobanteId: string; monto: number; filas: FilaDesglose[] }) {
  const inicial = useMemo(() => Object.fromEntries(filas.map((f) => [f.obligacion_id, f.propuesto])), [filas])
  const [valores, setValores] = useState<Record<string, number>>(inicial)
  const asignado = Object.values(valores).reduce((s, v) => s + (v || 0), 0)
  const sobrante = monto - asignado
  const excedidas = filas.filter((f) => (valores[f.obligacion_id] || 0) > f.saldo)
  const editado = filas.some((f) => (valores[f.obligacion_id] || 0) !== f.propuesto)
  const invalido = sobrante < 0 || excedidas.length > 0

  return (
    <ActionForm action={aceptarConDesgloseAction}>
      {(pending) => (
        <>
          <input type="hidden" name="comprobante_id" value={comprobanteId} />
          {filas.length === 0 ? <p className="text-muted-foreground">Como el jugador no tiene deudas pendientes, todo irá a saldo a favor.</p> : null}
          <ul className="divide-y divide-border">
            {filas.map((f) => {
              const v = valores[f.obligacion_id] || 0
              const cambiado = v !== f.propuesto
              const reglaLimpia = f.regla?.replace(/^propuesto por /, "").replaceAll('"', "").trim()
              const reglaVisible = reglaLimpia && !reglaLimpia.includes(f.evento) ? reglaLimpia : null
              return (
                <li key={f.obligacion_id} className="grid grid-cols-[1fr_130px] items-center gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{f.evento}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-ink-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays aria-hidden className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
                        Vence <span className="tabular-nums">{formatFecha(f.fecha_limite, true)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet aria-hidden className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
                        Debe <strong className="money font-semibold text-ink">{formatCOP(f.saldo)}</strong>
                      </span>
                      {f.propuesto > 0 && !cambiado && reglaVisible ? <span className="rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-secondary">{reglaVisible}</span> : null}
                      {cambiado ? <span className="rounded-md bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn">Ajuste manual</span> : null}
                    </p>
                  </div>
                  <Input
                    name={`monto:${f.obligacion_id}`}
                    inputMode="numeric"
                    aria-label={`Monto para ${f.evento}`}
                    value={v ? v.toLocaleString("es-CO") : ""}
                    placeholder="0"
                    onChange={(e) => setValores((p) => ({ ...p, [f.obligacion_id]: Number(e.target.value.replace(/[^\d]/g, "")) }))}
                    className={cn("money text-right", v > f.saldo && "border-warn")}
                  />
                </li>
              )
            })}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-border pt-3 text-[14px]">
            <div className="flex items-baseline justify-between gap-4"><dt className="text-ink-secondary">Asignado</dt><dd className="money font-semibold text-ink">{formatCOP(asignado)} <span className="font-normal text-ink-muted">de {formatCOP(monto)}</span></dd></div>
            {sobrante > 0 ? <div className="flex items-baseline justify-between gap-4"><dt className="text-ink-secondary">Saldo a favor</dt><dd className="money text-ink">{formatCOP(sobrante)}</dd></div> : null}
            {sobrante < 0 ? <div className="flex items-baseline justify-between gap-4"><dt className="font-medium text-warn">Te pasaste por</dt><dd className="money font-semibold text-warn">{formatCOP(-sobrante)}</dd></div> : null}
            {excedidas.length ? <p className="font-medium text-warn">Hay líneas por encima de lo que se debe.</p> : null}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="submit" disabled={pending || invalido}>
              {pending ? "Aceptando…" : editado ? "Aceptar con ajustes" : "Aceptar propuesta"}
            </Button>
            {editado ? (
              <Button type="button" variant="ghost" onClick={() => setValores(inicial)}>
                Volver a la propuesta
              </Button>
            ) : null}
          </div>
        </>
      )}
    </ActionForm>
  )
}
