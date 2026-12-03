"use client"

import { useCallback, useEffect, useState, useTransition } from "react"
import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { Drawer } from "vaul"
import { actoresBitacora, cargarBitacora, type BitacoraItem } from "@/app/actions/bitacora"
import { TIPOS_BITACORA, type TipoBitacora } from "@/lib/db/types"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/native-select"
import { Input } from "@/components/ui/input"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { CambioEstadoChip } from "@/components/state-chip"
import { formatCOP, formatFecha } from "@/lib/format"

const TIPO_LABEL: Record<TipoBitacora, string> = {
  evento_cobro_creado: "Evento creado",
  evento_cobro_cancelado: "Evento cancelado",
  jugador_creado: "Jugador creado",
  jugador_estado_cambiado: "Cambio de estado",
  comprobante_subido: "Comprobante subido",
  comprobante_aceptado: "Comprobante aceptado",
  comprobante_rechazado: "Comprobante rechazado",
  conciliacion_guardada: "Conciliación",
  regla_conciliacion_cambiada: "Regla cambiada",
  egreso_registrado: "Egreso registrado",
  egreso_anulado: "Egreso anulado",
  acuerdo_pago_cambiado: "Acuerdo de pago",
  tarifa_cambiada: "Tarifa configurada",
  obligacion_condonada: "Obligación condonada",
  tarea_creada: "Tarea creada",
  tarea_cancelada: "Tarea cancelada",
  cruce_registrado: "Cruce registrado",
}

function hrefDe(b: BitacoraItem): string | null {
  if (b.objetivo_tipo === "miembro") return `/jugadores/${b.objetivo_id}`
  if (b.objetivo_tipo === "evento_cobro") return `/eventos/${b.objetivo_id}`
  if (b.objetivo_tipo === "comprobante") return `/tesorero/comprobantes/${b.objetivo_id}`
  return null
}

const COLUMNAS = "sm:grid-cols-[minmax(0,1.5fr)_150px_minmax(180px,auto)_84px]"

/** Encabezados de la lista de actividad: sin ellos las columnas no se entienden. */
export function ActivityListHeader() {
  return (
    <div aria-hidden className={`label-caps hidden max-w-2xl items-center gap-3 px-2 pb-1.5 sm:grid ${COLUMNAS}`}>
      <span>Jugador</span>
      <span>Nuevo estado</span>
      <span className="text-right">Ajuste por prorrateo</span>
      <span className="text-right">Fecha</span>
    </div>
  )
}

/** Fila escaneable: avatar y nombre, chip de estado nuevo, impacto alineado a la derecha, fecha en una línea. */
export function ActivityRow({ b, onSelect }: { b: BitacoraItem; onSelect?: (b: BitacoraItem) => void }) {
  const href = hrefDe(b)
  const inner = (
    <>
      <span className="flex min-w-0 items-center gap-3">
        {b.jugador_nombre ? <JugadorAvatar nombre={b.jugador_nombre} /> : <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-md bg-subtle text-xs font-semibold text-ink-secondary">{TIPO_LABEL[b.tipo].slice(0, 1)}</span>}
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-ink">{b.jugador_nombre ?? TIPO_LABEL[b.tipo]}</span>
            {b.jugador_categoria ? <span className="shrink-0 rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-secondary">{b.jugador_categoria}</span> : null}
          </span>
          <span className="mt-1 flex items-center gap-2 sm:hidden">
            <CambioEstadoChip anterior={b.estado_anterior} nuevo={b.estado_nuevo} />
            <span className="money text-xs whitespace-nowrap text-ink-muted">{formatFecha(b.created_at, true)}</span>
          </span>
          {!b.jugador_nombre ? <span className="block truncate text-xs text-ink-secondary">{b.descripcion}</span> : null}
        </span>
      </span>
      <span className="hidden sm:block"><CambioEstadoChip anterior={b.estado_anterior} nuevo={b.estado_nuevo} /></span>
      <span className="money text-right text-sm whitespace-nowrap">
        {b.monto_anterior != null && b.monto_nuevo != null ? (
          <>
            <span className="text-ink-muted line-through">{formatCOP(b.monto_anterior)}</span>{" "}
            <span className="font-semibold text-ink">{formatCOP(b.monto_nuevo)}</span>
          </>
        ) : b.tipo === "jugador_creado" ? (
          <span className="text-xs text-ink-secondary">Nuevo jugador</span>
        ) : null}
      </span>
      <span className="money hidden text-right text-xs whitespace-nowrap text-ink-muted sm:block">{formatFecha(b.created_at, true)}</span>
    </>
  )
  const clsGrid = `grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md px-2 py-2.5 text-left transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none sm:grid-cols-[minmax(0,1.5fr)_150px_minmax(180px,auto)_84px]`
  if (onSelect) return <button type="button" onClick={() => onSelect(b)} title={b.descripcion} className={clsGrid}>{inner}</button>
  if (href) return <Link href={href} title={b.descripcion} className={clsGrid}>{inner}</Link>
  return <div title={b.descripcion} className={clsGrid}>{inner}</div>
}

/**
 * Bitácora como sección dentro de cada vista (nunca pestaña propia).
 * `tipos` limita el contexto (ej. en Jugadores solo eventos de jugadores).
 */
export function ActivityPanel({ tipos, titulo = "Actividad reciente" }: { tipos?: TipoBitacora[]; titulo?: string }) {
  const disponibles = tipos ?? [...TIPOS_BITACORA]
  const tiposKey = disponibles.join(",")
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<BitacoraItem[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [tipo, setTipo] = useState<TipoBitacora | "">("")
  const [actor, setActor] = useState("")
  const [desde, setDesde] = useState("")
  const [hasta, setHasta] = useState("")
  const [actores, setActores] = useState<Array<{ id: string; nombre: string }>>([])
  const [detalle, setDetalle] = useState<BitacoraItem | null>(null)
  const [pending, start] = useTransition()

  const load = useCallback(
    (reset: boolean, from: string | null) =>
      start(async () => {
        const r = await cargarBitacora({
          cursor: reset ? null : from,
          tipos: tipo ? [tipo] : (tiposKey.split(",") as TipoBitacora[]),
          actor_id: actor || null,
          desde: desde || null,
          hasta: hasta || null,
        })
        setItems((prev) => (reset ? r.items : [...prev, ...r.items]))
        setCursor(r.nextCursor)
      }),
    [tipo, actor, desde, hasta, tiposKey],
  )

  useEffect(() => {
    if (open) load(true, null)
  }, [open, load])

  useEffect(() => {
    if (open && actores.length === 0) actoresBitacora().then(setActores)
  }, [open, actores.length])

  return (
    <section>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between py-2 text-left text-[15px] font-semibold text-ink focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none"
      >
        {titulo}
        <ChevronDown className={`size-4 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div>
          <div className="grid gap-2 py-3 sm:grid-cols-4">
            <NativeSelect aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoBitacora | "")}>
              <option value="">Todos los tipos</option>
              {disponibles.map((t) => (
                <option key={t} value={t}>{TIPO_LABEL[t]}</option>
              ))}
            </NativeSelect>
            <NativeSelect aria-label="Quién" value={actor} onChange={(e) => setActor(e.target.value)}>
              <option value="">Cualquier persona</option>
              {actores.map((a) => (
                <option key={a.id} value={a.id}>{a.nombre}</option>
              ))}
            </NativeSelect>
            <Input aria-label="Desde" type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />
            <Input aria-label="Hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />
          </div>
          {items.length === 0 && !pending ? <p className="text-muted-foreground">Sin actividad con estos filtros.</p> : null}
          {items.length ? <ActivityListHeader /> : null}
          <ul className="max-w-2xl divide-y divide-border">
            {items.map((b) => (
              <li key={b.id}>
                <ActivityRow b={b} onSelect={setDetalle} />
              </li>
            ))}
          </ul>
          {cursor ? (
            <Button variant="outline" className="mt-2" disabled={pending} onClick={() => load(false, cursor)}>
              {pending ? "Cargando…" : "Cargar más"}
            </Button>
          ) : null}
        </div>
      ) : null}

      <Drawer.Root open={!!detalle} onOpenChange={(o) => !o && setDetalle(null)}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-ink/40" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 rounded-t-lg bg-surface px-5 pt-3 pb-8 outline-none">
            <Drawer.Handle className="mb-4" />
            <Drawer.Title className="text-[15px] font-semibold text-ink">{detalle ? TIPO_LABEL[detalle.tipo] : ""}</Drawer.Title>
            {detalle ? (
              <div className="mt-2 space-y-3">
                <p className="text-sm text-ink-secondary">{detalle.descripcion}</p>
                <dl className="space-y-1 text-sm">
                  {detalle.actor_nombre ? <div className="flex justify-between gap-4"><dt className="text-ink-muted">Quién</dt><dd className="font-medium">{detalle.actor_nombre}</dd></div> : null}
                  <div className="flex justify-between gap-4"><dt className="text-ink-muted">Fecha</dt><dd className="money">{formatFecha(detalle.created_at)}</dd></div>
                  {detalle.monto_nuevo != null ? <div className="flex justify-between gap-4"><dt className="text-ink-muted">Impacto</dt><dd className="money">{detalle.monto_anterior != null ? `${formatCOP(detalle.monto_anterior)} → ` : ""}{formatCOP(detalle.monto_nuevo)}</dd></div> : null}
                </dl>
                {hrefDe(detalle) ? (
                  <Link href={hrefDe(detalle)!} className="inline-flex h-11 items-center rounded-md bg-club px-4 text-sm font-medium text-white hover:bg-club-hover focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">Ver detalle</Link>
                ) : null}
              </div>
            ) : null}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </section>
  )
}
