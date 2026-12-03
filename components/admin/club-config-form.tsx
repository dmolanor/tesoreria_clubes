"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ActionForm } from "@/components/action-form"
import { ActionButton } from "@/components/action-button"
import { actualizarClubAction, quitarLogoAction } from "@/app/actions/club"
import { PALETA_CLUB, temaClub } from "@/lib/club-tema"
import { cn } from "@/lib/utils"

/** Identidad del club: nombre, categorías, color de acento (paleta cerrada) y logo. */
export function ClubConfigForm({
  nombre,
  categorias,
  colorAcento,
  logoUrl,
}: {
  nombre: string
  categorias: string[]
  colorAcento: string
  logoUrl: string | null
}) {
  const [color, setColor] = useState(colorAcento)
  const [preview, setPreview] = useState<string | null>(null)
  const tema = temaClub(color)

  return (
    <ActionForm action={actualizarClubAction} className="space-y-5">
      {(pending) => (
        <>
          <div className="flex flex-wrap items-start gap-4">
            <div className="shrink-0">
              {preview || logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- logo del club desde Storage público
                <img src={preview ?? logoUrl!} alt="" className="size-16 rounded-lg border border-border object-cover" />
              ) : (
                <span className="flex size-16 items-center justify-center rounded-lg bg-club text-lg font-bold text-white">
                  {nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-52 flex-1 space-y-1.5">
              <Label htmlFor="club-logo">Logo</Label>
              <Input
                id="club-logo"
                name="logo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  setPreview(f ? URL.createObjectURL(f) : null)
                }}
              />
              <p className="text-xs text-ink-muted">PNG, JPG o WebP, hasta 2 MB. Si no subes uno, se usan las iniciales.</p>
              {logoUrl ? (
                <ActionButton type="button" variant="ghost" size="sm" action={quitarLogoAction}>
                  Quitar logo
                </ActionButton>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="club-nombre">Nombre del club</Label>
              <Input id="club-nombre" name="nombre" required defaultValue={nombre} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="club-categorias">Categorías</Label>
              <Input id="club-categorias" name="categorias" required defaultValue={categorias.join(", ")} placeholder="Élite, Junior" />
              <p className="text-xs text-ink-muted">Separadas por comas.</p>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Color del sitio</legend>
            <div className="flex flex-wrap gap-2">
              {PALETA_CLUB.map((c) => (
                <label
                  key={c.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm font-medium transition-colors duration-150 has-checked:border-ink",
                    color === c.id && "border-ink bg-subtle",
                  )}
                >
                  <input type="radio" name="color_acento" value={c.id} checked={color === c.id} onChange={() => setColor(c.id)} className="sr-only" />
                  <span aria-hidden className="size-5 shrink-0 rounded-md border border-black/10" style={{ backgroundColor: c.primary }} />
                  {c.nombre}
                </label>
              ))}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <span aria-hidden className="inline-flex h-9 items-center rounded-md px-3.5 text-sm font-medium text-white" style={{ backgroundColor: tema.primary }}>
                Botón principal
              </span>
              <span className="text-xs text-ink-muted">Así se verán el botón principal, el ítem activo y los enlaces.</span>
            </div>
          </fieldset>

          <Button type="submit" disabled={pending}>
            {pending ? "Guardando…" : "Guardar configuración"}
          </Button>
        </>
      )}
    </ActionForm>
  )
}
