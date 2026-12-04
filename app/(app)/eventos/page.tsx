import Link from "next/link"
import { pageSession } from "@/lib/auth/page"
import { alcanceLabel, categoriasDelClub, eventosDelClub, opcionesJugadores, progresoEventos, type Progreso } from "@/lib/db/admin"
import { formatCOP, formatFecha, hoyISO } from "@/lib/format"
import { aniosDisponibles, esDelAnio, parseAnio } from "@/lib/anio"
import { AnioFilter } from "@/components/anio-filter"
import { TIPO_COBRO_LABEL, type EventoCobro } from "@/lib/db/types"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table"
import { ProgressBar } from "@/components/progress-bar"
import { NuevoEvento } from "@/components/admin/nuevo-evento"
import { ActivityPanel } from "@/components/activity-panel"
import { SortableHead } from "@/components/sortable-head"
import { parseSort, sortRows, type SortColumns } from "@/lib/sort"

interface Fila {
  e: EventoCobro
  p: Progreso | undefined
  alcance: string
}

const COLUMNAS: SortColumns<Fila> = {
  evento: { kind: "text", value: (f) => f.e.nombre },
  alcance: { kind: "text", value: (f) => f.alcance },
  monto: { kind: "number", value: (f) => Number(f.e.monto) },
  vence: { kind: "date", value: (f) => f.e.fecha_limite },
  // Solo los eventos activos muestran progreso; los demás van al final.
  progreso: { kind: "number", value: (f) => (f.e.estado === "activo" && f.p?.total ? f.p.pagadas / f.p.total : null) },
}

export default async function EventosPage(props: PageProps<"/eventos">) {
  const s = await pageSession("administrativo", "tesorero")
  const puedeCrear = s.roles.includes("administrativo") || s.roles.includes("tesorero")
  const searchParams = await props.searchParams
  const orden = parseSort(searchParams, COLUMNAS)
  const sb = s.supabase
  const [eventos, progreso, jugadores, categorias] = await Promise.all([
    eventosDelClub(sb, s.club_id),
    progresoEventos(sb, s.club_id),
    opcionesJugadores(sb, s.club_id),
    categoriasDelClub(sb, s.club_id),
  ])
  const anios = aniosDisponibles(eventos.map((e) => e.fecha_limite), hoyISO())
  const anio = parseAnio(searchParams.anio, anios, Number(hoyISO().slice(0, 4)))
  const eventosAnio = eventos.filter((e) => esDelAnio(e.fecha_limite, anio))
  // Sin orden elegido: activos primero, del vencimiento más reciente al más antiguo.
  const porDefecto = [...eventosAnio].sort((a, b) =>
    a.estado === b.estado ? b.fecha_limite.localeCompare(a.fecha_limite) : a.estado === "activo" ? -1 : 1,
  )
  const filas = sortRows(
    porDefecto.map((e) => {
      const p = progreso.get(e.id)
      return { e, p, alcance: alcanceLabel(e, e.alcance === "individual" ? p?.total : undefined) }
    }),
    COLUMNAS,
    orden,
  )
  const anioParam = anio === "todos" ? undefined : String(anio)
  const head = (col: keyof typeof COLUMNAS & string, label: string, align?: "right", className?: string) => (
    <SortableHead col={col} label={label} column={COLUMNAS[col]} sort={orden} pathname="/eventos" params={{ anio: anioParam }} align={align} className={className} />
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Eventos de cobro</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">Activos primero, por vencimiento</p>
        </div>
        {puedeCrear ? <NuevoEvento jugadores={jugadores} categorias={categorias} /> : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AnioFilter anios={anios} actual={anio} pathname="/eventos" params={{ orden: orden?.col, dir: orden?.dir }} />
        <p className="money text-sm text-ink-secondary">{eventosAnio.length} {eventosAnio.length === 1 ? "cobro" : "cobros"}</p>
      </div>
      {eventosAnio.length === 0 ? <p className="text-sm text-muted-foreground">Sin cobros en este año.</p> : null}
      <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {head("evento", "Evento")}
                {head("alcance", "Alcance")}
                {head("monto", "Monto", "right")}
                {head("vence", "Vence")}
                {head("progreso", "Progreso", undefined, "w-48")}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map(({ e, p, alcance }) => {
                return (
                  <TableRow key={e.id} className={e.estado === "cancelado" ? "text-muted-foreground" : undefined}>
                    <TableCell>
                      <Link href={`/eventos/${e.id}`} className="font-medium hover:underline">
                        {e.nombre}
                      </Link>
                      <span className="ml-2 rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-secondary">{TIPO_COBRO_LABEL[e.tipo]}</span>
                      {e.estado === "cancelado" ? <span className="ml-1.5 rounded-md bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn">Cancelado</span> : null}
                    </TableCell>
                    <TableCell className="text-ink-secondary">{alcance}</TableCell>
                    <TableCell className="money text-right font-medium">{formatCOP(Number(e.monto))}</TableCell>
                    <TableCell className="money text-ink-muted">{formatFecha(e.fecha_limite, true)}</TableCell>
                    <TableCell>{e.estado === "activo" && p ? <ProgressBar value={p.pagadas} committed={p.con_acuerdo} total={p.total} /> : "—"}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
      </div>
      <hr className="border-border" />
      <ActivityPanel tipos={["evento_cobro_creado", "evento_cobro_cancelado"]} />
    </div>
  )
}
