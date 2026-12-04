"use server"

import { requireRole } from "@/lib/auth/session"
import { check, runAction, DomainError, type ActionResult } from "@/lib/action-result"
import { parseMonto } from "@/lib/format"
import type { TipoExcepcion } from "@/lib/db/types"

const TIPOS: TipoExcepcion[] = ["porcentaje", "monto_fijo", "exencion"]

/** La excepción permanente de mensualidad de un jugador: la configura tesorería o administración. */
export async function guardarExcepcionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const s = await requireRole("tesorero", "administrativo")
    const miembroId = String(formData.get("miembro_id") ?? "")
    if (!miembroId) throw new DomainError("Jugador no encontrado")
    const tipo = String(formData.get("tipo") ?? "") as TipoExcepcion
    if (!TIPOS.includes(tipo)) throw new DomainError("Elige el tipo de excepción")
    const motivo = String(formData.get("motivo") ?? "").trim()
    if (!motivo) throw new DomainError("Escribe el motivo (por ejemplo: entrenador)")
    const valor = tipo === "exencion" ? null : parseMonto(formData.get("valor"))
    if (tipo === "porcentaje" && (!valor || valor <= 0 || valor > 100)) throw new DomainError("El porcentaje debe estar entre 1 y 100")
    if (tipo === "monto_fijo" && (!valor || valor <= 0)) throw new DomainError("Escribe el monto fijo de la mensualidad")

    const existente = check(
      await s.supabase.from("excepciones_mensualidad").select("id").eq("club_id", s.club_id).eq("miembro_id", miembroId).eq("activa", true).maybeSingle(),
    )
    if (existente) {
      check(
        await s.supabase
          .from("excepciones_mensualidad")
          .update({ tipo, valor, motivo })
          .eq("id", existente.id),
      )
    } else {
      check(await s.supabase.from("excepciones_mensualidad").insert({ club_id: s.club_id, miembro_id: miembroId, tipo, valor, motivo }))
    }
    return "Excepción de mensualidad guardada. Aplica a las mensualidades que se creen desde ahora."
  })
}

/** Quita la excepción activa de un jugador. Las mensualidades ya creadas no cambian. */
export async function quitarExcepcionAction(miembroId: string): Promise<ActionResult> {
  return runAction(async () => {
    const s = await requireRole("tesorero", "administrativo")
    check(
      await s.supabase
        .from("excepciones_mensualidad")
        .update({ activa: false })
        .eq("club_id", s.club_id)
        .eq("miembro_id", miembroId)
        .eq("activa", true),
    )
    return "Excepción eliminada. Aplica a las mensualidades que se creen desde ahora."
  })
}
