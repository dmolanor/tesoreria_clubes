"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, CalendarDays, FileCheck2, Handshake, Home, Scale, Settings, Users, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"

export interface NavItem {
  href: string
  label: string
  badge?: number
  icon?: "home" | "comprobantes" | "mora" | "recordatorios" | "acuerdos" | "conciliacion" | "eventos" | "jugadores" | "settings" | "egresos"
}

const ICONS = {
  home: Home,
  comprobantes: FileCheck2,
  mora: Wallet,
  recordatorios: Bell,
  acuerdos: Handshake,
  conciliacion: Scale,
  eventos: CalendarDays,
  jugadores: Users,
  settings: Settings,
  egresos: Wallet,
} as const

function activo(pathname: string, items: NavItem[]) {
  return items.filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href
}

export function SidebarNav({ items, configItems }: { items: NavItem[]; configItems?: NavItem[] }) {
  const pathname = usePathname()
  const current = activo(pathname, [...items, ...(configItems ?? [])])
  const render = (item: NavItem) => {
    const Icon = item.icon ? ICONS[item.icon] : Home
    const is = current === item.href
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={is ? "page" : undefined}
        className={cn(
          "flex h-10 items-center gap-2.5 rounded-md px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-white hover:text-ink focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none",
          is && "bg-white text-ink shadow-[0_1px_2px_rgba(15,23,42,0.06)]",
        )}
      >
        <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
        <span className="flex-1 truncate">{item.label}</span>
        {item.badge ? (
          <span className="money inline-flex min-w-5 items-center justify-center rounded-md bg-club px-1.5 py-0.5 text-[11px] font-semibold text-white">{item.badge}</span>
        ) : null}
      </Link>
    )
  }
  return (
    <nav aria-label="Principal" className="flex flex-1 flex-col gap-0.5">
      {items.map(render)}
      {configItems?.length ? (
        <div className="mt-auto pt-4">
          <p className="label-caps px-3 pb-1.5">Configuración</p>
          {configItems.map(render)}
        </div>
      ) : null}
    </nav>
  )
}

export function MobileBottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  const current = activo(pathname, items)
  const visibles = items.slice(0, 5)
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {visibles.map((item) => {
        const Icon = item.icon ? ICONS[item.icon] : Home
        const is = current === item.href
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={is ? "page" : undefined}
            className={cn(
              "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-secondary focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none",
              is && "text-club",
            )}
          >
            <Icon className="size-5" strokeWidth={1.75} />
            <span className="max-w-full truncate px-1">{item.label}</span>
            {item.badge ? <span className="money absolute top-1.5 right-[calc(50%-18px)] inline-flex min-w-4 items-center justify-center rounded-md bg-club px-1 text-[10px] font-semibold text-white">{item.badge}</span> : null}
          </Link>
        )
      })}
    </nav>
  )
}
