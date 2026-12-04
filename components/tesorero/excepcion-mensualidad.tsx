"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/native-select"
import { ActionForm } from "@/components/action-form"
import { ActionButton } from "@/components/action-button"
import { guardarExcepcionAction, quitarExcepcionAction } from "@/app/actions/excepciones"
import { formatCOP } from "@/lib/format"
import type { ExcepcionMensualidad, TipoExcepcion } from "@/lib/db/types"

export function etiquetaExcepcion(e: Pick<ExcepcionMensualidad, "tipo" | "valor">): string {
  if (e.tipo === "exencion") return "Exento de mensualidad"
  if (e.tipo === "monto_fijo") return `Mensualidad fija ${formatCOP(e.valor ?? 0)}`
  return `−${e.valor ?? 0}% en mensualidad`
}

/** Excepción permanente de mensualidad de un jugador (entrenadores y similares). Solo aplica a mensualidades nuevas. */
export function ExcepcionMensualidadForm({
  miembroId,
  excepcion,
}: {
  miembroId: string
  excepcion: ExcepcionMensualidad | null
}) {
  const [tipo, setTipo] = useState<TipoExcepcion>(excepcion?.tipo ?? "porcentaje")
  return (
    <div className="space-y-3">
      <ActionForm action={guardarExcepcionAction} className="space-y-3">
        {(pending) => (
          <>
            <input type="hidden" name="miembro_id" value={miembroId} />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="excepcion-tipo">Tipo</Label>
                <NativeSelect id="excepcion-tipo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoExcepcion)}>
                  <option value="porcentaje">Descuento en porcentaje</option>
                  <option value="monto_fijo">Monto fijo</option>
                  <option value="exencion">No paga mensualidad</option>
                </NativeSelect>
              </div>
              {tipo !== "exencion" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="excepcion-valor">{tipo === "porcentaje" ? "Porcentaje que no paga (1 a 100)" : "Cuánto paga al mes"}</Label>
                  <Input
                    id="excepcion-valor"
                    name="valor"
                    inputMode="numeric"
                    required
                    defaultValue={excepcion?.valor ?? ""}
                    placeholder={tipo === "porcentaje" ? "30" : "84000"}
                    className="money"
                  />
                </div>
              ) : null}
              <div className="space-y-1.5">
                <Label htmlFor="excepcion-motivo">Motivo</Label>
                <Input id="excepcion-motivo" name="motivo" required defaultValue={excepcion?.motivo ?? ""} placeholder="Entrenador" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={pending} variant="outline">
                {pending ? "Guardando…" : excepcion ? "Actualizar excepción" : "Guardar excepción"}
              </Button>
              {excepcion ? (
                <ActionButton type="button" variant="ghost" confirm="¿Quitar la excepción?" action={quitarExcepcionAction.bind(null, miembroId)}>
                  Quitar excepción
                </ActionButton>
              ) : null}
            </div>
          </>
        )}
      </ActionForm>
      <p className="text-xs text-ink-muted">Aplica solo a las mensualidades que se creen desde ahora. No cambia cobros ya creados ni otros conceptos.</p>
    </div>
  )
}
