import Link from "next/link"
import { pageSession } from "@/lib/auth/page"
import { bandeja, reglasDelClub } from "@/lib/db/tesoreria"
import { formatCOP, formatFecha, hoyISO } from "@/lib/format"
import { aniosDisponibles, parseAnio, type AnioFiltro } from "@/lib/anio"
import { AnioFilter } from "@/components/anio-filter"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { ComprobantesWorkspace, type DetalleComprobante } from "@/components/tesorero/comprobantes-workspace"
import { estadosDeCuenta, urlsFirmadas } from "@/lib/db/cuenta"
import type { FilaDesglose } from "@/components/tesorero/desglose-editor"
import { cn } from "@/lib/utils"

const FILTROS = [
  { v: "pendiente", label: "Por revisar" },
  { v: "aceptado", label: "Aceptados" },
  { v: "rechazado", label: "Rechazados" },
] as const
type Filtro = (typeof FILTROS)[number]["v"]

export default async function ComprobantesPage(props: PageProps<"/tesorero/comprobantes">) {
  const s = await pageSession("tesorero")
  const sb = s.supabase
  const { estado: raw, anio: rawAnio } = await props.searchParams
  const estado: Filtro = FILTROS.some((f) => f.v === raw) ? (raw as Filtro) : "pendiente"

  let anioFiltro: React.ReactNode = null
  let contenido: React.ReactNode
  if (estado === "pendiente") {
    const [items, reglas] = await Promise.all([bandeja(sb, s.club_id), reglasDelClub(sb, s.club_id)])
    const nombreRegla = new Map(reglas.map((r) => [r.id, r.nombre]))
    const [urls, cuentas] = await Promise.all([
      urlsFirmadas(sb, items.map((c) => c.archivo_path)),
      estadosDeCuenta(sb, s.club_id, items.map((c) => c.miembro_id)),
    ])
    const detalles: Record<string, DetalleComprobante> = Object.fromEntries(
      items.map((c) => {
        const cuenta = cuentas.get(c.miembro_id)
        const filas: FilaDesglose[] = c.pendientes.map((p) => {
          const lineas = c.propuesta.lineas.filter((l) => l.obligacion_id === p.obligacion_id)
          const regla = lineas[0]?.regla_aplicada ? nombreRegla.get(lineas[0].regla_aplicada) : undefined
          return {
            obligacion_id: p.obligacion_id,
            evento: p.evento,
            fecha_limite: p.fecha_limite,
            saldo: p.saldo_pendiente,
            propuesto: lineas.reduce((sum, l) => sum + l.monto_aplicado, 0),
            regla: regla ? `propuesto por "${regla}"` : null,
          }
        })
        return [
          c.id,
          {
            href: c.archivo_path ? (urls.get(c.archivo_path) ?? null) : null,
            esPdf: !!c.archivo_path?.endsWith(".pdf"),
            debe: cuenta?.total_pendiente ?? 0,
            estadoCuenta: cuenta?.estado ?? "al_dia",
            saldoAFavor: cuenta?.saldo_a_favor ?? 0,
            filas,
          } satisfies DetalleComprobante,
        ]
      }),
    )
    contenido = <ComprobantesWorkspace items={items} detalles={detalles} />
  } else {
    const { data: fechas } = await sb.from("comprobantes").select("fecha_pago").eq("club_id", s.club_id).eq("estado", estado)
    const aniosHist = aniosDisponibles((fechas ?? []).map((f) => f.fecha_pago), hoyISO())
    const anioHist: AnioFiltro = parseAnio(rawAnio, aniosHist, "todos")
    let qHist = sb
      .from("comprobantes")
      .select(
        "id, monto, fecha_pago, motivo_rechazo, jugador:miembros!comprobantes_club_id_miembro_id_fkey(nombre), revisor:miembros!comprobantes_club_id_revisado_por_fkey(nombre)",
      )
      .eq("club_id", s.club_id)
      .eq("estado", estado)
      .order("created_at", { ascending: false })
      .limit(200)
    if (anioHist !== "todos") qHist = qHist.gte("fecha_pago", `${anioHist}-01-01`).lt("fecha_pago", `${anioHist + 1}-01-01`)
    const { data, error } = await qHist
    if (error) throw error
    anioFiltro = <AnioFilter anios={aniosHist} actual={anioHist} pathname="/tesorero/comprobantes" params={{ estado }} />
    contenido = (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Jugador</TableHead>
            <TableHead className="text-right">Monto</TableHead>
            <TableHead>Fecha de pago</TableHead>
            <TableHead>Revisado por</TableHead>
            {estado === "rechazado" ? <TableHead>Motivo</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {(data ?? []).map((c) => (
            <TableRow key={c.id}>
              <TableCell>
                <Link href={`/tesorero/comprobantes/${c.id}`} className="flex items-center gap-2.5 font-medium hover:underline">
                  {c.jugador?.nombre ? <JugadorAvatar nombre={c.jugador.nombre} /> : null}
                  {c.jugador?.nombre}
                </Link>
              </TableCell>
              <TableCell className="money text-right font-medium">{formatCOP(Number(c.monto))}</TableCell>
              <TableCell className="money text-ink-muted">{formatFecha(c.fecha_pago, true)}</TableCell>
              <TableCell className="text-muted-foreground">{c.revisor?.nombre ?? "—"}</TableCell>
              {estado === "rechazado" ? <TableCell className="whitespace-normal">{c.motivo_rechazo}</TableCell> : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Comprobantes</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">{estado === "pendiente" ? "Aprueba o pide revisión, uno por uno" : estado === "aceptado" ? "Ya aplicados a un cobro" : "Devueltos al jugador con motivo"}</p>
        </div>
        <div className="flex gap-1" role="tablist" aria-label="Estado">
          {FILTROS.map((f) => (
            <Link
              key={f.v}
              href={`/tesorero/comprobantes?estado=${f.v}`}
              aria-current={estado === f.v ? "page" : undefined}
              className={cn("flex min-h-9 items-center rounded-md px-3 text-[13px] font-medium focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none", estado === f.v ? "bg-ink text-surface" : "bg-subtle text-ink-secondary hover:text-ink")}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>
      {anioFiltro}
      <div className="overflow-x-auto">{contenido}</div>
    </div>
  )
}
