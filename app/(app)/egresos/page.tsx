import Link from "next/link"
import { pageSession } from "@/lib/auth/page"
import { egresosMes } from "@/lib/db/egresos"
import { eventosDelClub } from "@/lib/db/admin"
import { urlsFirmadas } from "@/lib/db/cuenta"
import { rangoMes } from "@/lib/cuadre"
import { formatCOP, formatMes, hoyISO } from "@/lib/format"
import { EgresoForm } from "@/components/egresos/egreso-form"
import { EgresosList } from "@/components/egresos/egresos-list"
import { ActivityPanel } from "@/components/activity-panel"
import { cn } from "@/lib/utils"

function mesesHasta(hoy: string, n: number): string[] {
  const [y, m] = hoy.split("-").map(Number)
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 10))
}

export default async function EgresosPage(props: PageProps<"/egresos">) {
  const s = await pageSession("tesorero", "administrativo")
  const sb = s.supabase
  const meses = mesesHasta(hoyISO(), 4)
  const { mes: raw } = await props.searchParams
  const mes = typeof raw === "string" && meses.includes(raw) ? raw : meses[0]

  const [egresos, eventos] = await Promise.all([egresosMes(sb, s.club_id, mes), eventosDelClub(sb, s.club_id)])
  const soportes = await urlsFirmadas(sb, egresos.items.map((e) => e.soporte_path))
  const activos = eventos.filter((e) => e.estado === "activo").map((e) => ({ id: e.id, nombre: e.nombre }))
  // El formulario solo acepta fechas del mes que se está viendo (y nunca futuras).
  const { inicio, fin } = rangoMes(mes)
  const ultimoDia = new Date(Date.parse(`${fin}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)
  const fechaMax = ultimoDia < hoyISO() ? ultimoDia : hoyISO()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Egresos</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {egresos.vigentes === 0 ? (
              <>Sin egresos en {formatMes(mes).toLowerCase()}</>
            ) : (
              <>
                <span className="money font-semibold text-ink">{formatCOP(egresos.total)}</span> en {egresos.vigentes}{" "}
                {egresos.vigentes === 1 ? "egreso" : "egresos"}, descontados del cuadre
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-1" aria-label="Mes">
          {meses.map((m) => (
            <Link
              key={m}
              href={`/egresos?mes=${m}`}
              aria-current={m === mes ? "page" : undefined}
              className={cn(
                "flex min-h-9 items-center rounded-md px-3 text-[13px] font-medium focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none",
                m === mes ? "bg-ink text-surface" : "bg-subtle text-ink-secondary hover:text-ink",
              )}
            >
              {formatMes(m)}
            </Link>
          ))}
        </div>
      </div>

      <section className="max-w-3xl">
        <EgresoForm min={inicio} max={fechaMax} eventos={activos} />
        <div className="mt-2">
          <EgresosList items={egresos.items} soportes={soportes} />
        </div>
      </section>

      <hr className="border-border" />
      <ActivityPanel tipos={["egreso_registrado", "egreso_anulado", "cruce_registrado"]} />
    </div>
  )
}
