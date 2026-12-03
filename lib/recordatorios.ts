import { formatCOP, formatFecha } from "./format"

const MES_CORTO: Record<string, string> = {
  enero: "ene",
  febrero: "feb",
  marzo: "mar",
  abril: "abr",
  mayo: "may",
  junio: "jun",
  julio: "jul",
  agosto: "ago",
  septiembre: "sept",
  octubre: "oct",
  noviembre: "nov",
  diciembre: "dic",
}

/** Nombre corto de un cobro para mensajes: sin la categoría repetida, sin "·" y con palabras largas abreviadas. */
export function nombreCortoEvento(nombre: string, categoria?: string): string {
  let s = nombre.trim()
  if (categoria) {
    s = s.split(` · ${categoria}`).join("")
    if (s.endsWith(` ${categoria}`)) s = s.slice(0, -` ${categoria}`.length)
  }
  s = s.split(" · ").join(", ")
  s = s.replace(/\bMensualidad\b/g, "Mens.")
  for (const [largo, corto] of Object.entries(MES_CORTO)) {
    s = s.replace(new RegExp(`\\b${largo}\\b`, "gi"), corto)
  }
  return s
}

/** Mensaje grupal por categoría: la categoría va una sola vez en el encabezado y cada deuda va con su nombre corto. */
export function mensajeGrupalMora(categoria: string, hoy: string, deudores: Array<{ nombre: string; deudas: string[] }>): string {
  const lineas = deudores.map((d) => `@${d.nombre}: ${d.deudas.map((x) => nombreCortoEvento(x, categoria)).join(", ")}`)
  return [`${categoria}, pendientes al ${formatFecha(hoy, true)}:`, ...lineas].join("\n")
}

/** Aviso de un cobro próximo a vencer con sus pendientes. */
export function mensajeVencimiento(evento: string, fechaLimite: string, monto: number, pendientes: string[]): string {
  const lineas = pendientes.map((p) => `@${p}`)
  return [`El ${formatFecha(fechaLimite)} vence ${nombreCortoEvento(evento)} (${formatCOP(monto)}). Pendientes:`, ...lineas].join("\n")
}

/** Recordatorio individual de una cuota de acuerdo de pago. */
export function mensajeAcuerdo(nombre: string, evento: string, montoCuota: number, fechaCuota: string): string {
  return `Hola ${nombre}, el ${formatFecha(fechaCuota)} vence la cuota de ${formatCOP(montoCuota)} de tu acuerdo para ${nombreCortoEvento(evento)}.`
}
