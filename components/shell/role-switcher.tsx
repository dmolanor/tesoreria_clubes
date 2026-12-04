"use client"

import Link from "next/link"
import type { Rol } from "@/lib/db/types"

const LABEL: Record<Rol, string> = { jugador: "Jugador", tesorero: "Tesorero", administrativo: "Admin" }

/** Segmented control: solo aparece si la persona tiene más de un rol. Cada opción es un enlace a /cambiar-rol, que fija la cookie y redirige en la misma respuesta. */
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
          <Link
            key={rol}
            role="tab"
            aria-selected={false}
            prefetch={false}
            href={`/cambiar-rol?rol=${rol}`}
            className="flex h-9 items-center rounded-md px-3 text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none sm:h-8"
          >
            {LABEL[rol]}
          </Link>
        ),
      )}
    </div>
  )
}
