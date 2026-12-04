/** Año como filtro transversal: un solo club, y cada vista filtra sus registros por año cuando aplica. */

export type AnioFiltro = number | "todos"

/** Años presentes en un conjunto de fechas (con el año actual siempre disponible), del más reciente al más antiguo. */
export function aniosDisponibles(fechas: string[], hoy: string): number[] {
  const set = new Set<number>([Number(hoy.slice(0, 4))])
  for (const f of fechas) {
    const y = Number(f.slice(0, 4))
    if (Number.isFinite(y) && y > 1900) set.add(y)
  }
  return [...set].sort((a, b) => b - a)
}

/** Lee el parámetro `anio`: un año concreto, "todos", o el defecto de la vista si no viene o no es válido. */
export function parseAnio(raw: string | string[] | undefined, disponibles: number[], defecto: AnioFiltro): AnioFiltro {
  const v = Array.isArray(raw) ? raw[0] : raw
  if (v === "todos") return "todos"
  const n = Number(v)
  return v && Number.isInteger(n) && disponibles.includes(n) ? n : defecto
}

export function esDelAnio(fecha: string, anio: AnioFiltro): boolean {
  return anio === "todos" || Number(fecha.slice(0, 4)) === anio
}
