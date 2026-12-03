import "server-only"
import type { Supabase } from "@/lib/supabase/server"
import type { Json } from "@/lib/data/database.types"
import { diaSiguiente } from "@/lib/bitacora"
import type { TipoBitacora } from "./types"

export interface BitacoraItem {
  id: number
  tipo: TipoBitacora
  descripcion: string
  created_at: string
  objetivo_id: string
  objetivo_tipo: string
  actor_nombre: string | null
  jugador_nombre: string | null
  jugador_categoria: string | null
  estado_anterior: string | null
  estado_nuevo: string | null
  monto_anterior: number | null
  monto_nuevo: number | null
  prorrateo_evento: string | null
}

export const PAGINA = 25

function montoCOP(s: string): number {
  return Number(s.replace(/[^\d]/g, "")) || 0
}

/** Extrae "$120.000 → $60.000" y el evento del prorrateo guardado en la descripción. */
function parseProrrateo(descripcion: string): { anterior: number | null; nuevo: number | null; evento: string | null } {
  const m = descripcion.match(/\(prorrateo:\s*([^)]+)\)/)
  if (!m) return { anterior: null, nuevo: null, evento: null }
  const inner = m[1]
  const montos = inner.match(/\$([\d.]+)\s*→\s*\$([\d.]+)/)
  if (!montos) return { anterior: null, nuevo: null, evento: null }
  const evento = inner.split(":")[0]?.trim() ?? null
  return { anterior: montoCOP(montos[1]), nuevo: montoCOP(montos[2]), evento }
}

function metaStr(meta: Json, key: string): string | null {
  if (meta && typeof meta === "object" && !Array.isArray(meta)) {
    const v = (meta as Record<string, unknown>)[key]
    return typeof v === "string" ? v : null
  }
  return null
}

/** Página de bitácora. Cursor = "created_at|id" de la última fila vista (orden descendente). */
export async function paginaBitacora(
  sb: Supabase,
  clubId: string,
  f: { cursor?: string | null; tipos?: TipoBitacora[]; actorId?: string | null; desde?: string | null; hasta?: string | null },
): Promise<{ items: BitacoraItem[]; nextCursor: string | null }> {
  let q = sb
    .from("bitacora")
    .select("id, tipo, descripcion, created_at, objetivo_id, objetivo_tipo, actor_id, metadata")
    .eq("club_id", clubId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGINA + 1)
  if (f.tipos?.length) q = q.in("tipo", f.tipos)
  if (f.actorId) q = q.eq("actor_id", f.actorId)
  if (f.desde) q = q.gte("created_at", f.desde)
  // "Hasta" es inclusivo: cubre todo ese día, no solo su medianoche.
  if (f.hasta) q = q.lt("created_at", diaSiguiente(f.hasta))
  if (f.cursor) {
    const [ts, id] = f.cursor.split("|")
    q = q.or(`created_at.lt."${ts}",and(created_at.eq."${ts}",id.lt.${id})`)
  }
  const { data, error } = await q
  if (error) throw error
  const filas = (data ?? []).slice(0, PAGINA)

  const miembroIds = [...new Set(filas.flatMap((r) => [r.objetivo_tipo === "miembro" ? r.objetivo_id : null, r.actor_id].filter((x): x is string => !!x)))]
  const miembros = new Map<string, { nombre: string; categoria: string | null }>()
  if (miembroIds.length) {
    const { data: ms } = await sb.from("miembros").select("id, nombre, categoria").in("id", miembroIds)
    for (const m of ms ?? []) miembros.set(m.id, { nombre: m.nombre, categoria: m.categoria })
  }

  const items: BitacoraItem[] = filas.map((r) => {
    const p = parseProrrateo(r.descripcion)
    const jugador = r.objetivo_tipo === "miembro" ? miembros.get(r.objetivo_id) : undefined
    return {
      id: r.id,
      tipo: r.tipo,
      descripcion: r.descripcion,
      created_at: r.created_at,
      objetivo_id: r.objetivo_id,
      objetivo_tipo: r.objetivo_tipo,
      actor_nombre: r.actor_id ? (miembros.get(r.actor_id)?.nombre ?? null) : null,
      jugador_nombre: jugador?.nombre ?? null,
      jugador_categoria: jugador?.categoria ?? null,
      estado_anterior: metaStr(r.metadata, "anterior"),
      estado_nuevo: metaStr(r.metadata, "nuevo"),
      monto_anterior: p.anterior,
      monto_nuevo: p.nuevo,
      prorrateo_evento: p.evento,
    }
  })
  const ultima = items[items.length - 1]
  const hayMas = (data ?? []).length > PAGINA
  return { items, nextCursor: hayMas && ultima ? `${ultima.created_at}|${ultima.id}` : null }
}

export async function actoresBitacora(sb: Supabase, clubId: string) {
  const { data, error } = await sb.from("bitacora").select("actor_id").eq("club_id", clubId).not("actor_id", "is", null)
  if (error) throw error
  const ids = [...new Set((data ?? []).map((r) => r.actor_id!))]
  if (!ids.length) return []
  const { data: m, error: e2 } = await sb.from("miembros").select("id, nombre").in("id", ids).order("nombre")
  if (e2) throw e2
  return m ?? []
}
