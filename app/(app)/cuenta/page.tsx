import Link from "next/link"
import { LogOut } from "lucide-react"
import { getSession, ROL_LABEL } from "@/lib/auth/session"
import { salir } from "@/app/actions/session"
import { PerfilForm } from "@/components/cuenta/perfil-form"
import { StateChip } from "@/components/state-chip"
import { etiquetaExcepcion } from "@/components/tesorero/excepcion-mensualidad"

// Configuración de usuario: lo propio (nombre y celular) para cualquier rol.
export default async function CuentaPage() {
  const s = await getSession()
  const u = s.usuario
  const { data: excepcion } = await s.supabase
    .from("excepciones_mensualidad")
    .select("*")
    .eq("club_id", s.club_id)
    .eq("miembro_id", u.id)
    .eq("activa", true)
    .maybeSingle()
  const esAdmin = s.roles.includes("administrativo")

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Mi cuenta</h1>
        <p className="mt-0.5 text-sm text-ink-secondary">{u.nombre}</p>
      </div>

      <section>
        <h2 className="text-[15px] font-semibold text-ink">Tus datos</h2>
        <div className="mt-3 max-w-2xl">
          <PerfilForm nombre={u.nombre} telefono={u.telefono} correo={u.correo} />
        </div>
      </section>

      <hr className="border-border" />

      <section>
        <h2 className="text-[15px] font-semibold text-ink">Tu lugar en {s.clubNombre}</h2>
        <dl className="mt-3 max-w-2xl space-y-2 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-secondary">Categoría</dt>
            <dd>{u.categoria ? <span className="rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-secondary">{u.categoria}</span> : <span className="text-ink-muted">Sin categoría</span>}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-secondary">Estado</dt>
            <dd><StateChip estado={u.estado} /></dd>
          </div>
          {excepcion ? (
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-secondary">Excepción de mensualidad</dt>
              <dd className="text-right">
                <span className="rounded-md bg-club-soft px-1.5 py-0.5 text-xs font-medium text-club">{etiquetaExcepcion(excepcion)}</span>{" "}
                <span className="text-ink-secondary">— {excepcion.motivo}</span>
              </dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-secondary">Roles</dt>
            <dd className="flex flex-wrap justify-end gap-1.5">
              {s.roles.map((r) => (
                <span key={r} className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${r === s.rolActivo ? "bg-club-soft text-club" : "bg-subtle text-ink-secondary"}`}>
                  {ROL_LABEL[r]}{r === s.rolActivo ? " (activo)" : ""}
                </span>
              ))}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-ink-secondary">
          Tu categoría y tus roles los ajusta un administrador{esAdmin ? <> desde <Link href="/admin/configuracion" className="font-medium text-club hover:underline">Configuración del club</Link></> : ""}.
        </p>
      </section>

      <hr className="border-border" />

      <section>
        <h2 className="text-[15px] font-semibold text-ink">Sesión</h2>
        <form action={salir} className="mt-3">
          <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-ink hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:ring-offset-2 focus-visible:outline-none">
            <LogOut className="size-4" /> Salir
          </button>
        </form>
      </section>
    </div>
  )
}
