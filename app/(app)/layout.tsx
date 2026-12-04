import type { CSSProperties } from "react"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { getSession } from "@/lib/auth/session"
import { temaClub } from "@/lib/club-tema"

// Todo lo que está dentro de (app) requiere sesión y membresía (getSession redirige si no).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  // Una sola consulta de marca del club (color + logo) para layout y sidebar.
  const { data: club } = await session.supabase.from("clubes").select("color_acento, logo_path").eq("id", session.club_id).maybeSingle()
  const tema = temaClub(club?.color_acento)
  const logoUrl = club?.logo_path ? session.supabase.storage.from("logos").getPublicUrl(club.logo_path).data.publicUrl : null
  const estilo = {
    "--club-primary": tema.primary,
    "--club-primary-hover": tema.hover,
    "--club-primary-soft": tema.soft,
    "--club-primary-light": `color-mix(in srgb, ${tema.primary} 38%, white)`,
  } as CSSProperties
  return (
    <div className="flex min-h-dvh flex-col bg-frame lg:flex-row" style={estilo}>
      <AppSidebar session={session} logoUrl={logoUrl} />
      <main className="min-w-0 flex-1 bg-surface pb-20 lg:m-0 lg:rounded-tl-[10px] lg:border-t lg:border-l lg:border-border lg:pb-0">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">{children}</div>
      </main>
    </div>
  )
}
