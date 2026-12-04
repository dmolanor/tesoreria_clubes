"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ActionForm } from "@/components/action-form"
import { ActionButton } from "@/components/action-button"
import { anularCondonacionAction, condonarObligacionAction, editarMotivoCondonacionAction } from "@/app/actions/obligaciones"
import { formatCOP } from "@/lib/format"

/** Tesorería: condona todo el saldo o una parte, y gestiona lo ya condonado (motivo, anular). */
export function CondonarObligacion({
  obligacionId,
  saldo,
  condonado = 0,
  motivoCondonacion = null,
}: {
  obligacionId: string
  saldo: number
  condonado?: number
  motivoCondonacion?: string | null
}) {
  const [open, setOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  if (saldo <= 0 && condonado <= 0) return null

  return (
    <span className="inline-flex flex-wrap gap-2">
      {saldo > 0 ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" className="h-auto p-0 text-[13px] font-normal underline underline-offset-2">
              Condonar
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Condonar de {formatCOP(saldo)} pendientes</DialogTitle>
              <DialogDescription>
                El cobro conserva su monto original: lo condonado se descuenta del saldo y queda registrado con su motivo. Puedes condonar una parte y
                condonar más después.
              </DialogDescription>
            </DialogHeader>
            <ActionForm action={condonarObligacionAction} onSuccess={() => setOpen(false)} className="space-y-4">
              {(pending) => (
                <>
                  <input type="hidden" name="obligacion_id" value={obligacionId} />
                  <div className="space-y-1.5">
                    <Label htmlFor={`condonar-monto-${obligacionId}`}>Monto a condonar</Label>
                    <Input
                      id={`condonar-monto-${obligacionId}`}
                      name="monto"
                      inputMode="numeric"
                      required
                      defaultValue={saldo.toLocaleString("es-CO")}
                      className="money"
                    />
                    <p className="text-xs text-ink-muted">Déjalo en {formatCOP(saldo)} para condonar todo el saldo.</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`condonar-motivo-${obligacionId}`}>Motivo</Label>
                    <Textarea id={`condonar-motivo-${obligacionId}`} name="motivo" required rows={3} placeholder="Ej: entrenador del equipo este semestre" />
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={pending}>
                      {pending ? "Condonando…" : "Condonar"}
                    </Button>
                  </DialogFooter>
                </>
              )}
            </ActionForm>
          </DialogContent>
        </Dialog>
      ) : null}

      {condonado > 0 ? (
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" className="h-auto p-0 text-[13px] font-normal text-club underline underline-offset-2">
              Editar condonación
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Condonado {formatCOP(condonado)}</DialogTitle>
              <DialogDescription>Puedes corregir el motivo o anular la condonación completa. Al anularla, el saldo vuelve a ser cobrable.</DialogDescription>
            </DialogHeader>
            <ActionForm action={editarMotivoCondonacionAction} onSuccess={() => setEditOpen(false)} className="space-y-4">
              {(pending) => (
                <>
                  <input type="hidden" name="obligacion_id" value={obligacionId} />
                  <div className="space-y-1.5">
                    <Label htmlFor={`motivo-condonacion-${obligacionId}`}>Motivo</Label>
                    <Textarea id={`motivo-condonacion-${obligacionId}`} name="motivo" required rows={3} defaultValue={motivoCondonacion ?? ""} />
                  </div>
                  <DialogFooter>
                    <ActionButton type="button" variant="ghost" confirm="¿Anular la condonación?" action={anularCondonacionAction.bind(null, obligacionId)}>
                      Anular condonación
                    </ActionButton>
                    <Button type="submit" disabled={pending}>
                      {pending ? "Guardando…" : "Guardar motivo"}
                    </Button>
                  </DialogFooter>
                </>
              )}
            </ActionForm>
          </DialogContent>
        </Dialog>
      ) : null}
    </span>
  )
}
