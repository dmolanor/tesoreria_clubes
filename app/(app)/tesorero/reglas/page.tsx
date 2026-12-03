import { ArrowDown, ArrowUp } from "lucide-react"
import { pageSession } from "@/lib/auth/page"
import { reglasDelClub } from "@/lib/db/tesoreria"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ActionButton } from "@/components/action-button"
import { AgregarReglaForm } from "@/components/tesorero/agregar-regla-form"
import { eliminarReglaAction, moverReglaAction, toggleReglaAction } from "@/app/actions/reglas"
import { cn } from "@/lib/utils"

const DESCRIPCION = {
  monto_exacto: "Coincidencia exacta con un cobro, aunque haya deudas más antiguas.",
  evento_especifico: "Este cobro se cubre antes que cualquier otro.",
  mas_antiguo_primero: "Deuda más antigua primero. Siempre última, no se puede desactivar.",
}

// Tesorero edita; administrador ve en modo lectura (docs/03).
export default async function ReglasPage() {
  const s = await pageSession("tesorero", "administrativo")
  const puedeEditar = s.roles.includes("tesorero")
  const [reglas, { data: activos }] = await Promise.all([
    reglasDelClub(s.supabase, s.club_id),
    s.supabase.from("eventos_cobro").select("id, nombre").eq("club_id", s.club_id).eq("estado", "activo").order("fecha_limite"),
  ])
  const conRegla = new Set(reglas.map((r) => (r.parametros as { evento_id?: string }).evento_id).filter(Boolean))
  const eventos = (activos ?? []).filter((e) => !conRegla.has(e.id))

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Reglas de conciliación</h1>
        <p className="mt-0.5 text-sm text-ink-secondary">Se evalúan en este orden sobre lo que queda del pago{!puedeEditar ? " — solo el tesorero puede cambiarlas" : ""}.</p>
      </div>
      <Card>
        <CardContent>
          <ol className="space-y-2">
            {reglas.map((r, i) => {
              const fifo = r.tipo === "mas_antiguo_primero"
              return (
                <li key={r.id} className={cn("flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center", !r.activa && "border-dashed text-muted-foreground")}>
                  <span className="text-[24px] font-bold tabular-nums text-faint">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">
                      {r.nombre} {!r.activa ? <span className="text-[13px] font-medium">(desactivada)</span> : null}
                    </p>
                    <p className="text-[13px] text-muted-foreground">{DESCRIPCION[r.tipo]}</p>
                  </div>
                  {puedeEditar ? (
                    <div className="flex shrink-0 gap-1">
                      {!fifo ? (
                        <>
                          <ActionButton variant="ghost" size="icon" aria-label="Subir prioridad" disabled={i === 0} action={moverReglaAction.bind(null, r.id, "arriba")}>
                            <ArrowUp />
                          </ActionButton>
                          <ActionButton variant="ghost" size="icon" aria-label="Bajar prioridad" disabled={reglas[i + 1]?.tipo === "mas_antiguo_primero"} action={moverReglaAction.bind(null, r.id, "abajo")}>
                            <ArrowDown />
                          </ActionButton>
                          <ActionButton variant="outline" action={toggleReglaAction.bind(null, r.id, !r.activa)}>
                            {r.activa ? "Desactivar" : "Activar"}
                          </ActionButton>
                        </>
                      ) : (
                        <span className="text-[13px] text-muted-foreground">Respaldo fijo</span>
                      )}
                      {r.tipo === "evento_especifico" ? (
                        <ActionButton variant="ghost" confirm="¿Eliminar?" action={eliminarReglaAction.bind(null, r.id)}>
                          Eliminar
                        </ActionButton>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ol>
        </CardContent>
      </Card>

      {puedeEditar ? (
        <Card>
          <CardHeader>
            <CardTitle>Priorizar un cobro</CardTitle>
            <CardDescription>{DESCRIPCION.evento_especifico} Útil, por ejemplo, para asegurar el team fee de un torneo.</CardDescription>
          </CardHeader>
          <CardContent>
            <AgregarReglaForm eventos={eventos.map((e) => ({ id: e.id, nombre: e.nombre }))} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
