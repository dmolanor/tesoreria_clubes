"use server"

import { requireRole } from "@/lib/auth/session"
import { check, runAction, DomainError, type ActionResult } from "@/lib/action-result"
import { createAdminClient } from "@/lib/supabase/admin"
import { esColorClub } from "@/lib/club-tema"

const EXT_POR_TIPO: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
}
const MAX_LOGO = 2_097_152
const FALTA_MIGRACION = "Falta aplicar la migración supabase/migrations/20261001000000_configuracion_club.sql en Supabase (SQL Editor) para guardar el color y el logo"

function esColumnaFaltante(error: { code?: string; message?: string } | null): boolean {
  return !!error && (error.code === "PGRST204" || /color_acento|logo_path|schema cache/i.test(error.message ?? ""))
}

/** Solo administración: nombre, categorías, color de acento y logo del club activo. */
export async function actualizarClubAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const s = await requireRole("administrativo")
    const nombre = String(formData.get("nombre") ?? "").trim()
    if (!nombre) throw new DomainError("Escribe el nombre del club")
    if (nombre.length > 80) throw new DomainError("El nombre es demasiado largo")

    const categorias = [...new Set(String(formData.get("categorias") ?? "").split(",").map((c) => c.trim()).filter(Boolean))]
    if (!categorias.length) throw new DomainError("Deja al menos una categoría")

    const color = String(formData.get("color_acento") ?? "")
    if (!esColorClub(color)) throw new DomainError("Elige un color de la paleta")

    let logoPath: string | undefined
    const logo = formData.get("logo")
    if (logo instanceof File && logo.size > 0) {
      const ext = EXT_POR_TIPO[logo.type]
      if (!ext) throw new DomainError("El logo debe ser PNG, JPG o WebP")
      if (logo.size > MAX_LOGO) throw new DomainError("El logo no puede pasar de 2 MB")
      logoPath = `${s.club_id}/logo.${ext}`
      const { error } = await createAdminClient().storage.from("logos").upload(logoPath, logo, { upsert: true, contentType: logo.type })
      if (error) {
        if (/bucket|not found/i.test(error.message)) throw new DomainError(FALTA_MIGRACION)
        throw new DomainError(`No se pudo subir el logo (${error.message})`)
      }
    }

    // requireRole("administrativo") ya verificó el rol: se escribe con la secret key porque
    // `clubes` no tiene política de update para authenticated (ver lib/supabase/admin.ts).
    const admin = createAdminClient()
    const completa = await admin
      .from("clubes")
      .update({ nombre, categorias, color_acento: color, ...(logoPath ? { logo_path: logoPath } : {}) })
      .eq("id", s.club_id)
    if (completa.error) {
      if (!esColumnaFaltante(completa.error)) check(completa)
      check(await admin.from("clubes").update({ nombre, categorias }).eq("id", s.club_id))
      throw new DomainError(`Nombre y categorías guardados. ${FALTA_MIGRACION}`)
    }
    return "Configuración del club guardada"
  })
}

/** Solo administración: quita el logo y vuelve a las iniciales del club. */
export async function quitarLogoAction(): Promise<ActionResult> {
  return runAction(async () => {
    const s = await requireRole("administrativo")
    const res = await s.supabase.from("clubes").select("logo_path").eq("id", s.club_id).single()
    if (esColumnaFaltante(res.error)) throw new DomainError(FALTA_MIGRACION)
    const club = check(res)
    if (club?.logo_path) {
      const admin = createAdminClient()
      await admin.storage.from("logos").remove([club.logo_path])
      check(await admin.from("clubes").update({ logo_path: null }).eq("id", s.club_id))
    }
    return "Logo eliminado"
  })
}
