"use server"

import { getSession } from "@/lib/auth/session"

export interface ResultadoBusqueda {
  jugadores: Array<{ id: string; nombre: string; categoria: string | null }>
  eventos: Array<{ id: string; nombre: string }>
}

/** Búsqueda rápida Cmd+K: jugadores y eventos de cobro del club activo. */
export async function buscarRapido(q: string): Promise<ResultadoBusqueda> {
  const s = await getSession()
  const term = q.trim()
  if (term.length < 2) return { jugadores: [], eventos: [] }
  const like = `%${term}%`
  const [{ data: js }, { data: es }] = await Promise.all([
    s.supabase.from("miembros").select("id, nombre, categoria").eq("club_id", s.club_id).contains("roles", ["jugador"]).ilike("nombre", like).order("nombre").limit(8),
    s.supabase.from("eventos_cobro").select("id, nombre").eq("club_id", s.club_id).ilike("nombre", like).order("fecha_limite", { ascending: false }).limit(8),
  ])
  return { jugadores: js ?? [], eventos: es ?? [] }
}
