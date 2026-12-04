"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/native-select"
import { ActionForm } from "@/components/action-form"
import { entrarComoDemo, enviarEnlace, verificarCodigo } from "@/app/actions/session"

/** Entrar con código: pedimos el correo, Supabase manda un código de 6 dígitos y se escribe aquí mismo. */
export function MagicLinkForm() {
  const [correo, setCorreo] = useState("")
  const [paso, setPaso] = useState<"correo" | "codigo">("correo")

  if (paso === "codigo") {
    return (
      <ActionForm action={verificarCodigo} className="space-y-3">
        {(pending) => (
          <>
            <input type="hidden" name="correo" value={correo} />
            <p className="text-sm text-ink-secondary">
              Te enviamos un código a <strong className="text-ink">{correo}</strong>. Escríbelo aquí; no necesitas abrir ningún enlace.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="codigo">Código del correo</Label>
              <Input
                id="codigo"
                name="codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                placeholder="123456"
                className="text-center text-lg tracking-[0.35em] tabular-nums"
              />
            </div>
            <Button type="submit" disabled={pending} className="w-full bg-club text-white hover:bg-club-hover">
              {pending ? "Verificando…" : "Entrar"}
            </Button>
            <button
              type="button"
              onClick={() => setPaso("correo")}
              className="w-full text-center text-[13px] font-medium text-club hover:underline focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none"
            >
              Usar otro correo o pedir otro código
            </button>
            <p className="text-center text-xs text-ink-muted">El mismo correo también trae un enlace, por si prefieres entrar así.</p>
          </>
        )}
      </ActionForm>
    )
  }

  return (
    <ActionForm action={enviarEnlace} onSuccess={() => setPaso("codigo")} className="space-y-3">
      {(pending) => (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="correo">Tu correo</Label>
            <Input id="correo" name="correo" type="email" autoComplete="email" required placeholder="nombre@correo.com" value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </div>
          <Button type="submit" disabled={pending} className="w-full bg-club text-white hover:bg-club-hover">
            {pending ? "Enviando…" : "Enviarme un código para entrar"}
          </Button>
        </>
      )}
    </ActionForm>
  )
}

export interface CuentaDemo {
  correo: string
  nombre: string
  etiqueta: string
}

export function DemoLoginForm({ cuentas }: { cuentas: CuentaDemo[] }) {
  return (
    <ActionForm action={entrarComoDemo} className="space-y-3">
      {(pending) => (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="demo-correo">Entrar como</Label>
            <NativeSelect id="demo-correo" name="correo" required>
              {cuentas.map((c) => (
                <option key={c.correo} value={c.correo}>
                  {c.nombre} · {c.etiqueta}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clave">Clave demo</Label>
            <Input id="clave" name="clave" type="password" required autoComplete="current-password" />
          </div>
          <Button type="submit" variant="outline" disabled={pending} className="w-full">
            {pending ? "Entrando…" : "Entrar a la demo"}
          </Button>
        </>
      )}
    </ActionForm>
  )
}
