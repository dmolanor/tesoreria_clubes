"use server"

import { getSession } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import { runAction, DomainError, type ActionResult } from "@/lib/action-result"
import { normalizarTelefono } from "@/lib/invitaciones"

/**
 * Cada quien edita su nombre y su celular (solo su fila en el club activo).
 * RLS solo deja editar `miembros` a la administración, así que se escribe con la secret key,
 * limitado a `s.usuario.id` y a estas dos columnas.
 */
export async function actualizarPerfilAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const s = await getSession()
    const nombre = String(formData.get("nombre") ?? "").trim()
    if (!nombre) throw new DomainError("Escribe tu nombre")
    const rawTelefono = String(formData.get("telefono") ?? "").trim()
    const telefono = rawTelefono ? normalizarTelefono(rawTelefono) : null
    if (rawTelefono && !telefono) throw new DomainError("Escribe un celular válido, por ejemplo 300 123 4567")
    const { error } = await createAdminClient().from("miembros").update({ nombre, telefono }).eq("id", s.usuario.id)
    if (error) throw error
    return "Tus datos quedaron guardados"
  })
}
