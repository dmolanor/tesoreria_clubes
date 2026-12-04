import Link from "next/link"
import { ArrowLeft, FileImage } from "lucide-react"
import { notFound } from "next/navigation"
import { pageSession } from "@/lib/auth/page"
import { comprobantesDe, urlsFirmadas } from "@/lib/db/cuenta"
import { formatCOP, formatFecha } from "@/lib/format"
import { StateChip } from "@/components/state-chip"

// Detalle de un comprobante propio: el jugador ve la imagen que subió y cómo quedó aplicado.
export default async function MiComprobante(props: PageProps<"/jugador/comprobantes/[id]">) {
  const s = await pageSession("jugador")
  const { id } = await props.params
  const [c] = (await comprobantesDe(s.supabase, { ids: [id] })).filter((x) => x.id === id)
  // comprobantesDe no filtra por dueño: sin esto, un jugador podría abrir el de otro cambiando el id.
  const { data: propio } = await s.supabase.from("comprobantes").select("id").eq("id", id).eq("miembro_id", s.usuario.id).maybeSingle()
  if (!c || !propio) notFound()
  const urls = await urlsFirmadas(s.supabase, [c.archivo_path])
  const href = c.archivo_path ? urls.get(c.archivo_path) : undefined

  return (
    <div className="space-y-4">
      <Link href="/jugador" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-ink">
        <ArrowLeft className="size-4" /> Mis cobros
      </Link>

      <div className="flex items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <StateChip estado={c.esCruce ? "aceptado" : c.estado} />
          {c.esCruce ? <span className="rounded-md bg-club-soft px-2 py-0.5 text-xs font-medium text-club">Cruce</span> : null}
          <span className="text-sm text-ink-secondary">
            Pagado el <span className="tabular-nums">{formatFecha(c.fecha_pago, true)}</span>
          </span>
        </div>
        <p className="money shrink-0 text-xl font-bold text-ink">{formatCOP(c.monto)}</p>
      </div>

      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="rounded-lg border border-border bg-subtle/50 p-2">
          {href ? (
            c.archivo_path?.endsWith(".pdf") ? (
              <a href={href} target="_blank" className="flex min-h-40 items-center justify-center rounded-md bg-surface px-4 text-center text-sm font-medium text-club hover:underline">
                Abrir PDF del comprobante
              </a>
            ) : (
              <a href={href} target="_blank">
                {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de Storage, temporal */}
                <img src={href} alt="Tu comprobante" className="max-h-[480px] w-full rounded-md object-contain" />
              </a>
            )
          ) : (
            <p className="flex min-h-40 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-muted-foreground">
              <FileImage aria-hidden className="size-8 text-ink-muted" strokeWidth={1.5} />
              Sin archivo (dato demo)
            </p>
          )}
        </div>

        <section>
          <h2 className="text-[15px] font-semibold text-ink">Cómo quedó aplicado</h2>
          {c.estado === "rechazado" ? (
            <p className="mt-2 text-sm">
              <span className="font-medium text-warn">Motivo del rechazo:</span> {c.motivo_rechazo}
            </p>
          ) : null}
          {c.estado === "pendiente" ? <p className="mt-2 text-sm text-ink-secondary">Todavía está en revisión por la tesorería.</p> : null}
          {c.desglose.length || c.saldo_a_favor > 0 ? (
            <ul className="mt-2 divide-y divide-border">
              {c.desglose.map((d, i) => (
                <li key={i} className="flex items-baseline justify-between gap-6 py-2 text-sm">
                  <span className="min-w-0 truncate text-ink-secondary">{d.evento}</span>
                  <span className="money shrink-0 font-medium text-ink">{formatCOP(d.monto)}</span>
                </li>
              ))}
              {c.saldo_a_favor > 0 ? (
                <li className="flex items-baseline justify-between gap-6 py-2 text-sm">
                  <span className="text-ink-secondary">Saldo a favor</span>
                  <span className="money shrink-0 font-medium text-club">{formatCOP(c.saldo_a_favor)}</span>
                </li>
              ) : null}
            </ul>
          ) : c.estado === "aceptado" ? (
            <p className="mt-2 text-sm text-ink-secondary">Sin detalle de aplicación.</p>
          ) : null}
        </section>
      </div>
    </div>
  )
}
