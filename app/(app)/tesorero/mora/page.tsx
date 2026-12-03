import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { pageSession } from "@/lib/auth/page"
import { enMora } from "@/lib/db/tesoreria"
import { categoriasDelClub } from "@/lib/db/admin"
import { diasEntre, formatFecha, hoyISO } from "@/lib/format"
import { JugadorAvatar } from "@/components/jugador-avatar"

// La lista por categoría se comparte con el grupo: solo nombres, sin montos. Los mensajes para
// enviarla viven en Recordatorios, la sección propia del tesorero.
export default async function MoraPage() {
  const s = await pageSession("tesorero")
  const hoy = hoyISO()
  const [mora, categorias] = await Promise.all([enMora(s.supabase, s.club_id, hoy), categoriasDelClub(s.supabase, s.club_id)])
  const mayorAtraso = mora.length ? Math.max(...mora.map((m) => diasEntre(m.desde, hoy))) : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Mora</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {mora.length} {mora.length === 1 ? "jugador" : "jugadores"}
            {mora.length ? <> con atraso de hasta <span className="money font-semibold text-warn">{mayorAtraso} días</span></> : null}
          </p>
        </div>
        <Link href="/tesorero/recordatorios" className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-ink hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:ring-offset-2 focus-visible:outline-none">
          Recordatorios <ArrowRight className="size-4" />
        </Link>
      </div>
      <p className="text-xs text-ink-muted">Sin montos: esta lista se comparte con el grupo.</p>

      {mora.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nadie en mora.</p>
      ) : (
        categorias.map((cat) => {
          const lista = mora.filter((m) => m.categoria === cat)
          if (!lista.length) return null
          return (
            <section key={cat}>
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                {cat}
                <span className="money rounded-md bg-warn-soft px-1.5 py-0.5 text-xs font-semibold text-warn">{lista.length}</span>
              </h2>
              <ul className="mt-1 divide-y divide-border">
                {lista.map((m) => {
                  const dias = diasEntre(m.desde, hoy)
                  return (
                    <li key={m.id}>
                      <Link href={`/jugadores/${m.id}`} className="flex items-center gap-3 py-2 transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
                        <JugadorAvatar nombre={m.nombre} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{m.nombre}</span>
                        <span className="hidden shrink-0 text-xs text-ink-muted sm:block">
                          {m.vencidas} {m.vencidas === 1 ? "cobro" : "cobros"} desde el <span className="tabular-nums">{formatFecha(m.desde, true)}</span>
                        </span>
                        <span className="money w-16 shrink-0 text-right text-sm font-bold text-warn">{dias} días</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )
}
