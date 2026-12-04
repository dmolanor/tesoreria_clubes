"use server"

import { requireRole } from "@/lib/auth/session"
import { check, runAction, DomainError, type ActionResult } from "@/lib/action-result"
import { parseMonto } from "@/lib/format"

/** Tesorería: condona todo el saldo o una parte. Lo condonado se acumula y no toca el monto original. */
export async function condonarObligacionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const s = await requireRole("tesorero")
    const obligacionId = String(formData.get("obligacion_id") ?? "")
    const motivo = String(formData.get("motivo") ?? "").trim()
    if (!obligacionId) throw new DomainError("Obligación no encontrada")
    if (!motivo) throw new DomainError("Escribe el motivo de la condonación")
    const montoRaw = String(formData.get("monto") ?? "").trim()
    const monto = montoRaw ? parseMonto(montoRaw) : undefined
    if (montoRaw && (!monto || monto <= 0)) throw new DomainError("Escribe el monto a condonar")
    check(await s.supabase.rpc("condonar_obligacion", { p_obligacion_id: obligacionId, p_motivo: motivo, ...(monto ? { p_monto: monto } : {}) }))
    return monto ? "Condonación parcial registrada" : "Obligación condonada"
  })
}

/** Tesorería: deshace la condonación completa de una obligación. El saldo vuelve a ser cobrable. */
export async function anularCondonacionAction(obligacionId: string): Promise<ActionResult> {
  return runAction(async () => {
    const s = await requireRole("tesorero")
    check(await s.supabase.rpc("anular_condonacion", { p_obligacion_id: obligacionId }))
    return "Condonación anulada. El saldo vuelve a estar pendiente."
  })
}

/** Tesorería: corrige el motivo sin tocar el monto condonado. */
export async function editarMotivoCondonacionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const s = await requireRole("tesorero")
    const obligacionId = String(formData.get("obligacion_id") ?? "")
    const motivo = String(formData.get("motivo") ?? "").trim()
    if (!obligacionId) throw new DomainError("Obligación no encontrada")
    if (!motivo) throw new DomainError("Escribe el motivo de la condonación")
    check(await s.supabase.rpc("editar_motivo_condonacion", { p_obligacion_id: obligacionId, p_motivo: motivo }))
    return "Motivo actualizado"
  })
}
