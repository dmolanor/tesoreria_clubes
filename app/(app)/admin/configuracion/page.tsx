import { pageSession } from "@/lib/auth/page"
import { ClubConfigForm } from "@/components/admin/club-config-form"
import { TarifasEstado } from "@/components/admin/tarifas-estado"
import { tarifasDelClub } from "@/lib/db/admin"
import { RolesEditor } from "@/components/admin/roles-editor"
import { JugadorAvatar } from "@/components/jugador-avatar"
import { StateChip } from "@/components/state-chip"

// Solo administración: identidad del club y quién tiene cada rol.
export default async function ConfiguracionClubPage() {
  const s = await pageSession("administrativo")
  const sb = s.supabase

  const conIdentidad = await sb.from("clubes").select("id, nombre, categorias, logo_path, color_acento").eq("id", s.club_id).single()
  const club = conIdentidad.error
    ? { ...(await sb.from("clubes").select("id, nombre, categorias").eq("id", s.club_id).single()).data, logo_path: null as string | null, color_acento: "esmeralda" }
    : conIdentidad.data
  if (!club) throw new Error("Club no encontrado")
  const clubOk = club as { nombre: string; categorias: string[]; logo_path: string | null; color_acento: string }

  const tarifas = await tarifasDelClub(sb, s.club_id)
  const { data: miembros, error } = await sb.from("miembros").select("*").eq("club_id", s.club_id).order("nombre")
  if (error) throw error
  const lista = miembros ?? []
  const logoUrl = clubOk.logo_path ? sb.storage.from("logos").getPublicUrl(clubOk.logo_path).data.publicUrl : null
  const admins = lista.filter((m) => m.roles.includes("administrativo") && m.estado !== "retirado").length
  const tesoreros = lista.filter((m) => m.roles.includes("tesorero") && m.estado !== "retirado").length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Configuración del club</h1>
        <p className="mt-0.5 text-sm text-ink-secondary">{clubOk.nombre}</p>
      </div>

      <section>
        <h2 className="text-[15px] font-semibold text-ink">Identidad</h2>
        <div className="mt-3">
          <ClubConfigForm nombre={clubOk.nombre} categorias={clubOk.categorias} colorAcento={clubOk.color_acento} logoUrl={logoUrl} />
        </div>
      </section>

      <hr className="border-border" />

      <section>
        <h2 className="text-[15px] font-semibold text-ink">Tarifas por estado</h2>
        <p className="mt-0.5 text-sm text-ink-secondary">Lo que paga un jugador lesionado o inactivo en vez de la mensualidad completa.</p>
        <div className="mt-3">
          <TarifasEstado lesionado={tarifas.lesionado ?? null} inactivo={tarifas.inactivo ?? null} />
        </div>
      </section>

      <hr className="border-border" />

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-ink">Usuarios y roles</h2>
          <p className="money text-sm text-ink-secondary">
            {lista.length} {lista.length === 1 ? "persona" : "personas"} · {admins} {admins === 1 ? "admin" : "admins"} · {tesoreros} {tesoreros === 1 ? "tesorero" : "tesoreros"}
          </p>
        </div>
        <p className="mt-1 text-sm text-ink-secondary">Una persona puede tener varios roles a la vez, incluso los tres. Debe quedar siempre al menos un administrador.</p>
        <ul className="mt-2 divide-y divide-border">
          {lista.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <JugadorAvatar nombre={m.nombre} />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 truncate text-sm font-medium text-ink">
                    {m.nombre}
                    {m.id === s.usuario.id ? <span className="rounded-md bg-club-soft px-1.5 py-0.5 text-xs font-semibold text-club">Tú</span> : null}
                    {!m.auth_user_id ? <span className="text-xs font-normal text-ink-muted">Sin cuenta aún</span> : null}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-secondary">
                    <span className="truncate">{m.correo}</span>
                    {m.categoria ? <span className="rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium">{m.categoria}</span> : null}
                    <StateChip estado={m.estado} />
                  </p>
                </div>
              </div>
              <RolesEditor usuarioId={m.id} activos={m.roles} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
