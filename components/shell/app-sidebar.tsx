import Link from "next/link"
import { CircleUserRound, LogOut } from "lucide-react"
import { DEMO_MODE, ROL_HOME, type Session } from "@/lib/auth/session"
import { conteoPendientes } from "@/lib/db/tesoreria"
import { createAdminClient } from "@/lib/supabase/admin"
import { salir } from "@/app/actions/session"
import { MobileBottomNav, SidebarNav, type NavItem } from "./sidebar-nav"
import { RoleSwitcher } from "./role-switcher"
import { DemoSwitcher, type DemoUser } from "./demo-switcher"
import { CommandMenu } from "./command-menu"

const ROL_CORTO = { tesorero: "tesorero", administrativo: "admin", jugador: "jugador" } as const

async function cuentasDemo(clubId: string): Promise<{ destacados: DemoUser[]; resto: DemoUser[] }> {
  const { data } = await createAdminClient()
    .from("miembros")
    .select("id, nombre, categoria, roles")
    .eq("club_id", clubId)
    .like("correo", "%@example.com")
    .neq("estado", "retirado")
    .order("nombre")
  const destacados: DemoUser[] = []
  const resto: DemoUser[] = []
  for (const m of data ?? []) {
    const u = { id: m.id, nombre: m.nombre, etiqueta: m.roles.map((r) => ROL_CORTO[r]).join(" + ") }
    if (m.roles.some((r) => r !== "jugador")) destacados.push(u)
    else resto.push({ ...u, etiqueta: m.categoria ?? "jugador" })
  }
  return { destacados, resto }
}

export async function AppSidebar({ session }: { session: Session }) {
  const pendientes = session.roles.includes("tesorero") ? await conteoPendientes(session.supabase, session.club_id) : 0

  const nav: Record<Session["rolActivo"], { main: NavItem[]; config: NavItem[] }> = {
    jugador: { main: [{ href: "/jugador", label: "Inicio", icon: "home" }], config: [] },
    tesorero: {
      main: [
        { href: "/tesorero", label: "Inicio", icon: "home" },
        { href: "/tesorero/comprobantes", label: "Comprobantes", icon: "comprobantes", badge: pendientes },
        { href: "/eventos", label: "Eventos de cobro", icon: "eventos" },
        { href: "/jugadores", label: "Jugadores", icon: "jugadores" },
        { href: "/tesorero/mora", label: "Mora", icon: "mora" },
        { href: "/tesorero/recordatorios", label: "Recordatorios", icon: "recordatorios" },
        { href: "/tesorero/acuerdos", label: "Acuerdos", icon: "acuerdos" },
        { href: "/tesorero/conciliacion", label: "Conciliación", icon: "conciliacion" },
        { href: "/egresos", label: "Egresos", icon: "egresos" },
      ],
      config: [{ href: "/tesorero/reglas", label: "Reglas de conciliación", icon: "settings" }],
    },
    administrativo: {
      main: [
        { href: "/admin", label: "Inicio", icon: "home" },
        { href: "/eventos", label: "Eventos de cobro", icon: "eventos" },
        { href: "/jugadores", label: "Jugadores", icon: "jugadores" },
        { href: "/egresos", label: "Egresos", icon: "egresos" },
      ],
      config: [{ href: "/admin/configuracion", label: "Configuración del club", icon: "settings" }],
    },
  }
  const { main, config } = nav[session.rolActivo]
  const demo = DEMO_MODE ? await cuentasDemo(session.club_id) : null
  const iniciales = session.clubNombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()
  const { data: club } = await session.supabase.from("clubes").select("logo_path").eq("id", session.club_id).maybeSingle()
  const logoUrl = club?.logo_path ? session.supabase.storage.from("logos").getPublicUrl(club.logo_path).data.publicUrl : null
  const marca = logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- logo del club desde Storage público
    <img src={logoUrl} alt="" className="size-9 shrink-0 rounded-md border border-border object-cover" />
  ) : (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-club text-sm font-bold text-white">{iniciales}</span>
  )

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 bg-frame px-3 py-4 lg:flex">
        <Link href={ROL_HOME[session.rolActivo]} className="flex items-center gap-3 rounded-md px-2 py-1 focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
          {marca}
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[15px] font-bold text-ink">{session.clubNombre}</span>
            <span className="block truncate text-xs text-ink-secondary">{session.usuario.nombre}</span>
          </span>
        </Link>
        <CommandMenu />
        <SidebarNav items={main} configItems={config} />
        <div className="space-y-3 border-t border-border pt-3">
          <RoleSwitcher roles={session.roles} activo={session.rolActivo} />
          {demo ? <DemoSwitcher users={demo} currentId={session.usuario.id} /> : null}
          <Link href="/cuenta" className="flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-ink-secondary hover:bg-white hover:text-ink focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
            <CircleUserRound className="size-[18px]" strokeWidth={1.75} /> Mi cuenta
          </Link>
          <form action={salir}>
            <button type="submit" className="flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-ink-secondary hover:bg-white hover:text-ink focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
              <LogOut className="size-[18px]" strokeWidth={1.75} /> Salir
            </button>
          </form>
        </div>
      </aside>

      <header className="sticky top-0 z-40 border-b border-border bg-surface lg:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link href={ROL_HOME[session.rolActivo]} className="flex min-w-0 flex-1 items-center gap-2.5 focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
            {marca}
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-bold text-ink">{session.clubNombre}</span>
              <span className="block truncate text-xs text-ink-secondary">{session.usuario.nombre}</span>
            </span>
          </Link>
          <RoleSwitcher roles={session.roles} activo={session.rolActivo} />
          <Link href="/cuenta" aria-label="Mi cuenta" title="Mi cuenta" className="flex size-11 shrink-0 items-center justify-center rounded-md text-ink-secondary hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
            <CircleUserRound className="size-5" strokeWidth={1.75} />
          </Link>
          <form action={salir}>
            <button type="submit" aria-label="Salir" title="Salir" className="flex size-11 items-center justify-center rounded-md text-ink-secondary hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
        <div className="px-4 pb-3"><CommandMenu /></div>
        {demo ? <div className="px-4 pb-3"><DemoSwitcher users={demo} currentId={session.usuario.id} /></div> : null}
      </header>
      <MobileBottomNav items={main} />
    </>
  )
}
