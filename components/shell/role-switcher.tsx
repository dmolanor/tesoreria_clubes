"use client"

import type { Rol } from "@/lib/db/types"

const LABEL: Record<Rol, string> = { jugador: "Jugador", tesorero: "Tesorero", administrativo: "Admin" }

/** Segmented control: solo aparece si la persona tiene más de un rol. Cada opción es un enlace común (no del router de Next) a /cambiar-rol, para que el navegador procese el redirect y guarde la cookie como navegación completa. */
export function RoleSwitcher({ roles, activo }: { roles: Rol[]; activo: Rol }) {
  if (roles.length < 2) return null
  return (
    <div role="tablist" aria-label="Rol" className="inline-flex rounded-lg border border-border bg-muted p-0.5">
      {roles.map((rol) =>
        rol === activo ? (
          <span
            key={rol}
            role="tab"
            aria-selected
            className="flex h-9 items-center rounded-md bg-card px-3 text-[13px] font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] sm:h-8"
          >
            {LABEL[rol]}
          </span>
        ) : (
          <a
            key={rol}
            role="tab"
            aria-selected={false}
            href={`/cambiar-rol?rol=${rol}`}
            className="flex h-9 items-center rounded-md px-3 text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none sm:h-8"
          >
            {LABEL[rol]}
          </a>
        ),
      )}
    </div>
  )
}
