import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { tareasDelClub } from "@/lib/db/tareas"
import { formatFecha } from "@/lib/format"
import { ActionButton } from "@/components/action-button"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { cancelarTareaAction } from "@/app/actions/tareas"

/**
 * Sección "Tareas pendientes" para administración y tesorería. Se fetchea sola (`clubId` es lo
 * único que necesita) para que insertarla en una página sea una sola línea.
 */
export async function TareasPendientes({ clubId, esAdmin = false }: { clubId: string; esAdmin?: boolean }) {
  const sb = await createClient()
  const tareas = await tareasDelClub(sb, clubId)
  if (tareas.length === 0) return null

  return (
    <section>
      <hr className="border-border" />
      <h2 className="mt-5 text-[15px] font-semibold text-ink">Tareas pendientes</h2>
      <div className="mt-2 max-w-3xl space-y-5">
        {tareas.map((t) => (
          <div key={t.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p className="text-[15px] font-semibold text-ink">{t.nombre}</p>
              <p className="flex items-baseline gap-3 text-[13px]">
                <span className="money text-ink-secondary">
                  {t.completadas}/{t.total} hechas
                </span>
                <span className="tabular-nums text-ink-muted">vence {formatFecha(t.fecha_limite, true)}</span>
                {esAdmin ? (
                  <ActionButton variant="ghost" size="sm" confirm="¿Cancelar esta tarea?" action={cancelarTareaAction.bind(null, t.id)}>
                    Cancelar
                  </ActionButton>
                ) : null}
              </p>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-muted" role="progressbar" aria-valuenow={t.total ? Math.round((t.completadas / t.total) * 100) : 0} aria-valuemin={0} aria-valuemax={100} aria-label={`${t.completadas} de ${t.total} hechas`}>
              <div className="h-full bg-club transition-[width] duration-200" style={{ width: `${t.total ? (t.completadas / t.total) * 100 : 0}%` }} />
            </div>
            {t.pendientes.length > 0 ? (
              <ul className="mt-2 divide-y divide-border">
                {t.pendientes.map((p) => (
                  <li key={p.id}>
                    <Link href={`/jugadores/${p.id}`} className="flex items-center gap-3 py-1.5 transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
                      <JugadorAvatar nombre={p.nombre} />
                      <span className="truncate text-sm text-ink">{p.nombre}</span>
                      <span className="ml-auto shrink-0 rounded-md bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn">Falta</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-[13px] text-ink-secondary">Todos la hicieron.</p>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
