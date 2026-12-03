"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ActionForm } from "@/components/action-form"
import { actualizarPerfilAction } from "@/app/actions/perfil"

/** Lo que cada quien puede cambiar de sí mismo: nombre y celular. */
export function PerfilForm({ nombre, telefono, correo }: { nombre: string; telefono: string | null; correo: string }) {
  return (
    <ActionForm action={actualizarPerfilAction} className="space-y-4">
      {(pending) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="perfil-nombre">Nombre</Label>
              <Input id="perfil-nombre" name="nombre" required autoComplete="name" defaultValue={nombre} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="perfil-telefono">Celular</Label>
              <Input id="perfil-telefono" name="telefono" type="tel" inputMode="tel" autoComplete="tel" placeholder="300 123 4567" defaultValue={telefono ?? ""} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="perfil-correo">Correo</Label>
            <Input id="perfil-correo" value={correo} disabled readOnly />
            <p className="text-xs text-ink-muted">Con este correo entras a la plataforma. No se cambia desde aquí.</p>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Guardando…" : "Guardar mis datos"}
          </Button>
        </>
      )}
    </ActionForm>
  )
}
