import { NextResponse, type NextRequest } from "next/server"
import { getSession, ROL_COOKIE, ROL_HOME, type Session } from "@/lib/auth/session"
import type { Rol } from "@/lib/db/types"

const ROLES: Rol[] = ["tesorero", "administrativo", "jugador"]
const COOKIE_OPTS = { path: "/", httpOnly: true, sameSite: "lax" as const, maxAge: 60 * 60 * 24 * 30 }

/**
 * Cambio de rol: la cookie va escrita en la misma respuesta del redirect.
 * Antes esto era una server action y el proxy de Supabase podía terminar sirviendo
 * su propia respuesta sin esa cookie, dejando el rol activo anterior.
 */
export async function GET(request: NextRequest) {
  const rol = request.nextUrl.searchParams.get("rol") as Rol | null
  const s: Session = await getSession()
  const valido = !!rol && ROLES.includes(rol) && s.roles.includes(rol)
  const destino = valido ? ROL_HOME[rol as Rol] : ROL_HOME[s.rolActivo]
  const response = NextResponse.redirect(new URL(destino, request.url))
  if (valido) response.cookies.set(ROL_COOKIE, rol as Rol, COOKIE_OPTS)
  return response
}
