import Link from "next/link"
import type { AnioFiltro } from "@/lib/anio"
import { cn } from "@/lib/utils"

/** Chips de año: el año elegido o "Todos". Conserva los demás parámetros de la URL. */
export function AnioFilter({
  anios,
  actual,
  pathname,
  params = {},
}: {
  anios: number[]
  actual: AnioFiltro
  pathname: string
  params?: Record<string, string | undefined>
}) {
  const href = (anio: AnioFiltro) => {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v)
    if (anio !== "todos") qs.set("anio", String(anio))
    const q = qs.toString()
    return q ? `${pathname}?${q}` : pathname
  }
  const chip = (anio: AnioFiltro, label: string) => (
    <Link
      key={label}
      href={href(anio)}
      aria-current={actual === anio ? "page" : undefined}
      className={cn(
        "money flex min-h-9 items-center rounded-md px-3 text-[13px] font-medium focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none",
        actual === anio ? "bg-ink text-surface" : "bg-subtle text-ink-secondary hover:text-ink",
      )}
    >
      {label}
    </Link>
  )
  return (
    <div className="flex flex-wrap items-center gap-1" aria-label="Año">
      <span className="label-caps mr-1">Año</span>
      {anios.map((y) => chip(y, String(y)))}
      {chip("todos", "Todos")}
    </div>
  )
}
